import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  const certificate = await prisma.beltCertificate.findUnique({
    where: { shareToken: token },
    include: {
      student: { select: { firstName: true, lastName: true } },
      promotion: {
        select: { rank: true, discipline: true, promotedAt: true, promotedBy: true },
      },
    },
  });

  if (!certificate) {
    return NextResponse.json(
      { error: "Certificate not found", verified: false },
      { status: 404 }
    );
  }

  const data = JSON.parse(certificate.certificateData);

  return NextResponse.json({
    verified: true,
    studentName: data.studentName || `${certificate.student.firstName} ${certificate.student.lastName}`,
    rank: certificate.promotion.rank,
    discipline: certificate.promotion.discipline,
    dateIssued: certificate.issuedAt,
    promotedBy: certificate.promotion.promotedBy,
    schoolName: data.schoolName,
    shareToken: certificate.shareToken,
  });
}
