"use server";

import { prisma } from "@/lib/prisma";
import { getStudentSession } from "@/lib/student-auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const updateProfileSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  dateOfBirth: z.string().optional().or(z.literal("")),
  emergencyContact: z.string().optional().or(z.literal("")),
  emergencyPhone: z.string().optional().or(z.literal("")),
  medicalFlags: z.string().optional().or(z.literal("")),
  photo: z.string().optional().or(z.literal("")),
});

export type UpdateProfileData = z.infer<typeof updateProfileSchema>;

export async function getStudentProfile() {
  const session = await getStudentSession();
  if (!session) throw new Error("Not authenticated");

  const student = await prisma.student.findUnique({
    where: { id: session.id },
    include: {
      school: { include: { branding: true } },
    },
  });

  if (!student) throw new Error("Student not found");

  return student;
}

export async function updateStudentProfile(data: UpdateProfileData) {
  const session = await getStudentSession();
  if (!session) throw new Error("Not authenticated");

  const parsed = updateProfileSchema.parse(data);

  let medicalFlags: string | undefined;
  if (parsed.medicalFlags) {
    const flags = parsed.medicalFlags.split(",").map((f) => f.trim()).filter(Boolean);
    medicalFlags = JSON.stringify(flags);
  } else {
    medicalFlags = JSON.stringify([]);
  }

  const updateData: Record<string, unknown> = {
    firstName: parsed.firstName || undefined,
    lastName: parsed.lastName || undefined,
    email: parsed.email || null,
    phone: parsed.phone || null,
    emergencyContact: parsed.emergencyContact || null,
    emergencyPhone: parsed.emergencyPhone || null,
    medicalFlags,
  };

  if (parsed.dateOfBirth) {
    updateData.dateOfBirth = new Date(parsed.dateOfBirth);
  } else {
    updateData.dateOfBirth = null;
  }

  if (parsed.photo) {
    updateData.photo = parsed.photo;
  }

  await prisma.student.update({
    where: { id: session.id },
    data: updateData,
  });

  revalidatePath("/student-portal/profile");
  return { success: true };
}
