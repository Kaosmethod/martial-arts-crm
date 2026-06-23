"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const studentSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  dateOfBirth: z.string().optional().or(z.literal("")),
  emergencyContact: z.string().optional().or(z.literal("")),
  emergencyPhone: z.string().optional().or(z.literal("")),
  medicalFlags: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
});

export type StudentFormData = z.infer<typeof studentSchema>;

export async function promoteStudent(
  studentId: string,
  discipline: string,
  rank: string,
  promotedBy?: string
) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const student = await prisma.student.findFirst({
    where: { id: studentId, schoolId: session.user.schoolId },
  });
  if (!student) throw new Error("Student not found");

  await prisma.beltProgression.create({
    data: { studentId, discipline, rank, promotedBy: promotedBy || session.user.name || null },
  });

  revalidatePath(`/students/${studentId}`);
  return { success: true };
}

export async function getStudents() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.student.findMany({
    where: { schoolId: session.user.schoolId },
    include: {
      beltHistory: { orderBy: { promotedAt: "desc" } },
      familyGroup: true,
      memberships: { include: { membershipType: true } },
      _count: { select: { attendance: true } },
    },
    orderBy: { lastName: "asc" },
  });
}

export async function getStudent(id: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return null;

  const student = await prisma.student.findFirst({
    where: { id, schoolId: session.user.schoolId },
    include: {
      beltHistory: { orderBy: { promotedAt: "desc" } },
      familyGroup: { include: { members: true } },
      instructorNotes: { include: { author: true }, orderBy: { createdAt: "desc" } },
      waivers: true,
      competitions: { orderBy: { date: "desc" } },
      memberships: { include: { membershipType: true } },
      invoices: { orderBy: { createdAt: "desc" } },
      _count: { select: { attendance: true } },
    },
  });

  if (!student) return null;

  const belts = await prisma.schoolBelt.findMany({
    where: { schoolId: session.user.schoolId },
    orderBy: { sortOrder: "asc" },
  });

  return { ...student, belts };
}

export async function createStudent(data: StudentFormData) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Session expired. Please sign out and sign back in.");

  const parsed = studentSchema.parse(data);

  if (parsed.email) {
    const existingStudent = await prisma.student.findFirst({
      where: { email: parsed.email, schoolId: session.user.schoolId },
    });
    if (existingStudent) throw new Error("A student with this email already exists.");

    const existingLead = await prisma.lead.findFirst({
      where: { email: parsed.email, schoolId: session.user.schoolId },
    });
    if (existingLead) throw new Error("A lead with this email already exists.");
  }

  const student = await prisma.student.create({
    data: {
      schoolId: session.user.schoolId,
      firstName: parsed.firstName,
      lastName: parsed.lastName,
      email: parsed.email || null,
      phone: parsed.phone || null,
      dateOfBirth: parsed.dateOfBirth ? new Date(parsed.dateOfBirth) : null,
      emergencyContact: parsed.emergencyContact || null,
      emergencyPhone: parsed.emergencyPhone || null,
      medicalFlags: parsed.medicalFlags || null,
      notes: parsed.notes || null,
    },
  });

  revalidatePath("/students");
  return student;
}

export async function updateStudent(id: string, data: StudentFormData) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = studentSchema.parse(data);

  const existing = await prisma.student.findFirst({
    where: { id, schoolId: session.user.schoolId },
  });
  if (!existing) throw new Error("Student not found");

  const student = await prisma.student.update({
    where: { id },
    data: {
      firstName: parsed.firstName,
      lastName: parsed.lastName,
      email: parsed.email || null,
      phone: parsed.phone || null,
      dateOfBirth: parsed.dateOfBirth ? new Date(parsed.dateOfBirth) : null,
      emergencyContact: parsed.emergencyContact || null,
      emergencyPhone: parsed.emergencyPhone || null,
      medicalFlags: parsed.medicalFlags || null,
      notes: parsed.notes || null,
    },
  });

  revalidatePath("/students");
  revalidatePath(`/students/${id}`);
  return student;
}

export async function deleteStudent(id: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const existing = await prisma.student.findFirst({
    where: { id, schoolId: session.user.schoolId },
  });
  if (!existing) throw new Error("Student not found");

  await prisma.student.delete({ where: { id } });
  revalidatePath("/students");
}

export async function addBeltPromotion(studentId: string, rank: string, discipline: string, promotedBy?: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const promotion = await prisma.beltProgression.create({
    data: {
      studentId,
      rank,
      discipline,
      promotedBy: promotedBy || session.user.name || undefined,
    },
  });

  revalidatePath(`/students/${studentId}`);
  revalidatePath("/students");
  return promotion;
}
