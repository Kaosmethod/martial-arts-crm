import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: studentId } = await params;
  const { searchParams } = new URL(_request.url);
  const discipline = searchParams.get("discipline") || undefined;

  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { schoolId: true },
  });
  if (!student) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  const where: Record<string, unknown> = { schoolId: student.schoolId };
  if (discipline) where.discipline = discipline;

  const items = await prisma.curriculumItem.findMany({
    where: where as any,
    include: {
      video: { select: { id: true, title: true, url: true } },
      _count: { select: { progress: true } },
    },
    orderBy: [{ rank: "asc" }, { sortOrder: "asc" }],
  });

  return NextResponse.json(items);
}
