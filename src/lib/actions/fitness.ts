"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function recordBenchmark(
  studentId: string,
  metric: string,
  value: number,
  unit: string,
  notes?: string
) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const student = await prisma.student.findFirst({
    where: { id: studentId, schoolId: session.user.schoolId },
  });
  if (!student) throw new Error("Student not found");

  const benchmark = await prisma.fitnessBenchmark.create({
    data: {
      studentId,
      metric,
      value,
      unit,
      notes: notes || null,
    },
  });

  revalidatePath(`/students/${studentId}`);
  return benchmark;
}

export async function getBenchmarks(studentId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  const student = await prisma.student.findFirst({
    where: { id: studentId, schoolId: session.user.schoolId },
  });
  if (!student) throw new Error("Student not found");

  const benchmarks = await prisma.fitnessBenchmark.findMany({
    where: { studentId },
    orderBy: [{ metric: "asc" }, { measuredAt: "desc" }],
  });

  const grouped: Record<string, typeof benchmarks> = {};
  for (const b of benchmarks) {
    if (!grouped[b.metric]) grouped[b.metric] = [];
    grouped[b.metric].push(b);
  }

  return grouped;
}

export async function getBenchmarkHistory(studentId: string, metric: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  const student = await prisma.student.findFirst({
    where: { id: studentId, schoolId: session.user.schoolId },
  });
  if (!student) throw new Error("Student not found");

  return prisma.fitnessBenchmark.findMany({
    where: { studentId, metric },
    orderBy: { measuredAt: "asc" },
  });
}

export async function getBenchmarkLeaderboard(schoolId: string, metric: string) {
  const benchmarks = await prisma.fitnessBenchmark.findMany({
    where: { student: { schoolId }, metric },
    include: {
      student: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: { value: "desc" },
  });

  const best: Record<string, typeof benchmarks[0]> = {};
  for (const b of benchmarks) {
    if (!best[b.studentId] || b.value > best[b.studentId].value) {
      best[b.studentId] = b;
    }
  }

  return Object.values(best).sort((a, b) => b.value - a.value);
}
