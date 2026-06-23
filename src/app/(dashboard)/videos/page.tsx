"use client";

import { useState, useEffect } from "react";
import {
  getVideos,
  createVideo,
  updateVideo,
  deleteVideo,
} from "@/lib/actions/videos";
import { cn } from "@/lib/utils";
import {
  Plus,
  X,
  Film,
  Filter,
  ExternalLink,
  Pencil,
  Trash2,
  Loader2,
  Video,
  Globe,
  Users,
  Shield,
  Upload,
  Link,
  Download,
  Lock,
} from "lucide-react";
import type { VideoFormData } from "@/lib/actions/videos";

type VideoRecord = Awaited<ReturnType<typeof getVideos>>[number];

const DISCIPLINES = ["bjj", "muay-thai", "karate", "tkd", "judo"];
const RANKS = ["white", "blue", "purple", "brown", "black", "yellow", "orange", "green", "red"];
const VISIBILITY_OPTIONS = [
  { value: "students", label: "Students", icon: Users },
  { value: "staff", label: "Staff Only", icon: Shield },
  { value: "public", label: "Public", icon: Globe },
  { value: "private", label: "Private", icon: Lock },
];

function parseJsonArray(val: string | null): string[] {
  if (!val) return [];
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getYouTubeEmbedUrl(url: string): string {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]+)/
  );
  if (match) return `https://www.youtube.com/embed/${match[1]}`;
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  return url;
}

function isExternalUrl(url: string): boolean {
  return url.startsWith("http://") || url.startsWith("https://");
}

function getThumbnailUrl(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]+)/
  );
  if (match) return `https://img.youtube.com/vi/${match[1]}/mqdefault.jpg`;
  return null;
}

