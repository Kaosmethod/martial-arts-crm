"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function getSchoolBranding() {
  const session = await auth();
  if (!session?.user?.schoolId) return null;

  return prisma.schoolBranding.findUnique({
    where: { schoolId: session.user.schoolId },
  });
}

export async function upsertSchoolBranding(data: {
  logoUrl?: string;
  primaryColor?: string;
  accentColor?: string;
  faviconUrl?: string;
}) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const branding = await prisma.schoolBranding.upsert({
    where: { schoolId: session.user.schoolId },
    update: data,
    create: { schoolId: session.user.schoolId, ...data },
  });

  revalidatePath("/settings");
  return branding;
}

export async function getDocumentTemplates() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.documentTemplate.findMany({
    where: { schoolId: session.user.schoolId, isActive: true },
    orderBy: { name: "asc" },
  });
}

export async function getAllDocumentTemplates() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.documentTemplate.findMany({
    where: { schoolId: session.user.schoolId },
    orderBy: { name: "asc" },
  });
}

export async function createDocumentTemplate(data: {
  name: string;
  type: string;
  content: string;
}) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const template = await prisma.documentTemplate.create({
    data: { ...data, schoolId: session.user.schoolId },
  });

  revalidatePath("/settings/documents");
  return template;
}

export async function updateDocumentTemplate(id: string, data: { name?: string; content?: string; isActive?: boolean }) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const template = await prisma.documentTemplate.update({
    where: { id },
    data,
  });

  revalidatePath("/settings/documents");
  return template;
}

export async function generateFilledDocument(studentId: string, templateId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const [template, student, school] = await Promise.all([
    prisma.documentTemplate.findUnique({ where: { id: templateId } }),
    prisma.student.findUnique({
      where: { id: studentId },
      include: { beltHistory: { orderBy: { promotedAt: "desc" }, take: 1 } },
    }),
    prisma.school.findUnique({ where: { id: session.user.schoolId } }),
  ]);

  if (!template || !student || !school) throw new Error("Not found");

  const latestBelt = student.beltHistory[0];
  const now = new Date();

  let filled = template.content
    .replace(/\{\{schoolName\}\}/g, school.name)
    .replace(/\{\{studentName\}\}/g, `${student.firstName} ${student.lastName}`)
    .replace(/\{\{studentFirstName\}\}/g, student.firstName)
    .replace(/\{\{studentLastName\}\}/g, student.lastName)
    .replace(/\{\{studentEmail\}\}/g, student.email || "")
    .replace(/\{\{studentPhone\}\}/g, student.phone || "")
    .replace(/\{\{date\}\}/g, now.toLocaleDateString())
    .replace(/\{\{beltRank\}\}/g, latestBelt ? latestBelt.rank : "Unranked")
    .replace(/\{\{discipline\}\}/g, latestBelt ? latestBelt.discipline : "");

  const doc = await prisma.generatedDocument.create({
    data: {
      schoolId: session.user.schoolId,
      studentId,
      templateId,
      filledContent: filled,
    },
  });

  revalidatePath(`/students/${studentId}`);
  return doc;
}

export async function signDocument(docId: string, signatureData: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const doc = await prisma.generatedDocument.update({
    where: { id: docId },
    data: { signedAt: new Date(), signatureData },
  });

  revalidatePath(`/students/${doc.studentId}`);
  return doc;
}
