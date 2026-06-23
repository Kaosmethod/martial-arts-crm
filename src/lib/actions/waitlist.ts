"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function getWaitlistForClass(classId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.waitlistEntry.findMany({
    where: { classId, class: { program: { schoolId: session.user.schoolId } } },
    include: {
      student: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function addToWaitlist(classId: string, studentId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const cls = await prisma.class.findFirst({
    where: { id: classId, program: { schoolId: session.user.schoolId } },
  });
  if (!cls) throw new Error("Class not found");

  const existing = await prisma.waitlistEntry.findFirst({
    where: { classId, studentId, response: null },
  });
  if (existing) throw new Error("Student is already on the waitlist for this class");

  const entry = await prisma.waitlistEntry.create({
    data: { classId, studentId },
  });

  revalidatePath(`/scheduling/attendance/${classId}`);
  return entry;
}

export async function removeFromWaitlist(entryId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const entry = await prisma.waitlistEntry.findFirst({
    where: { id: entryId, class: { program: { schoolId: session.user.schoolId } } },
  });
  if (!entry) throw new Error("Waitlist entry not found");

  await prisma.waitlistEntry.delete({ where: { id: entryId } });
  revalidatePath(`/scheduling/attendance/${entry.classId}`);
}

export async function processNextFromWaitlist(classId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const nextEntry = await prisma.waitlistEntry.findFirst({
    where: { classId, notifiedAt: null, response: null },
    include: {
      student: {
        select: { id: true, firstName: true, lastName: true, email: true, phone: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  if (!nextEntry) return null;

  const updated = await prisma.waitlistEntry.update({
    where: { id: nextEntry.id },
    data: { notifiedAt: new Date() },
    include: {
      student: {
        select: { id: true, firstName: true, lastName: true, email: true, phone: true },
      },
    },
  });

  revalidatePath(`/scheduling/attendance/${classId}`);
  return updated;
}

export async function respondToWaitlistOffer(entryId: string, response: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  if (!["accepted", "declined", "expired"].includes(response)) {
    throw new Error("Invalid response. Must be accepted, declined, or expired.");
  }

  const entry = await prisma.waitlistEntry.findFirst({
    where: { id: entryId, class: { program: { schoolId: session.user.schoolId } } },
  });
  if (!entry) throw new Error("Waitlist entry not found");

  const updated = await prisma.waitlistEntry.update({
    where: { id: entryId },
    data: { response, respondedAt: new Date() },
  });

  revalidatePath(`/scheduling/attendance/${entry.classId}`);
  return updated;
}

export async function getClassesWithWaitlists() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  const classes = await prisma.class.findMany({
    where: {
      program: { schoolId: session.user.schoolId },
      waitlist: { some: {} },
    },
    include: {
      program: { select: { name: true, color: true } },
      _count: { select: { waitlist: true } },
    },
    orderBy: { date: "desc" },
    take: 50,
  });

  const classesWithStatus = await Promise.all(
    classes.map(async (c) => {
      const [waiting, notified] = await Promise.all([
        prisma.waitlistEntry.count({
          where: { classId: c.id, notifiedAt: null, response: null },
        }),
        prisma.waitlistEntry.count({
          where: { classId: c.id, notifiedAt: { not: null }, response: null },
        }),
      ]);
      return {
        ...c,
        waitlistStatus: { waiting, notified },
      };
    })
  );

  return classesWithStatus;
}

export async function getMyWaitlist(studentId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.waitlistEntry.findMany({
    where: { studentId, class: { program: { schoolId: session.user.schoolId } } },
    include: {
      class: {
        include: {
          program: { select: { name: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}
