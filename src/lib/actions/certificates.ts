"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import crypto from "crypto";

export async function generateCertificate(studentId: string, promotionId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const [student, promotion, school, branding] = await Promise.all([
    prisma.student.findFirst({
      where: { id: studentId, schoolId: session.user.schoolId },
    }),
    prisma.beltProgression.findUnique({
      where: { id: promotionId },
      include: { certificate: true },
    }),
    prisma.school.findUnique({ where: { id: session.user.schoolId } }),
    prisma.schoolBranding.findUnique({ where: { schoolId: session.user.schoolId } }),
  ]);

  if (!student || !promotion || !school) throw new Error("Student, promotion, or school not found");
  if (promotion.studentId !== studentId) throw new Error("Promotion does not belong to this student");
  if (promotion.certificate) throw new Error("Certificate already exists for this promotion");

  const shareToken = crypto.randomBytes(4).toString("hex");
  const primaryColor = branding?.primaryColor || "#1a1a2e";
  const accentColor = branding?.accentColor || "#c53030";
  const logoUrl = branding?.logoUrl || "";

  const rankLabel = promotion.rank.charAt(0).toUpperCase() + promotion.rank.slice(1);
  const disciplineLabel = promotion.discipline.toUpperCase();
  const issuedDate = new Date().toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });

  const certificateData = JSON.stringify({
    html: `<div style="font-family: 'Georgia', serif; max-width: 800px; margin: 40px auto; padding: 48px; border: 4px double ${primaryColor}; background: #fffaf0; text-align: center;">
      ${logoUrl ? `<img src="${logoUrl}" alt="${school.name}" style="max-height: 80px; margin-bottom: 24px;" />` : ""}
      <h1 style="font-size: 14px; letter-spacing: 4px; text-transform: uppercase; color: ${accentColor}; margin-bottom: 8px;">Certificate of Achievement</h1>
      <h2 style="font-size: 32px; color: ${primaryColor}; margin: 16px 0;">${rankLabel} Belt</h2>
      <p style="font-size: 16px; color: #666; margin: 8px 0;">Awarded to</p>
      <h3 style="font-size: 28px; color: ${primaryColor}; margin: 12px 0; border-bottom: 2px solid ${accentColor}; display: inline-block; padding-bottom: 8px;">${student.firstName} ${student.lastName}</h3>
      <p style="font-size: 16px; color: #666; margin: 16px 0;">For demonstrating proficiency in</p>
      <p style="font-size: 20px; color: ${primaryColor}; font-weight: bold; margin: 8px 0;">${disciplineLabel}</p>
      <p style="font-size: 14px; color: #888; margin-top: 24px;">Issued on ${issuedDate}</p>
      <p style="font-size: 13px; color: #aaa; margin-top: 32px; border-top: 1px solid #ddd; padding-top: 16px;">${school.name} &middot; Verified: ${shareToken}</p>
    </div>`,
    studentName: `${student.firstName} ${student.lastName}`,
    rank: rankLabel,
    discipline: disciplineLabel,
    schoolName: school.name,
    issuedAt: issuedDate,
    shareToken,
  });

  const certificate = await prisma.beltCertificate.create({
    data: {
      studentId,
      promotionId,
      certificateData,
      shareToken,
    },
  });

  revalidatePath(`/students/${studentId}`);
  return certificate;
}

export async function getCertificate(certificateId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  return prisma.beltCertificate.findFirst({
    where: { id: certificateId, student: { schoolId: session.user.schoolId } },
    include: {
      student: { select: { id: true, firstName: true, lastName: true } },
      promotion: true,
    },
  });
}

export async function verifyCertificate(shareToken: string) {
  const certificate = await prisma.beltCertificate.findUnique({
    where: { shareToken },
    include: {
      student: { select: { firstName: true, lastName: true } },
      promotion: { select: { rank: true, discipline: true, promotedAt: true, promotedBy: true } },
    },
  });

  if (!certificate) {
    return { valid: false, message: "Certificate not found" };
  }

  return {
    valid: true,
    verified: certificate.verified,
    studentName: `${certificate.student.firstName} ${certificate.student.lastName}`,
    rank: certificate.promotion.rank,
    discipline: certificate.promotion.discipline,
    promotedAt: certificate.promotion.promotedAt,
    promotedBy: certificate.promotion.promotedBy,
    issuedAt: certificate.issuedAt,
  };
}

export async function getStudentCertificates(studentId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.beltCertificate.findMany({
    where: { studentId, student: { schoolId: session.user.schoolId } },
    include: {
      promotion: { select: { rank: true, discipline: true, promotedAt: true, promotedBy: true } },
    },
    orderBy: { issuedAt: "desc" },
  });
}
