import { redirect } from "next/navigation";
import { getStudentSession } from "@/lib/student-auth";
import { prisma } from "@/lib/prisma";
import StudentVideosClient from "./videos-client";

export default async function StudentVideosPage() {
  const session = await getStudentSession();
  if (!session) redirect("/student-portal/login");

  const videos = await prisma.video.findMany({
    where: {
      schoolId: session.schoolId,
      OR: [
        { visibility: { in: ["students", "public"] } },
        { studentId: session.id },
      ],
    },
    include: { progress: { where: { studentId: session.id } } },
    orderBy: [{ releaseOrder: "asc" }, { createdAt: "desc" }],
  });

  const studentProgress = await prisma.videoProgress.findMany({
    where: { studentId: session.id },
  });

  const student = await prisma.student.findUnique({
    where: { id: session.id },
    include: {
      programs: { include: { program: true } },
      beltHistory: { orderBy: { promotedAt: "desc" }, take: 1 },
      videoProgress: true,
    },
  });

  const disciplines = student?.programs.map((sp) => sp.program.name.toLowerCase()) || [];
  const currentRank = student?.beltHistory[0]?.rank;

  const availableVideos = videos.filter((v) => {
    if (v.studentId === session.id) return true;
    if (!v.disciplines && !v.ranks) return true;
    let matchDiscipline = true;
    let matchRank = true;
    if (v.disciplines) {
      try {
        const vDis = JSON.parse(v.disciplines) as string[];
        matchDiscipline = vDis.some((d) => disciplines.includes(d));
      } catch { matchDiscipline = true; }
    }
    if (v.ranks && currentRank) {
      try {
        const vRanks = JSON.parse(v.ranks) as string[];
        matchRank = vRanks.includes(currentRank);
      } catch { matchRank = true; }
    }
    return matchDiscipline && matchRank;
  });

  return <StudentVideosClient videos={availableVideos as any} progress={studentProgress} studentId={session.id} />;
}
