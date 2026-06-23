"use client";

import { useState, useCallback } from "react";
import { Film, Play, Download, CheckCircle, Clock, Loader2, Lock, X } from "lucide-react";

type VideoRecord = {
  id: string;
  title: string;
  description: string | null;
  url: string;
  sourceType: string;
  thumbnailUrl: string | null;
  duration: number | null;
  disciplines: string | null;
  ranks: string | null;
  visibility: string;
  studentId: string | null;
  downloadable: boolean;
  releaseOrder: number | null;
  releaseSchedule: string | null;
  progress: { id: string; watched: boolean; watchedAt: Date | null; downloadCount: number }[];
};

type ProgressRecord = {
  id: string;
  videoId: string;
  studentId: string;
  watched: boolean;
  watchedAt: Date | null;
  downloadCount: number;
  releasedAt: Date | null;
};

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

export default function StudentVideosClient({
  videos: initialVideos,
  progress,
  studentId,
}: {
  videos: VideoRecord[];
  progress: ProgressRecord[];
  studentId: string;
}) {
  const [videos, setVideos] = useState(initialVideos);
  const [viewing, setViewing] = useState<VideoRecord | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  const handleWatch = useCallback(async (videoId: string) => {
    try {
      await fetch("/api/student/video-progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId, action: "watch" }),
      });
      setVideos((prev) =>
        prev.map((v) =>
          v.id === videoId
            ? { ...v, progress: [{ id: "", watched: true, watchedAt: new Date(), downloadCount: 0 }] }
            : v
        )
      );
    } catch {}
  }, []);

  const handleDownload = useCallback(async (videoId: string, url: string) => {
    setDownloading(videoId);
    try {
      await fetch("/api/student/video-progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId, action: "download" }),
      });
      const a = document.createElement("a");
      a.href = url;
      a.download = "";
      a.click();
    } catch {}
    setDownloading(null);
  }, []);

  const isExternal = (v: VideoRecord) => v.sourceType === "url" || isExternalUrl(v.url);
  const videoProgress = (v: VideoRecord) => progress.find((p) => p.videoId === v.id);
  const isWatched = (v: VideoRecord) => videoProgress(v)?.watched;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1a2e]">Video Library</h1>
        <p className="mt-1 text-sm text-gray-500">Watch technique videos and track your progress</p>
      </div>

      {videos.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] bg-white py-24">
          <Film className="mb-4 h-12 w-12 text-gray-300" />
          <h3 className="text-lg font-medium text-gray-500">No videos available</h3>
          <p className="mt-1 text-sm text-gray-400">Your school hasn&apos;t published any videos yet.</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((video) => {
            const isPrivate = video.studentId === studentId;
            const watched = video.progress?.[0]?.watched || false;
            return (
              <div key={video.id} className="group rounded-xl border border-[#e2e8f0] bg-white overflow-hidden transition-shadow hover:shadow-md">
                <button
                  onClick={() => { setViewing(video); if (!watched) handleWatch(video.id); }}
                  className="block w-full text-left"
                >
                  <div className="relative aspect-video bg-gray-100">
                    {isExternal(video) ? (
                      <div className="flex h-full items-center justify-center">
                        <Film className="h-10 w-10 text-gray-300" />
                      </div>
                    ) : (
                      <video className="h-full w-full object-cover" preload="metadata">
                        <source src={video.url} />
                      </video>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#d4af37]/90 text-white opacity-0 transition-opacity group-hover:opacity-100">
                        <Play className="h-5 w-5 ml-0.5" />
                      </div>
                    </div>
                    {watched && (
                      <div className="absolute left-2 top-2 rounded-full bg-green-500 px-2 py-0.5 text-[10px] font-medium text-white flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" /> Watched
                      </div>
                    )}
                    {isPrivate && (
                      <div className="absolute right-2 top-2 rounded-full bg-[#d4af37] px-2 py-0.5 text-[10px] font-medium text-white">
                        Private
                      </div>
                    )}
                  </div>
                </button>

                <div className="p-4">
                  <h3 className="text-sm font-semibold text-[#1a1a2e]">{video.title}</h3>
                  {video.description && (
                    <p className="mt-1 text-xs text-gray-500 line-clamp-2">{video.description}</p>
                  )}
                  <div className="mt-3 flex items-center gap-3">
                    <button
                      onClick={() => { setViewing(video); if (!watched) handleWatch(video.id); }}
                      className="flex items-center gap-1.5 rounded-lg bg-[#1a1a2e] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#333]"
                    >
                      <Play className="h-3 w-3" /> Watch
                    </button>
                    {video.downloadable && (
                      <button
                        onClick={() => handleDownload(video.id, video.url)}
                        disabled={downloading === video.id}
                        className="flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50"
                      >
                        {downloading === video.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Download className="h-3 w-3" />
                        )}
                        Download
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Video Player Modal */}
      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
          <div className="w-full max-w-4xl rounded-xl bg-black p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-lg font-semibold text-white">{viewing.title}</h3>
                {viewing.description && (
                  <p className="mt-1 text-sm text-gray-400">{viewing.description}</p>
                )}
              </div>
              <button onClick={() => setViewing(null)} className="ml-4 shrink-0">
                <X className="h-6 w-6 text-gray-400 hover:text-white" />
              </button>
            </div>
            <div className="aspect-video w-full">
              {isExternal(viewing) ? (
                <iframe
                  src={getYouTubeEmbedUrl(viewing.url)}
                  className="h-full w-full rounded-lg"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video controls className="h-full w-full rounded-lg bg-black">
                  <source src={viewing.url} />
                </video>
              )}
            </div>
            {viewing.downloadable && (
              <div className="mt-3 flex justify-end">
                <button
                  onClick={() => handleDownload(viewing.id, viewing.url)}
                  disabled={downloading === viewing.id}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#d4af37] px-4 py-2 text-sm font-medium text-white hover:bg-[#b8962e]"
                >
                  {downloading === viewing.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  Download Video
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
