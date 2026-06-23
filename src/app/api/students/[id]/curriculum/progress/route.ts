import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: studentId } = await params;
  const { searchParams } = new URL(_request.url);
  const discipline = searchParams.get("discipline") || undefined;

  const where: Record<string, unknown> = { studentId };
  if (discipline) where.item = { discipline };

  const progress = await prisma.studentCurriculumProgress.findMany({
    where: where as any,
    include: {
      item: {
        include: {
          video: { select: { id: true, title: true, url: true } },
        },
      },
    },
    orderBy: { completedAt: "desc" },
  });

  return NextResponse.json(progress);
}

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: studentId } = await params;
  const { curriculumItemId, instructorNote } = await _request.json();

  if (!curriculumItemId) {
    return NextResponse.json(
      { error: "curriculumItemId is required" },
      { status: 400 }
    );
  }

  const progress = await prisma.studentCurriculumProgress.upsert({
    where: {
      studentId_curriculumItemId: { studentId, curriculumItemId },
    },
    update: {
      status: "completed",
      completedAt: new Date(),
      instructorNote: instructorNote || null,
    },
    create: {
      studentId,
      curriculumItemId,
      status: "completed",
      instructorNote: instructorNote || null,
    },
  });

  return NextResponse.json(progress);
}
