import Link from "next/link";
import { getPrograms, getUpcomingClasses } from "@/lib/actions/scheduling";
import { Plus, Calendar, Clock, Users, BarChart3 } from "lucide-react";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function SchedulingPage() {
  const [programs, classes] = await Promise.all([
    getPrograms(),
    getUpcomingClasses(),
  ]);

  const classesByDay = Array.from({ length: 7 }, (_, i) => ({
    day: DAYS[i],
    dayIndex: i,
    classes: classes.filter((c) => c.date.getDay() === i),
  }));

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Scheduling</h1>
          <p className="mt-1 text-sm text-gray-500">
            {programs.length} program{programs.length !== 1 ? "s" : ""} ·{" "}
            {classes.length} class{classes.length !== 1 ? "es" : ""} this week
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
            href="/scheduling/attendance"
            className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
          >
            <BarChart3 className="h-4 w-4" /> Attendance
          </Link>
        </div>
      </div>

      {/* Programs Overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {programs.map((program) => (
          <div
            key={program.id}
            className="rounded-xl border border-[#e2e8f0] bg-white p-5 transition-colors hover:border-[#c53030]/30"
          >
            <div className="flex items-center gap-3">
              <div
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: program.color || "#c53030" }}
              />
              <h3 className="font-semibold text-[#1a1a2e]">{program.name}</h3>
            </div>
            {program.description && (
              <p className="mt-1 text-sm text-gray-500">{program.description}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {program.skillLevel && (
                <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
                  {program.skillLevel}
                </span>
              )}
              {program.maxStudents && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
                  <Users className="h-3 w-3" /> Limit {program.maxStudents}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
                <Clock className="h-3 w-3" /> {program.classTemplates.length} weekly
              </span>
            </div>
            {program.classTemplates.length > 0 && (
              <div className="mt-3 space-y-1 border-t border-[#e2e8f0] pt-3">
                {program.classTemplates.map((t) => (
                  <div key={t.id} className="flex items-center justify-between text-xs text-gray-500">
                    <span>{DAYS[t.dayOfWeek]}</span>
                    <span>{t.startTime} - {t.endTime}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Weekly Calendar Grid */}
      <div className="rounded-xl border border-[#e2e8f0] bg-white">
        <div className="border-b border-[#e2e8f0] px-6 py-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <Calendar className="h-5 w-5 text-[#c53030]" /> This Week
          </h2>
        </div>
        <div className="grid grid-cols-7 divide-x divide-[#e2e8f0]">
          {classesByDay.map(({ day, dayIndex, classes: dayClasses }) => (
            <div key={dayIndex} className="min-h-[200px]">
              <div className="border-b border-[#e2e8f0] bg-gray-50 px-3 py-2 text-center text-xs font-medium uppercase tracking-wider text-gray-500">
                {day}
              </div>
              <div className="space-y-1 p-2">
                {dayClasses.length === 0 ? (
                  <p className="px-2 py-4 text-center text-xs text-gray-300">No classes</p>
                ) : (
                  dayClasses.map((cls) => (
                    <div
                      key={cls.id}
                      className="rounded-md px-2 py-1.5 text-xs"
                      style={{
                        backgroundColor: (cls.program.color || "#c53030") + "15",
                        borderLeft: `3px solid ${cls.program.color || "#c53030"}`,
                      }}
                    >
                      <p className="font-medium text-[#1a1a2e]">{cls.program.name}</p>
                      <p className="text-gray-500">
                        {cls.date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                      <p className="text-gray-400">
                        {cls._count.attendance} attending
                        {cls.instructor?.name && ` · ${cls.instructor.name}`}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
