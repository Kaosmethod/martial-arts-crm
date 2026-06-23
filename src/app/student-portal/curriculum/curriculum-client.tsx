"use client";

import { useState } from "react";
import { ChevronDown, PlayCircle, CheckCircle2, Circle } from "lucide-react";
import { SKILL_LEVELS, skillLevelLabel } from "@/lib/curriculum-types";

type Belt = { name: string; color: string; sortOrder: number; discipline: string };
type Item = {
  id: string; discipline: string; rank: string; title: string;
  description: string | null; category: string | null; sortOrder: number;
  video: { id: string; title: string; url: string } | null;
  progress: { id: string; status: string }[];
};

const statusColors: Record<string, string> = {
  introduced: "text-gray-300",
  novice: "text-blue-400",
  adapt: "text-yellow-500",
  expert: "text-purple-500",
  mastered: "text-green-500",
};

const statusBgColors: Record<string, string> = {
  introduced: "bg-gray-100",
  novice: "bg-blue-100",
  adapt: "bg-yellow-100",
  expert: "bg-purple-100",
  mastered: "bg-green-100",
};

export default function StudentCurriculumClient({
  belts, items, disciplines, currentRank,
}: {
  belts: Belt[];
  items: Item[];
  disciplines: string[];
  currentRank: string;
}) {
  const [discipline, setDiscipline] = useState(disciplines[0] || "");
  const [expandedRanks, setExpandedRanks] = useState<Record<string, boolean>>({});

  const disciplineItems = items.filter((i) => i.discipline === discipline);
  const disciplineBelts = belts.filter((b) => b.discipline === discipline);

  const ranks = [...new Set(disciplineItems.map((i) => i.rank))].sort(
    (a, b) => disciplineBelts.findIndex((fb) => fb.name.toLowerCase() === a) -
             disciplineBelts.findIndex((fb) => fb.name.toLowerCase() === b)
  );

  const toggleRank = (rank: string) => {
    setExpandedRanks((prev) => ({ ...prev, [rank]: !prev[rank] }));
  };

  const getStatus = (item: Item) => item.progress?.[0]?.status || "introduced";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1a2e]">Curriculum Progress</h1>
        <p className="mt-1 text-sm text-gray-500">
          Track your progress on each technique. Current rank: <span className="font-semibold capitalize">{currentRank}</span>
        </p>
      </div>

      {disciplines.length > 1 && (
        <div className="flex gap-2 border-b border-[#e2e8f0] pb-2">
          {disciplines.map((d) => (
            <button
              key={d}
              onClick={() => setDiscipline(d)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                discipline === d ? "bg-[#1a1a2e] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {d.toUpperCase()}
            </button>
          ))}
        </div>
      )}

      {ranks.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] bg-white py-16">
          <CheckCircle2 className="mb-4 h-12 w-12 text-gray-300" />
          <h3 className="text-lg font-medium text-[#1a1a2e]">No curriculum configured</h3>
          <p className="mt-1 text-sm text-gray-500">Your school hasn&apos;t set up curriculum tracking yet.</p>
        </div>
      )}

      <div className="space-y-4">
        {ranks.map((rank) => {
          const rankItems = disciplineItems.filter((i) => i.rank === rank);
          const belt = disciplineBelts.find((b) => b.name.toLowerCase() === rank);
          const isExpanded = expandedRanks[rank] ?? (rank === currentRank);
          const mastered = rankItems.filter((i) => getStatus(i) === "mastered").length;

          return (
            <div key={rank} className="rounded-xl border border-[#e2e8f0] bg-white overflow-hidden">
              <button
                onClick={() => toggleRank(rank)}
                className="flex w-full items-center gap-3 p-4 text-left hover:bg-gray-50"
              >
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-full shrink-0"
                  style={{ backgroundColor: belt?.color || "#e2e8f0" }}
                >
                  <span className="text-sm font-bold" style={{ color: belt?.color === "#ffffff" ? "#1a1a2e" : "#fff" }}>
                    {rank.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1">
                  <h2 className="text-lg font-semibold text-[#1a1a2e]">
                    {rank.charAt(0).toUpperCase() + rank.slice(1)} Belt
                  </h2>
                  <p className="text-xs text-gray-500">
                    {mastered}/{rankItems.length} mastered · {rankItems.length} items
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex gap-0.5">
                    {rankItems.map((item) => (
                      <div
                        key={item.id}
                        className={`h-2 w-2 rounded-full ${statusBgColors[getStatus(item)] || "bg-gray-100"}`}
                        title={`${item.title}: ${skillLevelLabel(getStatus(item))}`}
                      />
                    ))}
                  </div>
                  <ChevronDown className={`h-5 w-5 text-gray-400 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-[#e2e8f0] px-4 py-3">
                  <div className="space-y-2">
                    {rankItems.map((item) => {
                      const status = getStatus(item);
                      return (
                        <div key={item.id} className="flex items-center gap-3 rounded-lg border border-[#e2e8f0] p-3">
                          <div className={`flex h-8 w-8 items-center justify-center rounded-full ${statusBgColors[status] || "bg-gray-100"}`}>
                            <span className={`text-xs font-bold ${statusColors[status] || "text-gray-400"}`}>
                              {status.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-[#1a1a2e]">{item.title}</p>
                            <div className="mt-1 flex items-center gap-2">
                              <div className="flex gap-1">
                                {SKILL_LEVELS.map((level) => (
                                  <span
                                    key={level}
                                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                      status === level
                                        ? `${statusBgColors[level]} ${statusColors[level]}`
                                        : "bg-gray-50 text-gray-300"
                                    }`}
                                  >
                                    {level === "introduced" ? "I" :
                                     level === "novice" ? "N" :
                                     level === "adapt" ? "A" :
                                     level === "expert" ? "E" : "M"}
                                  </span>
                                ))}
                              </div>
                              <span className="text-[10px] font-medium text-gray-400">{skillLevelLabel(status)}</span>
                            </div>
                          </div>
                          {item.video && (
                            <a
                              href={item.video.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="shrink-0 rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-[#d4af37]"
                            >
                              <PlayCircle className="h-4 w-4" />
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-[#e2e8f0] bg-white p-4">
        <h3 className="text-sm font-semibold text-[#1a1a2e] mb-3">Skill Level Legend</h3>
        <div className="grid grid-cols-5 gap-3">
          {SKILL_LEVELS.map((level, i) => (
            <div key={level} className="text-center">
              <div className={`mx-auto mb-1 flex h-8 w-8 items-center justify-center rounded-full ${statusBgColors[level]}`}>
                <span className={`text-xs font-bold ${statusColors[level]}`}>{i + 1}</span>
              </div>
              <p className="text-[10px] font-medium text-gray-600">{skillLevelLabel(level)}</p>
              <p className="text-[9px] text-gray-400">
                {level === "introduced" ? "First exposure" :
                 level === "novice" ? "Basic understanding" :
                 level === "adapt" ? "Consistent execution" :
                 level === "expert" ? "Teachable to others" : "Mastered"}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
