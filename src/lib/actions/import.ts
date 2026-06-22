"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import type { CsvStudentRow } from "@/lib/csv";

export async function importStudents(
  students: CsvStudentRow[]
): Promise<{ success: number; errors: string[] }> {
  const session = await auth();
  if (!session?.user?.schoolId) {
    return { success: 0, errors: ["Unauthorized"] };
  }

  let success = 0;
  const errors: string[] = [];

  for (let i = 0; i < students.length; i++) {
    const s = students[i];
    try {
      const student = await prisma.student.create({
        data: {
          schoolId: session.user.schoolId,
          firstName: s.firstName,
          lastName: s.lastName,
          email: s.email || null,
          phone: s.phone || null,
          dateOfBirth: s.dateOfBirth ? new Date(s.dateOfBirth) : null,
          emergencyContact: s.emergencyContact || null,
          emergencyPhone: s.emergencyPhone || null,
          medicalFlags: s.medicalFlags || null,
          notes: s.notes || null,
          joinDate: s.joinDate ? new Date(s.joinDate) : undefined,
        },
      });

      if (s.rank && s.discipline) {
        await prisma.beltProgression.create({
          data: {
            studentId: student.id,
            rank: s.rank.toLowerCase(),
            discipline: s.discipline.toLowerCase(),
            promotedBy: session.user.name || "CSV Import",
          },
        });
      }

      success++;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      errors.push(`Row ${i + 1} (${s.firstName} ${s.lastName}): ${message}`);
    }
  }

  revalidatePath("/students");
  return { success, errors };
}
