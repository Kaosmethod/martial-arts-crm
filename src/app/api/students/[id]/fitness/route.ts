import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: studentId } = await params;

  const benchmarks = await prisma.fitnessBenchmark.findMany({
    where: { studentId },
    orderBy: [{ metric: "asc" }, { measuredAt: "desc" }],
  });

  const grouped: Record<string, typeof benchmarks> = {};
  for (const b of benchmarks) {
    if (!grouped[b.metric]) grouped[b.metric] = [];
    grouped[b.metric].push(b);
  }

  return NextResponse.json(grouped);
}

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: studentId } = await params;
  const { metric, value, unit, notes } = await _request.json();

  if (!metric || value === undefined || !unit) {
    return NextResponse.json(
      { error: "metric, value, and unit are required" },
      { status: 400 }
    );
  }

  const benchmark = await prisma.fitnessBenchmark.create({
    data: {
      studentId,
      metric,
      value,
      unit,
      notes: notes || null,
    },
  });

  return NextResponse.json(benchmark);
}
