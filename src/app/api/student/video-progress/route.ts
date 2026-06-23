import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import crypto from "node:crypto";

const SECRET = process.env.NEXTAUTH_SECRET || "student-portal-secret-key";

function verifyToken(token: string): string | null {
  const dot = token.lastIndexOf(".");
  if (dot === -1) return null;
  const studentId = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  const hmac = crypto.createHmac("sha256", SECRET);
  hmac.update(studentId);
  const expected = hmac.digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected)) ? studentId : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const raw = cookieStore.get("student_session")?.value;
  if (!raw) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const studentId = verifyToken(raw);
  if (!studentId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { videoId, action } = await request.json();
  if (!videoId) return Response.json({ error: "videoId required" }, { status: 400 });

  if (action === "watch") {
    const progress = await prisma.videoProgress.upsert({
      where: { videoId_studentId: { videoId, studentId } },
      update: { watched: true, watchedAt: new Date() },
      create: {
        videoId,
        studentId,
        watched: true,
        watchedAt: new Date(),
        releasedAt: new Date(),
      },
    });
    return Response.json({ progress });
  }

  if (action === "download") {
    const progress = await prisma.videoProgress.upsert({
      where: { videoId_studentId: { videoId, studentId } },
      update: { downloadCount: { increment: 1 } },
      create: {
        videoId,
        studentId,
        downloadCount: 1,
        releasedAt: new Date(),
      },
    });
    return Response.json({ progress });
  }

  return Response.json({ error: "Invalid action" }, { status: 400 });
}
