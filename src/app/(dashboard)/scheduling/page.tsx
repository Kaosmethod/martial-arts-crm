"use client";

import { useState, useEffect, useMemo, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Plus,
  Calendar as CalendarIcon,
  Clock,
  Users,
  UserCheck,
  X,
  Loader2,
  BarChart3,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getCalendarClasses,
  cancelClass,
  getStudentsForCheckin,
  updateClassMaxStudents,
} from "@/lib/actions/calendar";
import {
  getPrograms,
  generateClassesFromTemplates,
  generateClassesForDateRange,
  recordAttendance,
} from "@/lib/actions/scheduling";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

type CalendarClass = Awaited<ReturnType<typeof getCalendarClasses>>[number];
type Program = Awaited<ReturnType<typeof getPrograms>>[number];
type Student = Awaited<ReturnType<typeof getStudentsForCheckin>>[number];

function getMonthGrid(year: number, month: number): (Date | null)[][] {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const startPad = first.getDay();
  const daysInMonth = last.getDate();
  const weeks: (Date | null)[][] = [];
  let week: (Date | null)[] = [];
  for (let i = 0; i < startPad; i++) week.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    week.push(new Date(year, month, d));
    if (week.length === 7) { weeks.push(week); week = []; }
  }
  while (week.length < 7) week.push(null);
  if (week.some(Boolean)) weeks.push(week);
  return weeks;
}

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

