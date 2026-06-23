import { redirect } from "next/navigation";
import { getStudentSession } from "@/lib/student-auth";
import { prisma } from "@/lib/prisma";
import StudentCurriculumClient from "./curriculum-client";

export default async function StudentCurriculumPage() {
  const session = await getStudentSession();
  if (!session) redirect("/student-portal/login");

  const belts = await prisma.schoolBelt.findMany({
    where: { schoolId: session.schoolId },
    orderBy: { sortOrder: "asc" },
  });

  const items = await prisma.curriculumItem.findMany({
    where: { schoolId: session.schoolId },
    include: {
      progress: {
        where: { studentId: session.id },
      },
      video: { select: { id: true, title: true, url: true } },
    },
    orderBy: [{ rank: "asc" }, { sortOrder: "asc" }],
  });

  const student = await prisma.student.findUnique({
    where: { id: session.id },
    include: {
      programs: { include: { program: true } },
      beltHistory: { orderBy: { promotedAt: "desc" }, take: 1 },
    },
  });

  const disciplines = student?.programs.map((sp) => sp.program.name.toLowerCase()) || [];
  const currentRank = student?.beltHistory[0]?.rank;

  const filteredItems = items.filter((i) => disciplines.includes(i.discipline));

  return (
    <StudentCurriculumClient
      belts={belts}
      items={filteredItems as any}
      disciplines={[...new Set(disciplines)]}
      currentRank={currentRank || ""}
    />
  );
}
