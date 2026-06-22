"use client";

import { useEffect, useState, useMemo, use } from "react";
import { useRouter } from "next/navigation";
import {
  getClassWithAttendance,
  upsertAttendance,
} from "@/lib/actions/scheduling";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Check,
  X,
  Clock,
  User,
  Save,
} from "lucide-react";

type ClassData = Awaited<ReturnType<typeof getClassWithAttendance>>;

const beltColors: Record<string, string> = {
  white: "text-gray-300",
  blue: "text-blue-500",
  purple: "text-purple-500",
  brown: "text-amber-700",
  black: "text-gray-900",
  red: "text-red-600",
};

function formatTime(d: Date) {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatDate(d: Date) {
  return d.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export default function ClassAttendancePage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const { classId } = use(params);
  const router = useRouter();
  const [data, setData] = useState<ClassData>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statuses, setStatuses] = useState<Record<string, string>>({});

  useEffect(() => {
    getClassWithAttendance(classId).then((d) => {
      setData(d);
      if (d) {
        const initialNotes: Record<string, string> = {};
        const initialStatuses: Record<string, string> = {};
        for (const a of d.class.attendance) {
          initialNotes[a.studentId] = a.notes || "";
          initialStatuses[a.studentId] = a.status;
        }
        setNotes(initialNotes);
        setStatuses(initialStatuses);
      }
      setLoading(false);
    });
  }, [classId]);

  async function handleSave() {
    if (!data) return;
    setSaving(true);
    try {
      for (const student of data.students) {
        const status = statuses[student.id] || "";
        if (!status) continue;
        const note = notes[student.id] || undefined;
        await upsertAttendance(classId, student.id, status, note);
      }
      const d = await getClassWithAttendance(classId);
      setData(d);
    } finally {
      setSaving(false);
    }
  }

  async function handleCheckInAll() {
    if (!data) return;
    const newStatuses = { ...statuses };
    for (const student of data.students) {
      if (!newStatuses[student.id]) {
        newStatuses[student.id] = "present";
      }
    }
    setStatuses(newStatuses);
  }

  function handleSetStatus(studentId: string, status: string) {
    setStatuses((prev) => ({ ...prev, [studentId]: status }));
  }

  const { checkedIn, notCheckedIn } = useMemo(() => {
    if (!data) return { checkedIn: [], notCheckedIn: [] };
    const ci: typeof data.students = [];
    const nci: typeof data.students = [];
    for (const s of data.students) {
      if (statuses[s.id] === "present") ci.push(s);
      else nci.push(s);
    }
    return { checkedIn: ci, notCheckedIn: nci };
  }, [data, statuses]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-gray-400">
        <Clock className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-gray-400">
        <p className="text-lg">Class not found</p>
      </div>
    );
  }

  const cls = data.class;

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-24">
      {/* Header */}
      <div className="flex items-start gap-4">
        <button
          onClick={() => router.back()}
          className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e2e8f0] transition-colors hover:bg-gray-50"
        >
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div
              className="h-3 w-3 rounded-full shrink-0"
              style={{ backgroundColor: cls.program.color || "#c53030" }}
            />
            <h1 className="text-2xl font-bold text-[#1a1a2e] truncate">
              {cls.program.name}
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {formatTime(cls.date)} –{" "}
              {cls.endTime ? formatTime(new Date(cls.endTime)) : "?"}
            </span>
            <span>{formatDate(cls.date)}</span>
            {cls.instructor?.name && (
              <span className="flex items-center gap-1">
                <User className="h-3.5 w-3.5" />
                {cls.instructor.name}
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Bulk actions */}
      <div className="flex gap-3">
        <button
          onClick={handleCheckInAll}
          className="flex items-center gap-2 rounded-xl bg-[#c53030] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] active:scale-[0.98]"
        >
          <Check className="h-4 w-4" /> Check In All Present
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] px-5 py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 active:scale-[0.98] disabled:opacity-50"
        >
          <Save className={cn("h-4 w-4", saving && "animate-spin")} />{" "}
          {saving ? "Saving..." : "Save All"}
        </button>
      </div>

      {/* Student roster */}
      <div className="space-y-2">
        {notCheckedIn.map((student) => {
          const latestBelt = student.beltHistory[0];
          return (
            <div
              key={student.id}
              className="rounded-xl border border-[#e2e8f0] bg-white transition-colors"
            >
              <div className="flex items-center gap-3 p-4">
                <div
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                    latestBelt
                      ? beltColors[latestBelt.rank] || "text-gray-500 bg-gray-100"
                      : "bg-gray-100 text-gray-400",
                  )}
                >
                  {student.firstName.charAt(0)}
                  {student.lastName.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-[#1a1a2e]">
                    {student.firstName} {student.lastName}
                  </p>
                  {latestBelt && (
                    <p className={cn("text-xs", beltColors[latestBelt.rank] || "text-gray-400")}>
                      {latestBelt.rank.charAt(0).toUpperCase() + latestBelt.rank.slice(1)} ·{" "}
                      {latestBelt.discipline.toUpperCase()}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => handleSetStatus(student.id, "present")}
                    className="flex h-11 items-center gap-1.5 rounded-lg bg-green-50 px-3 text-sm font-medium text-green-700 transition-colors hover:bg-green-100 active:scale-[0.98]"
                  >
                    <Check className="h-4 w-4" /> Check In
                  </button>
                  <button
                    onClick={() => handleSetStatus(student.id, "absent")}
                    className="flex h-11 items-center gap-1.5 rounded-lg bg-red-50 px-3 text-sm font-medium text-red-600 transition-colors hover:bg-red-100 active:scale-[0.98]"
                  >
                    <X className="h-4 w-4" /> Absent
                  </button>
                </div>
              </div>
              <div className="border-t border-[#e2e8f0] px-4 py-3">
                <input
                  placeholder="Add note..."
                  value={notes[student.id] || ""}
                  onChange={(e) =>
                    setNotes((prev) => ({ ...prev, [student.id]: e.target.value }))
                  }
                  className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Checked In group */}
      {checkedIn.length > 0 && (
        <div>
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-green-700">
            <Check className="h-4 w-4" /> Checked In ({checkedIn.length})
          </h3>
          <div className="space-y-2">
            {checkedIn.map((student) => {
              const att = cls.attendance.find((a) => a.studentId === student.id);
              const latestBelt = student.beltHistory[0];
              return (
                <div
                  key={student.id}
                  className="rounded-xl border border-green-200 bg-green-50"
                >
                  <div className="flex items-center gap-3 p-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-green-200 text-green-700">
                      <Check className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-green-800">
                        {student.firstName} {student.lastName}
                      </p>
                      {latestBelt && (
                        <p className={cn("text-xs", beltColors[latestBelt.rank] || "text-gray-400")}>
                          {latestBelt.rank.charAt(0).toUpperCase() + latestBelt.rank.slice(1)} ·{" "}
                          {latestBelt.discipline.toUpperCase()}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-green-600">
                      <Clock className="h-3.5 w-3.5" />
                      {att?.checkInAt && formatTime(new Date(att.checkInAt))}
                    </div>
                    <button
                      onClick={() => handleSetStatus(student.id, "")}
                      className="flex h-11 items-center rounded-lg border border-green-300 px-3 text-sm font-medium text-green-700 transition-colors hover:bg-green-100 active:scale-[0.98]"
                    >
                      Undo
                    </button>
                  </div>
                  <div className="border-t border-green-200 px-4 py-3">
                    <input
                      placeholder="Add note..."
                      value={notes[student.id] || ""}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [student.id]: e.target.value }))
                      }
                      className="w-full rounded-lg border border-green-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Fixed save bar */}
      <div className="fixed bottom-0 left-0 right-0 border-t border-[#e2e8f0] bg-white p-4 ml-60">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <p className="text-sm text-gray-500">
            {checkedIn.length} / {data.students.length} checked in
          </p>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-[#c53030] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] active:scale-[0.98] disabled:opacity-50"
          >
            <Save className={cn("h-4 w-4", saving && "animate-spin")} />
            {saving ? "Saving..." : "Save All Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
