"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const videoSchema = z.object({
  title: z.string().min(1),
  url: z.string().min(1),
  sourceType: z.string().optional().or(z.literal("url")),
  description: z.string().optional().or(z.literal("")),
  disciplines: z.string().optional().or(z.literal("")),
  ranks: z.string().optional().or(z.literal("")),
  visibility: z.string().optional().or(z.literal("students")),
  studentId: z.string().optional().or(z.literal("")),
  downloadable: z.boolean().optional(),
  releaseOrder: z.coerce.number().int().optional(),
  releaseSchedule: z.string().optional().or(z.literal("")),
});

export type VideoFormData = z.infer<typeof videoSchema>;

export async function getVideos(schoolId?: string, discipline?: string, rank?: string) {
  const session = await auth();
  const sid = schoolId || session?.user?.schoolId;
  if (!sid) return [];

  const videos = await prisma.video.findMany({
    where: { schoolId: sid },
    orderBy: [{ releaseOrder: "asc" }, { createdAt: "desc" }],
  });

  let filtered = videos;

  if (discipline) {
    filtered = filtered.filter((v) => {
      if (!v.disciplines) return false;
      try {
        const dis = JSON.parse(v.disciplines) as string[];
        return dis.includes(discipline);
      } catch {
        return false;
      }
    });
  }

  if (rank) {
    filtered = filtered.filter((v) => {
      if (!v.ranks) return false;
      try {
        const r = JSON.parse(v.ranks) as string[];
        return r.includes(rank);
      } catch {
        return false;
      }
    });
  }

  return filtered;
}

export async function createVideo(data: VideoFormData) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = videoSchema.parse(data);

  const video = await prisma.video.create({
    data: {
      schoolId: session.user.schoolId,
      title: parsed.title,
      url: parsed.url,
      sourceType: parsed.sourceType || "url",
      description: parsed.description || null,
      disciplines: parsed.disciplines || null,
      ranks: parsed.ranks || null,
      visibility: parsed.visibility || "students",
      studentId: parsed.studentId || null,
      downloadable: parsed.downloadable ?? false,
      releaseOrder: parsed.releaseOrder ?? null,
      releaseSchedule: parsed.releaseSchedule || null,
    },
  });

  revalidatePath("/videos");
  return video;
}

export async function updateVideo(id: string, data: VideoFormData) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const existing = await prisma.video.findFirst({
    where: { id, schoolId: session.user.schoolId },
  });
  if (!existing) throw new Error("Video not found");

  const parsed = videoSchema.parse(data);

  const video = await prisma.video.update({
    where: { id },
    data: {
      title: parsed.title,
      url: parsed.url,
      sourceType: parsed.sourceType || "url",
      description: parsed.description || null,
      disciplines: parsed.disciplines || null,
      ranks: parsed.ranks || null,
      visibility: parsed.visibility || "students",
      studentId: parsed.studentId || null,
      downloadable: parsed.downloadable ?? false,
      releaseOrder: parsed.releaseOrder ?? null,
      releaseSchedule: parsed.releaseSchedule || null,
    },
  });

  revalidatePath("/videos");
  return video;
}

export async function deleteVideo(id: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const existing = await prisma.video.findFirst({
    where: { id, schoolId: session.user.schoolId },
  });
  if (!existing) throw new Error("Video not found");

  await prisma.video.delete({ where: { id } });
  revalidatePath("/videos");
}

export async function getVideosForStudent(studentId: string) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      programs: {
        include: { program: true },
      },
      beltHistory: {
        orderBy: { promotedAt: "desc" },
        take: 1,
      },
    },
  });

  if (!student) return [];

  const disciplines = student.programs.map((sp) => sp.program.name.toLowerCase());
  const currentRank = student.beltHistory[0]?.rank;

  const videos = await prisma.video.findMany({
    where: {
      schoolId: student.schoolId,
      OR: [
        { visibility: { in: ["students", "public"] } },
        { studentId: student.id },
      ],
    },
    orderBy: [{ releaseOrder: "asc" }, { createdAt: "desc" }],
  });

  return videos.filter((v) => {
    if (v.studentId === student.id) return true;
    if (v.visibility === "private" && v.studentId !== student.id) return false;
    if (!v.disciplines && !v.ranks) return true;
    let matchDiscipline = true;
    let matchRank = true;

    if (v.disciplines) {
      try {
        const vDis = JSON.parse(v.disciplines) as string[];
        matchDiscipline = vDis.some((d) => disciplines.includes(d));
      } catch {
        matchDiscipline = true;
      }
    }

    if (v.ranks && currentRank) {
      try {
        const vRanks = JSON.parse(v.ranks) as string[];
        matchRank = vRanks.includes(currentRank);
      } catch {
        matchRank = true;
      }
    }

    return matchDiscipline && matchRank;
  });
}

export async function markVideoWatched(videoId: string, studentId: string) {
  const progress = await prisma.videoProgress.upsert({
    where: { videoId_studentId: { videoId, studentId } },
    update: { watched: true, watchedAt: new Date() },
    create: { videoId, studentId, watched: true, watchedAt: new Date() },
  });
  return progress;
}

export async function incrementVideoDownload(videoId: string, studentId: string) {
  const progress = await prisma.videoProgress.upsert({
    where: { videoId_studentId: { videoId, studentId } },
    update: { downloadCount: { increment: 1 } },
    create: { videoId, studentId, downloadCount: 1 },
  });
  return progress;
}

export async function getAvailableVideosForStudent(studentId: string) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      videoProgress: true,
      beltHistory: { orderBy: { promotedAt: "desc" }, take: 1 },
    },
  });
  if (!student) return [];

  const allVideos = await getVideosForStudent(studentId);

  return allVideos.map((v) => {
    const progress = student.videoProgress.find((p) => p.videoId === v.id);
    const schedule = v.releaseSchedule ? JSON.parse(v.releaseSchedule) : null;

    let released = true;
    if (v.studentId === student.id) released = true;
    else if (schedule?.type === "interval" && !progress?.releasedAt) {
      released = false;
      const prevVideos = allVideos
        .filter((ov) => ov.id !== v.id && ov.releaseOrder != null && ov.releaseOrder < (v.releaseOrder ?? 999))
        .sort((a, b) => (a.releaseOrder ?? 0) - (b.releaseOrder ?? 0));
      const prevProgress = prevVideos.map((pv) => student.videoProgress.find((p) => p.videoId === pv.id));
      const allPrevWatched = prevProgress.every((p) => p?.watched);
      if (allPrevWatched && prevVideos.length > 0) {
        const lastWatched = prevProgress
          .filter((p) => p?.watchedAt)
          .sort((a, b) => (b?.watchedAt?.getTime() ?? 0) - (a?.watchedAt?.getTime() ?? 0))[0];
        if (lastWatched?.watchedAt) {
          const daysSince = (Date.now() - lastWatched.watchedAt.getTime()) / (1000 * 60 * 60 * 24);
          if (daysSince >= schedule.daysBetween) released = true;
        }
      } else if (prevVideos.length === 0) {
        released = true;
      }
    }

    return {
      ...v,
      progress: progress ?? null,
      released,
    };
  });
}
