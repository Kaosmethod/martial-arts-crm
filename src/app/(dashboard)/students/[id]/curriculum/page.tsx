"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Circle, PlayCircle, ClipboardList, Search, Filter } from "lucide-react";

interface Video {
  id: string;
  title: string;
  url: string;
}

interface CurriculumItem {
  id: string;
  discipline: string;
  rank: string;
  title: string;
  description: string | null;
  category: string | null;
  videoId: string | null;
  sortOrder: number;
  video: Video | null;
  _count: { progress: number };
}

interface Progress {
  id: string;
  curriculumItemId: string;
  status: string;
  completedAt: string;
  instructorNote: string | null;
  item: CurriculumItem;
}

interface StudentData {
  id: string;
  firstName: string;
  lastName: string;
  beltHistory: { rank: string; discipline: string; promotedAt: string }[];
}

const beltColors: Record<string, string> = {
  white: "text-gray-300",
  blue: "text-blue-500",
  purple: "text-purple-500",
  brown: "text-amber-700",
  black: "text-gray-900",
  yellow: "text-yellow-500",
  orange: "text-orange-500",
  green: "text-green-600",
  red: "text-red-600",
};

const beltBgColors: Record<string, string> = {
  white: "bg-gray-100",
  blue: "bg-blue-100",
  purple: "bg-purple-100",
  brown: "bg-amber-100",
  black: "bg-gray-200",
  yellow: "bg-yellow-100",
  orange: "bg-orange-100",
  green: "bg-green-100",
  red: "bg-red-100",
};

const DISCIPLINES = ["bjj", "muay-thai", "karate", "tkd", "judo"];

const RANK_ORDER = ["white", "yellow", "orange", "green", "blue", "purple", "brown", "red", "black"];

