import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const ext = file.name.split(".").pop()?.toLowerCase();
    const allowed = ["mp4", "webm", "ogg", "mov", "avi", "mkv"];
    if (!ext || !allowed.includes(ext)) {
      return NextResponse.json({ error: "Invalid file type. Allowed: mp4, webm, ogg, mov, avi, mkv" }, { status: 400 });
    }

    const maxSize = 500 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json({ error: "File too large (max 500MB)" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const dir = path.join(process.cwd(), "public", "uploads", "videos");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, uniqueName), buffer);

    return NextResponse.json({ url: `/uploads/videos/${uniqueName}` });
  } catch {
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