function VideoPlayer({ video }: { video: VideoRecord }) {
  const isExternal = video.sourceType === "url" || isExternalUrl(video.url);

  if (isExternal) {
    return (
      <iframe
        src={getYouTubeEmbedUrl(video.url)}
        className="h-full w-full rounded-lg"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }

  return (
    <video controls className="h-full w-full rounded-lg bg-black">
      <source src={video.url} />
    </video>
  );
}

function VideoForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: VideoRecord;
  onSave: (data: VideoFormData) => Promise<void>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title || "");
  const [url, setUrl] = useState(initial?.url || "");
  const [sourceType, setSourceType] = useState(initial?.sourceType || "url");
  const [description, setDescription] = useState(initial?.description || "");
  const [disciplines, setDisciplines] = useState<string[]>(
    initial ? parseJsonArray(initial.disciplines) : []
  );
  const [ranks, setRanks] = useState<string[]>(
    initial ? parseJsonArray(initial.ranks) : []
  );
  const [visibility, setVisibility] = useState(initial?.visibility || "students");
  const [studentId, setStudentId] = useState(initial?.studentId || "");
  const [downloadable, setDownloadable] = useState(initial?.downloadable || false);
  const [releaseOrder, setReleaseOrder] = useState(String(initial?.releaseOrder ?? ""));
  const [releaseScheduleType, setReleaseScheduleType] = useState("all-at-once");
  const [releaseInterval, setReleaseInterval] = useState("14");
  const [students, setStudents] = useState<Array<{ id: string; firstName: string; lastName: string }>>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initial?.releaseSchedule) {
      try {
        const sched = JSON.parse(initial.releaseSchedule);
        if (sched.type === "interval") {
          setReleaseScheduleType("interval");
          setReleaseInterval(String(sched.daysBetween || 14));
        }
      } catch {}
    }
  }, [initial]);

  useEffect(() => {
    if (visibility === "private") {
      fetch("/api/students-list")
        .then((r) => r.json())
        .then((data) => setStudents(data.students || []))
        .catch(() => {});
    }
  }, [visibility]);

  function toggleDiscipline(d: string) {
    setDisciplines((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  }

  function toggleRank(r: string) {
    setRanks((prev) =>
      prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]
    );
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload/video", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Upload failed");
        return;
      }

      setUrl(data.url);
    } catch {
      setError("Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function buildReleaseSchedule(): string | null {
    if (releaseScheduleType === "interval") {
      return JSON.stringify({ type: "interval", daysBetween: parseInt(releaseInterval) || 14 });
    }
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!title.trim()) { setError("Title is required"); return; }
    if (!url.trim()) { setError(sourceType === "url" ? "URL is required" : "Please upload a file"); return; }

    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        url: url.trim(),
        sourceType,
        description: description.trim() || "",
        disciplines: disciplines.length > 0 ? JSON.stringify(disciplines) : "",
        ranks: ranks.length > 0 ? JSON.stringify(ranks) : "",
        visibility,
        studentId: visibility === "private" ? studentId : "",
        downloadable,
        releaseOrder: releaseOrder ? parseInt(releaseOrder) : undefined,
        releaseSchedule: buildReleaseSchedule() || "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700">Title</label>
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)}
          className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#1a1a2e] focus:outline-none focus:ring-1 focus:ring-[#1a1a2e]"
          placeholder="e.g. Armbar from Guard" />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Source</label>
        <div className="flex gap-2">
          <button type="button" onClick={() => setSourceType("url")}
            className={cn("flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors",
              sourceType === "url" ? "border-[#1a1a2e] bg-[#1a1a2e]/5 text-[#1a1a2e]"
                : "border-[#e2e8f0] text-gray-500 hover:border-[#1a1a2e]/30")}>
            <Link className="h-4 w-4" /> External URL
          </button>
          <button type="button" onClick={() => setSourceType("upload")}
            className={cn("flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors",
              sourceType === "upload" ? "border-[#1a1a2e] bg-[#1a1a2e]/5 text-[#1a1a2e]"
                : "border-[#e2e8f0] text-gray-500 hover:border-[#1a1a2e]/30")}>
            <Upload className="h-4 w-4" /> Upload File
          </button>
        </div>
      </div>

      {sourceType === "url" ? (
        <div>
          <label className="block text-sm font-medium text-gray-700">Video URL</label>
          <input type="text" value={url} onChange={(e) => setUrl(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#1a1a2e] focus:outline-none focus:ring-1 focus:ring-[#1a1a2e]"
            placeholder="https://youtube.com/watch?v=..." />
        </div>
      ) : (
        <div>
          <label className="block text-sm font-medium text-gray-700">Upload Video</label>
          <div className="mt-1">
            {url ? (
              <div className="flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3">
                <Film className="h-5 w-5 text-green-600" />
                <span className="flex-1 truncate text-sm text-green-700">{url.split("/").pop()}</span>
                <button type="button" onClick={() => setUrl("")} className="text-sm text-red-500 hover:underline">Remove</button>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#e2e8f0] px-6 py-8 transition-colors hover:border-[#1a1a2e]/30 hover:bg-gray-50">
                {uploading ? (
                  <Loader2 className="mb-2 h-8 w-8 animate-spin text-gray-400" />
                ) : (
                  <>
                    <Upload className="mb-2 h-8 w-8 text-gray-400" />
                    <p className="text-sm text-gray-500">Click to upload a video file</p>
                    <p className="mt-1 text-xs text-gray-400">MP4, WebM, OGG, MOV up to 500MB</p>
                  </>
                )}
                <input type="file" accept="video/*" className="hidden" onChange={handleFileUpload} disabled={uploading} />
              </label>
            )}
          </div>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700">Description</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3}
          className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#1a1a2e] focus:outline-none focus:ring-1 focus:ring-[#1a1a2e]" />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Disciplines</label>
        <div className="mt-1 flex flex-wrap gap-2">
          {DISCIPLINES.map((d) => (
            <button key={d} type="button" onClick={() => toggleDiscipline(d)}
              className={cn("rounded-lg border px-3 py-1 text-xs font-medium transition-colors",
                disciplines.includes(d) ? "border-[#1a1a2e] bg-[#1a1a2e]/5 text-[#1a1a2e]"
                  : "border-[#e2e8f0] text-gray-500 hover:border-[#1a1a2e]/30")}>
              {d.replace("-", " ")}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Ranks</label>
        <div className="mt-1 flex flex-wrap gap-2">
          {RANKS.map((r) => (
            <button key={r} type="button" onClick={() => toggleRank(r)}
              className={cn("rounded-lg border px-3 py-1 text-xs font-medium capitalize transition-colors",
                ranks.includes(r) ? "border-[#1a1a2e] bg-[#1a1a2e]/5 text-[#1a1a2e]"
                  : "border-[#e2e8f0] text-gray-500 hover:border-[#1a1a2e]/30")}>
              {r}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Visibility</label>
        <div className="mt-1 flex gap-2">
          {VISIBILITY_OPTIONS.map((opt) => (
            <button key={opt.value} type="button" onClick={() => setVisibility(opt.value)}
              className={cn("flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                visibility === opt.value ? "border-[#1a1a2e] bg-[#1a1a2e]/5 text-[#1a1a2e]"
                  : "border-[#e2e8f0] text-gray-500 hover:border-[#1a1a2e]/30")}>
              <opt.icon className="h-3.5 w-3.5" />
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {visibility === "private" && (
        <div>
          <label className="block text-sm font-medium text-gray-700">Student</label>
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)} required
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]">
            <option value="">Select student...</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>
            ))}
          </select>
        </div>
      )}

      <div className="flex items-center gap-2">
        <input type="checkbox" id="downloadable" checked={downloadable} onChange={(e) => setDownloadable(e.target.checked)}
          className="h-4 w-4 rounded border-[#e2e8f0] text-[#1a1a2e] focus:ring-[#1a1a2e]" />
        <label htmlFor="downloadable" className="text-sm text-gray-700 flex items-center gap-1">
          <Download className="h-3.5 w-3.5" /> Allow students to download this video
        </label>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Release Order</label>
          <input type="number" value={releaseOrder} onChange={(e) => setReleaseOrder(e.target.value)}
            placeholder="Optional ordering"
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#1a1a2e] focus:outline-none focus:ring-1 focus:ring-[#1a1a2e]" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Release Schedule</label>
          <select value={releaseScheduleType} onChange={(e) => setReleaseScheduleType(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]">
            <option value="all-at-once">All at Once</option>
            <option value="interval">Timed Release</option>
          </select>
        </div>
      </div>

      {releaseScheduleType === "interval" && (
        <div>
          <label className="block text-sm font-medium text-gray-700">Days Between Releases</label>
          <input type="number" value={releaseInterval} onChange={(e) => setReleaseInterval(e.target.value)} min={1}
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#1a1a2e] focus:outline-none focus:ring-1 focus:ring-[#1a1a2e]" />
          <p className="mt-1 text-xs text-gray-400">Video becomes available this many days after the previous one is watched</p>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel}
          className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50">
          Cancel
        </button>
        <button type="submit" disabled={saving || uploading}
          className="flex items-center gap-2 rounded-lg bg-[#1a1a2e] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#333] disabled:opacity-50">
          {(saving || uploading) && <Loader2 className="h-4 w-4 animate-spin" />}
          {initial ? "Update Video" : "Add Video"}
        </button>
      </div>
    </form>
  );
}

export default function VideosPage() {
  const [videos, setVideos] = useState<VideoRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [disciplineFilter, setDisciplineFilter] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingVideo, setEditingVideo] = useState<VideoRecord | null>(null);
  const [viewingVideo, setViewingVideo] = useState<VideoRecord | null>(null);

  async function fetchVideos() {
    setLoading(true);
    const vids = await getVideos(undefined, disciplineFilter || undefined);
    setVideos(vids);
    setLoading(false);
  }

  useEffect(() => {
    fetchVideos();
  }, [disciplineFilter]);

  async function handleCreate(data: VideoFormData) {
    await createVideo(data);
    setShowAddModal(false);
    await fetchVideos();
  }

  async function handleUpdate(data: VideoFormData) {
    if (!editingVideo) return;
    await updateVideo(editingVideo.id, data);
    setEditingVideo(null);
    await fetchVideos();
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this video?")) return;
    await deleteVideo(id);
    await fetchVideos();
  }

  const featuredVideos = videos.filter(
    (v) => v.visibility === "public" || v.visibility === "students"
  );
  const staffVideos = videos.filter((v) => v.visibility === "staff");
  const privateVideos = videos.filter((v) => v.visibility === "private");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{videos.length} videos</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 rounded-lg bg-[#1a1a2e] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#333]"
        >
          <Plus className="h-4 w-4" /> Add Video
        </button>
      </div>

      <div className="flex items-center gap-3">
        <Filter className="h-4 w-4 text-gray-400" />
        <select
          value={disciplineFilter}
          onChange={(e) => setDisciplineFilter(e.target.value)}
          className="rounded-lg border border-[#e2e8f0] px-3 py-1.5 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]"
        >
          <option value="">All Disciplines</option>
          {DISCIPLINES.map((d) => (
            <option key={d} value={d}>
              {d.replace("-", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-32">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      ) : videos.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] py-32">
          <Video className="mb-3 h-12 w-12 text-gray-300" />
          <p className="text-sm font-medium text-gray-500">No videos yet</p>
          <p className="text-xs text-gray-400">Add your first video to the library.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {featuredVideos.length > 0 && (
            <div>
              <h2 className="mb-4 text-lg font-semibold text-[#1a1a2e]">Videos</h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {featuredVideos.map((video) => (
                  <VideoCard
                    key={video.id}
                    video={video}
                    onView={() => setViewingVideo(video)}
                    onEdit={() => setEditingVideo(video)}
                    onDelete={() => handleDelete(video.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {privateVideos.length > 0 && (
            <div>
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
                <Lock className="h-4 w-4 text-[#d4af37]" /> Private Videos
              </h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {privateVideos.map((video) => (
                  <VideoCard
                    key={video.id}
                    video={video}
                    onView={() => setViewingVideo(video)}
                    onEdit={() => setEditingVideo(video)}
                    onDelete={() => handleDelete(video.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {staffVideos.length > 0 && (
            <div>
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
                <Shield className="h-4 w-4 text-gray-400" /> Staff Only
              </h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {staffVideos.map((video) => (
                  <VideoCard
                    key={video.id}
                    video={video}
                    onView={() => setViewingVideo(video)}
                    onEdit={() => setEditingVideo(video)}
                    onDelete={() => handleDelete(video.id)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {(showAddModal || editingVideo) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#1a1a2e]">
                {editingVideo ? "Edit Video" : "Add Video"}
              </h3>
              <button onClick={() => { setShowAddModal(false); setEditingVideo(null); }}>
                <X className="h-5 w-5 text-gray-400" />
              </button>
            </div>
            <VideoForm
              initial={editingVideo || undefined}
              onSave={editingVideo ? handleUpdate : handleCreate}
              onCancel={() => { setShowAddModal(false); setEditingVideo(null); }}
            />
          </div>
        </div>
      )}

      {viewingVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
          <div className="w-full max-w-4xl rounded-xl bg-black p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-lg font-semibold text-white">{viewingVideo.title}</h3>
                {viewingVideo.description && (
                  <p className="mt-1 text-sm text-gray-400">{viewingVideo.description}</p>
                )}
              </div>
              <button onClick={() => setViewingVideo(null)} className="ml-4 shrink-0">
                <X className="h-6 w-6 text-gray-400 hover:text-white" />
              </button>
            </div>
            <div className="aspect-video w-full">
              <VideoPlayer video={viewingVideo} />
            </div>
            {viewingVideo.downloadable && (
              <div className="mt-3 flex justify-end">
                <a href={viewingVideo.url} download
                  className="inline-flex items-center gap-2 rounded-lg bg-[#d4af37] px-4 py-2 text-sm font-medium text-white hover:bg-[#b8962e]">
                  <Download className="h-4 w-4" /> Download
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function VideoCard({
  video,
  onView,
  onEdit,
  onDelete,
}: {
  video: VideoRecord;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isExternal = video.sourceType === "url" || isExternalUrl(video.url);
  const thumbnail = isExternal ? getThumbnailUrl(video.url) : null;
  const disciplines = parseJsonArray(video.disciplines);
  const ranks = parseJsonArray(video.ranks);

  return (
    <div className="group rounded-xl border border-[#e2e8f0] bg-white overflow-hidden transition-shadow hover:shadow-md">
      <button onClick={onView} className="block w-full text-left">
        <div className="relative aspect-video bg-gray-100">
          {thumbnail ? (
            <img src={thumbnail} alt={video.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center">
              {isExternal ? (
                <Film className="h-10 w-10 text-gray-300" />
              ) : (
                <video className="h-full w-full object-cover" preload="metadata">
                  <source src={video.url} />
                </video>
              )}
            </div>
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1a1a2e]/90 text-white opacity-0 transition-opacity group-hover:opacity-100">
              <ExternalLink className="h-5 w-5" />
            </div>
          </div>
          {video.studentId && (
            <div className="absolute right-2 top-2 rounded-full bg-[#d4af37] px-2 py-0.5 text-[10px] font-medium text-white">
              Private
            </div>
          )}
        </div>
      </button>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#1a1a2e] line-clamp-2">{video.title}</h3>
          <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <button onClick={onEdit} className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-[#1a1a2e]">
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button onClick={onDelete} className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-500">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {disciplines.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {disciplines.map((d) => (
              <span key={d}
                className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700">
                {d.replace("-", " ")}
              </span>
            ))}
          </div>
        )}

        {ranks.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {ranks.map((r) => (
              <span key={r}
                className="inline-flex items-center rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-medium capitalize text-purple-700">
                {r}
              </span>
            ))}
          </div>
        )}

        <div className="mt-2 flex items-center gap-2 text-[10px] text-gray-400">
          {video.visibility === "public" && <Globe className="h-3 w-3" />}
          {video.visibility === "staff" && <Shield className="h-3 w-3" />}
          {video.visibility === "students" && <Users className="h-3 w-3" />}
          {video.visibility === "private" && <Lock className="h-3 w-3" />}
          <span className="capitalize">{video.visibility}</span>
          {video.downloadable && <><Download className="h-3 w-3" /> Downloadable</>}
          {video.releaseSchedule && <span className="ml-1 text-[10px] text-[#d4af37]">Scheduled</span>}
        </div>
      </div>
    </div>
  );
}