export default function CurriculumPage() {
  const params = useParams();
  const studentId = params.id as string;

  const [student, setStudent] = useState<StudentData | null>(null);
  const [items, setItems] = useState<CurriculumItem[]>([]);
  const [progress, setProgress] = useState<Progress[]>([]);
  const [discipline, setDiscipline] = useState("bjj");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [showNoteInput, setShowNoteInput] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [studentRes, itemsRes, progressRes] = await Promise.all([
        fetch(`/api/students/${studentId}`),
        fetch(`/api/students/${studentId}/curriculum?discipline=${discipline}`),
        fetch(`/api/students/${studentId}/curriculum/progress?discipline=${discipline}`),
      ]);
      if (studentRes.ok) setStudent(await studentRes.json());
      if (itemsRes.ok) setItems(await itemsRes.json());
      if (progressRes.ok) setProgress(await progressRes.json());
    } catch (e) {
      console.error("Failed to load curriculum data", e);
    } finally {
      setLoading(false);
    }
  }, [studentId, discipline]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleMarkComplete = async (itemId: string) => {
    setCompleting(itemId);
    try {
      const res = await fetch(`/api/students/${studentId}/curriculum/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ curriculumItemId: itemId, instructorNote: note || undefined }),
      });
      if (res.ok) {
        setNote("");
        setShowNoteInput(null);
        await fetchData();
      }
    } finally {
      setCompleting(null);
    }
  };

  const completedIds = new Set(progress.map((p) => p.curriculumItemId));

  const ranks = [...new Set(items.map((i) => i.rank))].sort(
    (a, b) => RANK_ORDER.indexOf(a) - RANK_ORDER.indexOf(b)
  );

  const filteredItems = search
    ? items.filter((i) => i.title.toLowerCase().includes(search.toLowerCase()))
    : items;

  if (loading) {
    return (
      <div className="space-y-6">
        <Link href={`/students/${studentId}`} className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#c53030]">
          <ArrowLeft className="h-4 w-4" /> Back to Student
        </Link>
        <div className="flex items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#e2e8f0] border-t-[#c53030]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link href={`/students/${studentId}`} className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#c53030]">
        <ArrowLeft className="h-4 w-4" /> Back to Student
      </Link>

      {/* Header */}
      <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#1a1a2e]">
              {student ? `${student.firstName} ${student.lastName}` : "Student"}
            </h1>
            <p className="mt-1 text-sm text-gray-500">Curriculum Progress</p>
          </div>
          {student && student.beltHistory[0] && (
            <div className="flex items-center gap-3">
              <span className={`text-sm font-medium ${beltColors[student.beltHistory[0].rank] || "text-gray-500"}`}>
                {student.beltHistory[0].rank.charAt(0).toUpperCase() + student.beltHistory[0].rank.slice(1)}
              </span>
              <span className="text-sm text-gray-400">
                {student.beltHistory[0].discipline.toUpperCase()}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Discipline Tabs */}
      <div className="flex gap-2 border-b border-[#e2e8f0] pb-2">
        {DISCIPLINES.map((d) => (
          <button
            key={d}
            onClick={() => setDiscipline(d)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              discipline === d
                ? "bg-[#c53030] text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {d.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Search curriculum items..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-[#e2e8f0] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
        />
      </div>

      {/* Curriculum by Rank */}
      {ranks.length === 0 && !loading && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] bg-white py-16">
          <ClipboardList className="mb-4 h-12 w-12 text-gray-300" />
          <h3 className="text-lg font-medium text-[#1a1a2e]">No curriculum items</h3>
          <p className="mt-1 text-sm text-gray-500">No items defined for {discipline.toUpperCase()} yet.</p>
        </div>
      )}

      {ranks.map((rank) => {
        const rankItems = filteredItems.filter((i) => i.rank === rank);
        const completedCount = rankItems.filter((i) => completedIds.has(i.id)).length;
        return (
          <div key={rank} className="rounded-xl border border-[#e2e8f0] bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-full ${beltBgColors[rank] || "bg-gray-100"}`}>
                  <span className={`text-sm font-bold ${beltColors[rank] || ""}`}>
                    {rank.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#1a1a2e]">
                    {rank.charAt(0).toUpperCase() + rank.slice(1)} Belt
                  </h2>
                  <p className="text-xs text-gray-500">
                    {completedCount}/{rankItems.length} techniques completed
                  </p>
                </div>
              </div>
              <div className="flex h-2 w-32 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="rounded-full bg-[#c53030] transition-all"
                  style={{ width: `${rankItems.length ? (completedCount / rankItems.length) * 100 : 0}%` }}
                />
              </div>
            </div>
            <div className="space-y-2">
              {rankItems.map((item) => {
                const isCompleted = completedIds.has(item.id);
                const prog = progress.find((p) => p.curriculumItemId === item.id);
                return (
                  <div
                    key={item.id}
                    className={`flex items-start gap-3 rounded-lg border p-3 transition-colors ${
                      isCompleted ? "border-green-200 bg-green-50" : "border-[#e2e8f0]"
                    }`}
                  >
                    <button
                      onClick={() => {
                        if (isCompleted) return;
                        if (showNoteInput === item.id) {
                          handleMarkComplete(item.id);
                        } else {
                          setShowNoteInput(item.id);
                          setNote(prog?.instructorNote || "");
                        }
                      }}
                      disabled={isCompleted || completing === item.id}
                      className={`mt-0.5 flex-shrink-0 transition-colors ${
                        isCompleted ? "text-green-500" : "text-gray-300 hover:text-[#c53030]"
                      }`}
                      title={isCompleted ? "Completed" : "Mark as completed"}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-[#1a1a2e]">{item.title}</p>
                        {item.category && (
                          <span className="inline-flex rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                            {item.category}
                          </span>
                        )}
                      </div>
                      {item.description && (
                        <p className="mt-0.5 text-xs text-gray-500">{item.description}</p>
                      )}
                      {item.video && (
                        <a
                          href={item.video.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs text-[#c53030] hover:underline"
                        >
                          <PlayCircle className="h-3 w-3" /> {item.video.title}
                        </a>
                      )}
                      {showNoteInput === item.id && (
                        <div className="mt-2 flex gap-2">
                          <input
                            type="text"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Optional instructor note..."
                            className="flex-1 rounded-lg border border-[#e2e8f0] px-3 py-1.5 text-xs outline-none focus:border-[#c53030]"
                            autoFocus
                          />
                          <button
                            onClick={() => handleMarkComplete(item.id)}
                            disabled={completing === item.id}
                            className="rounded-lg bg-[#c53030] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#9b2c2c] disabled:opacity-50"
                          >
                            {completing === item.id ? "..." : "Confirm"}
                          </button>
                          <button
                            onClick={() => { setShowNoteInput(null); setNote(""); }}
                            className="rounded-lg border border-[#e2e8f0] px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                      {prog?.instructorNote && showNoteInput !== item.id && (
                        <p className="mt-1 text-xs text-gray-400">Note: {prog.instructorNote}</p>
                      )}
                    </div>
                    {isCompleted && prog && (
                      <span className="flex-shrink-0 text-xs text-gray-400">
                        {new Date(prog.completedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
