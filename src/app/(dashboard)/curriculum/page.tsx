import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import CurriculumClient from "./curriculum-client";

export default async function CurriculumPage() {
  const session = await auth();
  if (!session?.user?.schoolId) return <div>Unauthorized</div>;

  const belts = await prisma.schoolBelt.findMany({
    where: { schoolId: session.user.schoolId },
    orderBy: { sortOrder: "asc" },
  });

  const items = await prisma.curriculumItem.findMany({
    where: { schoolId: session.user.schoolId },
    include: { video: { select: { id: true, title: true, url: true } }, _count: { select: { progress: true } } },
    orderBy: [{ rank: "asc" }, { sortOrder: "asc" }],
  });

  const disciplines = [...new Set(belts.map((b) => b.discipline))] as string[];

  return <CurriculumClient belts={belts} items={items} disciplines={disciplines} />;
}
