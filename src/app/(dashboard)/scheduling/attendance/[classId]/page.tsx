"use client";

import { useCallback, useEffect, useState, useMemo, use } from "react";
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
  List,
  Bell,
  Plus,
  Printer,
  UserPlus,
  Search,
  Loader2,
  CheckCircle,
  AlertCircle,
  Timer,
  ChevronDown,
} from "lucide-react";
import {
  getWaitlistForClass,
  addToWaitlist,
  removeFromWaitlist,
  processNextFromWaitlist,
  respondToWaitlistOffer,
} from "@/lib/actions/waitlist";
import { getStudents } from "@/lib/actions/students";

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

  // Waitlist state
  const [waitlistEntries, setWaitlistEntries] = useState<Awaited<ReturnType<typeof getWaitlistForClass>>>([]);
  const [showWaitlist, setShowWaitlist] = useState(false);
  const [showAddToWaitlist, setShowAddToWaitlist] = useState(false);
  const [allStudents, setAllStudents] = useState<Awaited<ReturnType<typeof getStudents>>>([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [processingNotify, setProcessingNotify] = useState(false);
  const [addingToWaitlist, setAddingToWaitlist] = useState(false);

  async function fetchWaitlist() {
    const entries = await getWaitlistForClass(classId);
    setWaitlistEntries(entries);
  }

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
    fetchWaitlist();
  }, [classId]);

  async function handleAddToWaitlist(studentId: string) {
    setAddingToWaitlist(true);
    try {
      await addToWaitlist(classId, studentId);
      setShowAddToWaitlist(false);
      setStudentSearch("");
      await fetchWaitlist();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to add to waitlist");
    } finally {
      setAddingToWaitlist(false);
    }
  }

  async function handleRemoveFromWaitlist(entryId: string) {
    await removeFromWaitlist(entryId);
    await fetchWaitlist();
  }

  async function handleNotifyNext() {
    setProcessingNotify(true);
    try {
      await processNextFromWaitlist(classId);
      await fetchWaitlist();
    } finally {
      setProcessingNotify(false);
    }
  }

  async function handleRespond(entryId: string, response: string) {
    await respondToWaitlistOffer(entryId, response);
    await fetchWaitlist();
  }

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

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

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
      <div className="no-print flex items-start gap-4">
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
      <div className="no-print flex gap-3">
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
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] px-5 py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 active:scale-[0.98]"
        >
          <Printer className="h-4 w-4" /> Print Roster
        </button>
      </div>

      {/* Print Roster */}
      <div className="print-roster">
        <div className="print-header">
          <div className="flex items-center gap-2">
            <div
              className="h-3 w-3 rounded-full shrink-0"
              style={{ backgroundColor: cls.program.color || "#c53030" }}
            />
            <h2 className="text-xl font-bold text-[#1a1a2e]">{cls.program.name}</h2>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {formatDate(cls.date)} · {formatTime(cls.date)}
            {cls.endTime && <> – {formatTime(new Date(cls.endTime))}</>}
            {cls.instructor?.name && <> · Instructor: {cls.instructor.name}</>}
          </p>
        </div>

        <table className="print-table">
          <thead>
            <tr>
              <th className="print-col-num">#</th>
              <th className="print-col-name">Student</th>
              <th className="print-col-belt">Belt / Rank</th>
              <th className="print-col-present">P</th>
              <th className="print-col-notes">Notes</th>
            </tr>
          </thead>
          <tbody>
            {data.students.map((student, idx) => {
              const latestBelt = student.beltHistory[0];
              return (
                <tr key={student.id}>
                  <td className="print-cell-num">{idx + 1}</td>
                  <td className="print-cell-name">
                    {student.firstName} {student.lastName}
                  </td>
                  <td className="print-cell-belt">
                    {latestBelt
                      ? `${latestBelt.rank.charAt(0).toUpperCase() + latestBelt.rank.slice(1)} · ${latestBelt.discipline.toUpperCase()}`
                      : "—"}
                  </td>
                  <td className="print-cell-present">☐</td>
                  <td className="print-cell-notes"></td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="print-footer">
          <p className="text-xs text-gray-400">
            Total enrolled: {data.students.length} · Printed {new Date().toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* Student roster */}
      <div className="no-print space-y-2">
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
        <div className="no-print">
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

      {/* ── Waitlist Section ── */}
      <div className="no-print rounded-xl border border-[#e2e8f0] bg-white overflow-hidden">
        <button
          onClick={() => setShowWaitlist(!showWaitlist)}
          className="flex w-full items-center justify-between px-6 py-4 transition-colors hover:bg-gray-50"
        >
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <List className="h-5 w-5 text-[#c53030]" /> Waitlist ({waitlistEntries.length})
          </h2>
          <div className="flex items-center gap-2">
            {waitlistEntries.filter((e) => !e.notifiedAt && !e.response).length > 0 && (
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#c53030] text-[10px] font-bold text-white">
                {waitlistEntries.filter((e) => !e.notifiedAt && !e.response).length}
              </span>
            )}
            <ChevronDown className={cn("h-4 w-4 text-gray-400 transition-transform", showWaitlist && "rotate-180")} />
          </div>
        </button>

        {showWaitlist && (
          <div className="border-t border-[#e2e8f0] p-4 space-y-4">
            {/* Actions */}
            <div className="flex gap-2">
              <button
                onClick={() => {
                  getStudents().then(setAllStudents);
                  setShowAddToWaitlist(true);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] px-3 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                <UserPlus className="h-3.5 w-3.5" /> Add to Waitlist
              </button>
              <button
                onClick={handleNotifyNext}
                disabled={processingNotify || waitlistEntries.filter((e) => !e.notifiedAt && !e.response).length === 0}
                className="flex items-center gap-1.5 rounded-lg bg-[#c53030] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
              >
                {processingNotify ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Bell className="h-3.5 w-3.5" />
                )}
                Notify Next
              </button>
            </div>

            {/* Add to Waitlist Modal */}
            {showAddToWaitlist && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-[#1a1a2e]">Add to Waitlist</h3>
                    <button onClick={() => { setShowAddToWaitlist(false); setStudentSearch(""); }}>
                      <X className="h-5 w-5 text-gray-400" />
                    </button>
                  </div>
                  <div className="relative mb-4">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      className="block w-full rounded-lg border border-[#e2e8f0] pl-9 pr-3 py-2 text-sm focus:border-[#c53030] focus:outline-none focus:ring-1 focus:ring-[#c53030]"
                      placeholder="Search students..."
                      autoFocus
                    />
                  </div>
                  <div className="max-h-60 space-y-1 overflow-y-auto">
                    {allStudents
                      .filter(
                        (s) =>
                          s.isActive &&
                          (`${s.firstName} ${s.lastName}`.toLowerCase().includes(studentSearch.toLowerCase()) ||
                            s.email?.toLowerCase().includes(studentSearch.toLowerCase()))
                      )
                      .slice(0, 20)
                      .map((s) => {
                        const alreadyOnList = waitlistEntries.some(
                          (e) => e.studentId === s.id && !e.response
                        );
                        return (
                          <button
                            key={s.id}
                            onClick={() => !alreadyOnList && handleAddToWaitlist(s.id)}
                            disabled={alreadyOnList || addingToWaitlist}
                            className={cn(
                              "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                              alreadyOnList
                                ? "cursor-not-allowed text-gray-400"
                                : "text-[#1a1a2e] hover:bg-gray-50"
                            )}
                          >
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-500">
                              {s.firstName.charAt(0)}{s.lastName.charAt(0)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="truncate font-medium">{s.firstName} {s.lastName}</p>
                              {s.email && <p className="truncate text-xs text-gray-400">{s.email}</p>}
                            </div>
                            {alreadyOnList && (
                              <span className="text-xs text-gray-400">On list</span>
                            )}
                          </button>
                        );
                      })}
                    {allStudents.filter((s) =>
                      `${s.firstName} ${s.lastName}`.toLowerCase().includes(studentSearch.toLowerCase())
                    ).length === 0 && (
                      <p className="py-4 text-center text-sm text-gray-400">No students found</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Waitlist Entries */}
            {waitlistEntries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <List className="mb-2 h-8 w-8 text-gray-300" />
                <p className="text-sm font-medium text-gray-500">No one on the waitlist</p>
                <p className="text-xs text-gray-400">Add students when the class is full.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {waitlistEntries.map((entry) => {
                  const statusLabel = entry.response
                    ? entry.response === "accepted" ? "Accepted" : entry.response === "declined" ? "Declined" : "Expired"
                    : entry.notifiedAt ? "Notified" : "Waiting";

                  const statusColor = entry.response === "accepted"
                    ? "bg-green-50 text-green-700 border-green-200"
                    : entry.response === "declined"
                    ? "bg-red-50 text-red-600 border-red-200"
                    : entry.response === "expired"
                    ? "bg-gray-50 text-gray-500 border-gray-200"
                    : entry.notifiedAt
                    ? "bg-amber-50 text-amber-700 border-amber-200"
                    : "bg-blue-50 text-blue-700 border-blue-200";

                  return (
                    <div
                      key={entry.id}
                      className={`flex items-center gap-3 rounded-lg border p-3 ${statusColor}`}
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/80 text-xs font-bold text-gray-600">
                        {entry.student.firstName.charAt(0)}{entry.student.lastName.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">
                          {entry.student.firstName} {entry.student.lastName}
                        </p>
                        <p className="text-xs opacity-75">
                          Added {new Date(entry.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-white/60 px-2 py-0.5 text-xs font-medium capitalize">
                          {statusLabel}
                        </span>
                        {!entry.notifiedAt && !entry.response && (
                          <button
                            onClick={() => handleRemoveFromWaitlist(entry.id)}
                            className="rounded p-1 text-gray-400 hover:text-red-500"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {entry.notifiedAt && !entry.response && (
                          <div className="flex gap-1">
                            <button
                              onClick={() => handleRespond(entry.id, "accepted")}
                              className="rounded-lg bg-green-500 px-2 py-1 text-[10px] font-medium text-white hover:bg-green-600"
                            >
                              Accept
                            </button>
                            <button
                              onClick={() => handleRespond(entry.id, "declined")}
                              className="rounded-lg bg-red-500 px-2 py-1 text-[10px] font-medium text-white hover:bg-red-600"
                            >
                              Decline
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Fixed save bar */}
      <div className="no-print fixed bottom-0 left-0 right-0 border-t border-[#e2e8f0] bg-white p-4 ml-60">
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

      <style dangerouslySetInnerHTML={{
        __html: `
          @media print {
            body * { visibility: hidden; }
            .print-roster, .print-roster * { visibility: visible; }
            .print-roster { position: absolute; left: 0; top: 0; width: 100%; padding: 0.5in; }
            .no-print { display: none !important; }
            .print-header { margin-bottom: 1.5rem; }
            .print-table { width: 100%; border-collapse: collapse; margin-bottom: 1rem; }
            .print-table th { text-align: left; padding: 8px 6px; border-bottom: 2px solid #1a1a2e; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; color: #1a1a2e; }
            .print-table td { padding: 8px 6px; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
            .print-col-num { width: 40px; }
            .print-col-belt { width: 180px; }
            .print-col-present { width: 40px; text-align: center; }
            .print-col-notes { width: auto; }
            .print-cell-present { text-align: center; font-size: 18px; }
            .print-cell-notes { border: 1px solid #e2e8f0; height: 28px; }
            .print-footer { margin-top: 1rem; padding-top: 0.5rem; border-top: 1px solid #e2e8f0; }
            @page { margin: 0; }
          }
        `
      }} />
    </div>
  );
}