function formatTime(d: Date) {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function CalendarApp() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const today = useMemo(() => new Date(), []);

  const monthParam = searchParams.get("month");
  const dayParam = searchParams.get("day");

  const [year, setYear] = useState(() => {
    if (monthParam) {
      const [y] = monthParam.split("-").map(Number);
      return y;
    }
    return today.getFullYear();
  });
  const [month, setMonth] = useState(() => {
    if (monthParam) {
      const [, m] = monthParam.split("-").map(Number);
      return m - 1;
    }
    return today.getMonth();
  });
  const [selectedDay, setSelectedDay] = useState(() => {
    if (dayParam) {
      const [y, m, d] = dayParam.split("-").map(Number);
      return new Date(y, m - 1, d);
    }
    return new Date(today.getFullYear(), today.getMonth(), today.getDate());
  });

  const [classes, setClasses] = useState<CalendarClass[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [attendingClass, setAttendingClass] = useState<string | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendanceMap, setAttendanceMap] = useState<Map<string, Set<string>>>(new Map());
  const [editingCapacity, setEditingCapacity] = useState<string | null>(null);
  const [capacityInput, setCapacityInput] = useState<string>("");

  const [showGeneratePanel, setShowGeneratePanel] = useState(false);
  const [genStartDate, setGenStartDate] = useState("");
  const [genEndDate, setGenEndDate] = useState("");
  const [genDays, setGenDays] = useState<number[]>([]);
  const [genLoading, setGenLoading] = useState(false);
  const [genResult, setGenResult] = useState<{ totalGenerated: number; totalSkipped: number; errors: string[] } | null>(null);

  const fetchData = useCallback(async (y: number, m: number) => {
    setLoading(true);
    const start = new Date(y, m, 1);
    const end = new Date(y, m + 1, 0, 23, 59, 59);
    const [cls, progs] = await Promise.all([
      getCalendarClasses(start, end),
      getPrograms(),
    ]);
    setClasses(cls);
    setPrograms(progs);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData(year, month);
  }, [year, month, fetchData]);

  useEffect(() => {
    router.replace(`/scheduling?month=${year}-${String(month + 1).padStart(2, "0")}&day=${dateKey(selectedDay)}`, { scroll: false });
  }, [year, month, selectedDay, router]);

  const weeks = useMemo(() => getMonthGrid(year, month), [year, month]);

  const classesByDate = useMemo(() => {
    const map = new Map<string, CalendarClass[]>();
    for (const c of classes) {
      const d = c.date instanceof Date ? c.date : new Date(c.date);
      const k = dateKey(d);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(c);
    }
    return map;
  }, [classes]);

  const selectedDayKey = dateKey(selectedDay);
  const selectedClasses = useMemo(
    () => (classesByDate.get(selectedDayKey) || []).sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    ),
    [classesByDate, selectedDayKey]
  );

  const computedSummary = useMemo(() => {
    if (!genStartDate || !genEndDate || genDays.length === 0) return null;
    const templates = programs.flatMap(p => p.classTemplates.filter(t => genDays.includes(t.dayOfWeek)));
    let matchingDays = 0;
    const cur = new Date(genStartDate);
    const end = new Date(genEndDate);
    while (cur <= end) {
      if (genDays.includes(cur.getDay())) matchingDays++;
      cur.setDate(cur.getDate() + 1);
    }
    return { templates: templates.length, classes: templates.length * matchingDays };
  }, [programs, genDays, genStartDate, genEndDate]);

  function goToday() {
    const now = new Date();
    setYear(now.getFullYear());
    setMonth(now.getMonth());
    setSelectedDay(now);
  }

  function openGeneratePanel() {
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    setGenStartDate(dateKey(first));
    setGenEndDate(dateKey(last));
    setGenResult(null);
    const days = new Set<number>();
    for (const p of programs) {
      for (const t of p.classTemplates) {
        days.add(t.dayOfWeek);
      }
    }
    setGenDays(Array.from(days).sort());
    setShowGeneratePanel(true);
  }

  async function handleDateRangeGenerate() {
    if (!genStartDate || !genEndDate || genDays.length === 0) return;
    setGenLoading(true);
    setGenResult(null);
    try {
      const result = await generateClassesForDateRange(new Date(genStartDate), new Date(genEndDate), genDays);
      setGenResult(result);
      await fetchData(year, month);
    } finally {
      setGenLoading(false);
    }
  }

  function prevMonth() {
    setMonth((m) => {
      if (m === 0) { setYear((y) => y - 1); return 11; }
      return m - 1;
    });
  }

  function nextMonth() {
    setMonth((m) => {
      if (m === 11) { setYear((y) => y + 1); return 0; }
      return m + 1;
    });
  }

  async function handleGenerate() {
    setGenerating(true);
    try {
      await generateClassesFromTemplates(selectedDay);
      await fetchData(year, month);
    } finally {
      setGenerating(false);
    }
  }

  async function handleCancel(classId: string) {
    await cancelClass(classId);
    setClasses((prev) => prev.filter((c) => c.id !== classId));
  }

  async function openAttendance(classId: string) {
    if (attendingClass === classId) {
      setAttendingClass(null);
      return;
    }
    setAttendingClass(classId);
    const [studs] = await Promise.all([getStudentsForCheckin()]);
    setStudents(studs);
    const cls = classes.find((c) => c.id === classId);
    if (cls) {
      setAttendanceMap((prev) => {
        const next = new Map(prev);
        if (!next.has(classId)) next.set(classId, new Set());
        return next;
      });
    }
  }

  function startEditCapacity(classId: string, current: number | null) {
    setEditingCapacity(classId);
    setCapacityInput(current !== null ? String(current) : "");
  }

  async function saveCapacity(classId: string) {
    const val = capacityInput === "" ? null : Number(capacityInput);
    if (val !== null && (isNaN(val) || val < 0)) return;
    await updateClassMaxStudents(classId, val);
    setClasses((prev) =>
      prev.map((c) =>
        c.id === classId ? { ...c, maxStudents: val } : c
      )
    );
    setEditingCapacity(null);
  }

  async function handleCheckIn(classId: string, studentId: string) {
    try {
      await recordAttendance(classId, studentId);
      setAttendanceMap((prev) => {
        const next = new Map(prev);
        const set = new Set(next.get(classId) || []);
        set.add(studentId);
        next.set(classId, set);
        return next;
      });
      setClasses((prev) =>
        prev.map((c) =>
          c.id === classId
            ? { ...c, _count: { attendance: c._count.attendance + 1 } }
            : c
        )
      );
    } catch {
      // likely duplicate — update anyway
      setAttendanceMap((prev) => {
        const next = new Map(prev);
        const set = new Set(next.get(classId) || []);
        set.add(studentId);
        next.set(classId, set);
        return next;
      });
    }
  }

  const checkedIn = attendanceMap.get(attendingClass || "") || new Set();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Scheduling</h1>
          <p className="mt-1 text-sm text-gray-500">
            {programs.length} program{programs.length !== 1 ? "s" : ""} &middot;{" "}
            {classes.length} class{classes.length !== 1 ? "es" : ""} this month
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/scheduling/programs/new"
            className="flex items-center gap-2 rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            <Plus className="h-4 w-4" /> New Program
          </Link>
          <Link
            href="/scheduling/kiosk"
            className="flex items-center gap-2 rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            <UserCheck className="h-4 w-4" /> Kiosk
          </Link>
          <Link
            href="/scheduling/attendance"
            className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
          >
            <BarChart3 className="h-4 w-4" /> Attendance
          </Link>
        </div>
      </div>

      <div className="flex gap-6">
        {/* ── Month View ── */}
        <div className="min-w-0 flex-1 rounded-xl border border-[#e2e8f0] bg-white">
          {/* Month Nav */}
          <div className="flex items-center justify-between border-b border-[#e2e8f0] px-5 py-3">
            <div className="flex items-center gap-2">
              <button
                onClick={prevMonth}
                className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-[#1a1a2e]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <h2 className="min-w-[180px] text-center text-lg font-semibold text-[#1a1a2e]">
                {MONTHS[month]} {year}
              </h2>
              <button
                onClick={nextMonth}
                className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-[#1a1a2e]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
            <button
              onClick={goToday}
              className="rounded-lg border border-[#e2e8f0] px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              Today
            </button>
            <button
              onClick={openGeneratePanel}
              className="flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              <CalendarIcon className="h-4 w-4" /> Generate
              <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", showGeneratePanel && "rotate-180")} />
            </button>
          </div>

          {showGeneratePanel && (
            <div className="border-b border-[#e2e8f0] bg-gray-50/50 p-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Start Date</label>
                  <input
                    type="date"
                    value={genStartDate}
                    onChange={(e) => setGenStartDate(e.target.value)}
                    className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-gray-700 focus:border-[#c53030] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">End Date</label>
                  <input
                    type="date"
                    value={genEndDate}
                    onChange={(e) => setGenEndDate(e.target.value)}
                    className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-gray-700 focus:border-[#c53030] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-3">
                <label className="mb-1.5 block text-xs font-medium text-gray-600">Days of Week</label>
                <div className="flex flex-wrap gap-2">
                  {DAYS.map((day, i) => (
                    <label
                      key={day}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 has-[:checked]:border-[#c53030] has-[:checked]:bg-[#c53030]/5 has-[:checked]:text-[#c53030]"
                    >
                      <input
                        type="checkbox"
                        checked={genDays.includes(i)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setGenDays((prev) => [...prev, i]);
                          } else {
                            setGenDays((prev) => prev.filter((d) => d !== i));
                          }
                        }}
                        className="sr-only"
                      />
                      {day}
                    </label>
                  ))}
                </div>
              </div>

              {computedSummary && (
                <div className="mt-3 rounded-lg border border-[#e2e8f0] bg-white p-3">
                  <p className="text-xs text-gray-500">
                    <span className="font-medium text-[#1a1a2e]">{computedSummary.templates}</span> template{computedSummary.templates !== 1 ? "s" : ""} found
                    &middot; estimated{" "}
                    <span className="font-medium text-[#1a1a2e]">{computedSummary.classes}</span> class{computedSummary.classes !== 1 ? "es" : ""} to generate
                  </p>
                </div>
              )}

              <div className="mt-3 flex items-center gap-3">
                <button
                  onClick={handleDateRangeGenerate}
                  disabled={genLoading || !genStartDate || !genEndDate || genDays.length === 0}
                  className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {genLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CalendarIcon className="h-4 w-4" />
                  )}
                  Generate Classes
                </button>
                <button
                  onClick={() => setShowGeneratePanel(false)}
                  className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>

              {genResult && (
                <div className="mt-3 rounded-lg border border-[#e2e8f0] bg-white p-3">
                  {genResult.errors.length > 0 ? (
                    <div className="flex items-start gap-2">
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                      <div>
                        <p className="text-sm font-medium text-red-600">Errors occurred</p>
                        <ul className="mt-1 list-inside list-disc text-xs text-red-500">
                          {genResult.errors.map((err, i) => (
                            <li key={i}>{err}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      <p className="text-sm text-gray-700">
                        Generated{" "}
                        <span className="font-semibold text-[#1a1a2e]">{genResult.totalGenerated}</span> class{genResult.totalGenerated !== 1 ? "es" : ""}
                        {genResult.totalSkipped > 0 && (
                          <>
                            {" "}&middot;{" "}
                            <span className="font-semibold text-[#1a1a2e]">{genResult.totalSkipped}</span> skipped (already exist)
                          </>
                        )}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Day Headers */}
          <div className="grid grid-cols-7 border-b border-[#e2e8f0]">
            {DAYS.map((d) => (
              <div
                key={d}
                className="border-r border-[#e2e8f0] bg-gray-50 px-2 py-2 text-center text-xs font-semibold uppercase tracking-wider text-gray-500 last:border-r-0"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Grid */}
          {loading ? (
            <div className="flex items-center justify-center py-32">
              <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            </div>
          ) : (
            <div>
              {weeks.map((week, wi) => (
                <div key={wi} className="grid grid-cols-7 border-b border-[#e2e8f0] last:border-b-0">
                  {week.map((day, di) => {
                    const isToday = day && isSameDay(day, today);
                    const isSelected = day && isSameDay(day, selectedDay);
                    const key = day ? dateKey(day) : `empty-${wi}-${di}`;
                    const dayClasses = day ? classesByDate.get(dateKey(day)) || [] : [];

                    return (
                      <button
                        key={key}
                        disabled={!day}
                        onClick={() => day && setSelectedDay(day)}
                        className={cn(
                          "relative min-h-[100px] border-r border-[#e2e8f0] p-1.5 text-left transition-colors last:border-r-0 hover:bg-gray-50",
                          !day && "cursor-default bg-gray-50/50",
                          isSelected && "bg-[#c53030]/5"
                        )}
                      >
                        {day && (
                          <>
                            <span
                              className={cn(
                                "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium",
                                isToday && "bg-[#c53030] text-white",
                                isSelected && !isToday && "bg-[#c53030]/10 text-[#c53030]",
                                !isToday && !isSelected && "text-gray-700"
                              )}
                            >
                              {day.getDate()}
                            </span>
                            <div className="mt-1 space-y-0.5">
                              {dayClasses.slice(0, 3).map((c) => {
                                const d = c.date instanceof Date ? c.date : new Date(c.date);
                                return (
                                  <div
                                    key={c.id}
                                    className="truncate rounded px-1 py-0.5 text-[11px] font-medium leading-tight"
                                    style={{
                                      backgroundColor: (c.program.color || "#c53030") + "18",
                                      color: c.program.color || "#c53030",
                                    }}
                                  >
                                    {formatTime(d)} {c.program.name}
                                  </div>
                                );
                              })}
                              {dayClasses.length > 3 && (
                                <div className="px-1 text-[10px] text-gray-400">
                                  +{dayClasses.length - 3} more
                                </div>
                              )}
                            </div>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Day Detail Panel ── */}
        <div className="w-80 shrink-0 rounded-xl border border-[#e2e8f0] bg-white">
          <div className="border-b border-[#e2e8f0] px-5 py-4">
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
              {DAYS[selectedDay.getDay()]}
            </p>
            <h3 className="text-lg font-semibold text-[#1a1a2e]">
              {selectedDay.toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </h3>
          </div>

          <div className="space-y-3 p-4">
            {selectedClasses.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <CalendarIcon className="mb-2 h-8 w-8 text-gray-300" />
                <p className="text-sm font-medium text-gray-500">No classes</p>
                <p className="text-xs text-gray-400">No classes scheduled for this day.</p>
              </div>
            ) : (
              selectedClasses.map((c) => {
                const d = c.date instanceof Date ? c.date : new Date(c.date);
                const end = c.endTime instanceof Date ? c.endTime : new Date(c.endTime);
                const isOpen = attendingClass === c.id;
                const capacity = c.maxStudents || c.program.maxStudents || null;

                return (
                  <div
                    key={c.id}
                    className="rounded-lg border border-[#e2e8f0] overflow-hidden"
                  >
                    <div className="p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: c.program.color || "#c53030" }}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#1a1a2e]">
                              {c.program.name}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleCancel(c.id)}
                          className="shrink-0 rounded p-0.5 text-gray-300 transition-colors hover:text-red-500"
                          title="Cancel class"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatTime(d)} &ndash; {formatTime(end)}
                        </span>
                        {c.instructor?.name && (
                          <span className="flex items-center gap-1">
                            <UserCheck className="h-3 w-3" />
                            {c.instructor.name}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {c._count.attendance}
                          {editingCapacity === c.id ? (
                            <span className="inline-flex items-center gap-1 ml-1">
                              <span className="text-gray-400">/</span>
                              <input
                                type="number"
                                min="0"
                                value={capacityInput}
                                onChange={(e) => setCapacityInput(e.target.value)}
                                className="w-14 rounded border border-[#e2e8f0] px-1 py-0.5 text-xs text-gray-700 focus:border-[#c53030] focus:outline-none"
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") saveCapacity(c.id);
                                  if (e.key === "Escape") setEditingCapacity(null);
                                }}
                                autoFocus
                              />
                              <button
                                onClick={() => saveCapacity(c.id)}
                                className="rounded bg-[#c53030] px-1.5 py-0.5 text-[10px] font-medium text-white hover:bg-[#9b2c2c]"
                              >
                                Save
                              </button>
                            </span>
                          ) : (
                            <>
                              {capacity !== null ? ` / ${capacity}` : ""}
                              <button
                                onClick={() => startEditCapacity(c.id, capacity)}
                                className="ml-1 rounded p-0.5 text-gray-300 transition-colors hover:text-[#c53030]"
                                title="Edit capacity"
                              >
                                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                </svg>
                              </button>
                            </>
                          )}
                        </span>
                      </div>

                      <button
                        onClick={() => openAttendance(c.id)}
                        className={cn(
                          "mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                          isOpen
                            ? "border-[#c53030] bg-[#c53030]/5 text-[#c53030]"
                            : "border-[#e2e8f0] text-gray-600 hover:border-[#c53030]/30 hover:text-[#c53030]"
                        )}
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        {isOpen ? "Close Check-in" : "Take Attendance"}
                      </button>
                    </div>

                    {isOpen && (
                      <div className="border-t border-[#e2e8f0] bg-gray-50">
                        <div className="max-h-48 space-y-0.5 overflow-y-auto p-2">
                          {students.length === 0 ? (
                            <p className="px-2 py-4 text-center text-xs text-gray-400">
                              No active students
                            </p>
                          ) : (
                            students.map((s) => {
                              const isCheckedIn = checkedIn.has(s.id);
                              return (
                                <button
                                  key={s.id}
                                  onClick={() => handleCheckIn(c.id, s.id)}
                                  className={cn(
                                    "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors",
                                    isCheckedIn
                                      ? "bg-green-50 text-green-700"
                                      : "text-gray-600 hover:bg-white hover:text-[#1a1a2e]"
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "h-2 w-2 rounded-full",
                                      isCheckedIn ? "bg-green-500" : "border border-gray-300"
                                    )}
                                  />
                                  {s.firstName} {s.lastName}
                                  {isCheckedIn && (
                                    <span className="ml-auto text-[10px] font-medium text-green-600">
                                      IN
                                    </span>
                                  )}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {/* Generate from Templates */}
            <button
              onClick={handleGenerate}
              disabled={generating}
              className={cn(
                "flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#e2e8f0] px-4 py-3 text-sm font-medium text-gray-500 transition-colors hover:border-[#c53030]/30 hover:text-[#c53030]",
                generating && "cursor-not-allowed opacity-50"
              )}
            >
              {generating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Generate from Templates
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SchedulingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-32">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      }
    >
      <CalendarApp />
    </Suspense>
  );
}
