"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import bcrypt from "bcryptjs";

const staffMemberSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  password: z.string().min(6).optional().or(z.literal("")),
  roleId: z.string().optional().or(z.literal("")),
  isActive: z.coerce.boolean().optional(),
});

const staffRoleSchema = z.object({
  name: z.string().min(1),
  permissions: z.array(z.string()),
});

export type StaffMemberFormData = z.infer<typeof staffMemberSchema>;
export type StaffRoleFormData = z.infer<typeof staffRoleSchema>;

const DEFAULT_ROLES = [
  {
    name: "Instructor",
    permissions: ["view_students", "edit_students", "take_attendance", "view_schedule", "record_promotions"],
  },
  {
    name: "Front Desk",
    permissions: ["view_students", "edit_students", "take_attendance", "view_schedule", "checkin_students", "collect_payments"],
  },
  {
    name: "Manager",
    permissions: ["view_students", "edit_students", "take_attendance", "view_schedule", "checkin_students", "collect_payments", "manage_staff", "view_reports", "edit_settings"],
  },
];

export async function getStaffMembers() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.staffMember.findMany({
    where: { schoolId: session.user.schoolId },
    include: { role: true },
    orderBy: { name: "asc" },
  });
}

export async function createStaffMember(data: StaffMemberFormData) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = staffMemberSchema.parse(data);
  if (!parsed.password) throw new Error("Password is required for new staff members");

  const hashed = await bcrypt.hash(parsed.password, 12);

  const member = await prisma.staffMember.create({
    data: {
      schoolId: session.user.schoolId,
      email: parsed.email,
      name: parsed.name,
      password: hashed,
      roleId: parsed.roleId || null,
      isActive: parsed.isActive ?? true,
    },
  });

  revalidatePath("/settings/staff");
  return member;
}

export async function updateStaffMember(id: string, data: StaffMemberFormData) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const existing = await prisma.staffMember.findFirst({
    where: { id, schoolId: session.user.schoolId },
  });
  if (!existing) throw new Error("Staff member not found");

  const parsed = staffMemberSchema.parse(data);
  const updateData: Record<string, unknown> = {
    email: parsed.email,
    name: parsed.name,
    roleId: parsed.roleId || null,
    isActive: parsed.isActive ?? true,
  };

  if (parsed.password) {
    updateData.password = await bcrypt.hash(parsed.password, 12);
  }

  await prisma.staffMember.update({ where: { id }, data: updateData });
  revalidatePath("/settings/staff");
}

export async function deleteStaffMember(id: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  await prisma.staffMember.deleteMany({ where: { id, schoolId: session.user.schoolId } });
  revalidatePath("/settings/staff");
}

export async function getStaffRoles() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  const roles = await prisma.staffRole.findMany({
    where: { schoolId: session.user.schoolId },
    include: { _count: { select: { members: true } } },
    orderBy: { name: "asc" },
  });

  return roles;
}

export async function createStaffRole(data: StaffRoleFormData) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = staffRoleSchema.parse(data);

  const role = await prisma.staffRole.create({
    data: {
      schoolId: session.user.schoolId,
      name: parsed.name,
      permissions: JSON.stringify(parsed.permissions),
      isCustom: true,
    },
  });

  revalidatePath("/settings/staff");
  return role;
}

export async function deleteStaffRole(id: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const members = await prisma.staffMember.count({ where: { roleId: id, schoolId: session.user.schoolId } });
  if (members > 0) throw new Error("Cannot delete role: it has assigned staff members");

  await prisma.staffRole.deleteMany({ where: { id, schoolId: session.user.schoolId } });
  revalidatePath("/settings/staff");
}

export async function seedDefaultRoles() {
  const session = await auth();
  if (!session?.user?.schoolId) return;

  const existing = await prisma.staffRole.findFirst({
    where: { schoolId: session.user.schoolId, isCustom: false },
  });
  if (existing) return;

  for (const role of DEFAULT_ROLES) {
    await prisma.staffRole.upsert({
      where: { schoolId_name: { schoolId: session.user.schoolId, name: role.name } },
      update: {},
      create: {
        schoolId: session.user.schoolId,
        name: role.name,
        permissions: JSON.stringify(role.permissions),
      },
    });
  }

  revalidatePath("/settings/staff");
}
