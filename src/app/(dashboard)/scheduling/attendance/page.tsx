import Link from "next/link";
import {
  getTodayClasses,
  getRecentAttendance,
} from "@/lib/actions/scheduling";
import {
  Calendar,
  Clock,
  Check,
  Monitor,
  Users,
  ArrowRight,
} from "lucide-react";

function formatTime(d: Date) {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatRelative(d: Date) {
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return formatTime(d);
}

export default async function AttendancePage() {
  const [todayClasses, recent] = await Promise.all([
    getTodayClasses(),
    getRecentAttendance(15),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Attendance</h1>
          <p className="mt-1 text-sm text-gray-500">
            {todayClasses.length} class{todayClasses.length !== 1 ? "es" : ""} today
          </p>
        </div>
        <Link
          href="/scheduling/kiosk"
          className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
        >
          <Monitor className="h-4 w-4" /> Kiosk Mode
        </Link>
      </div>

      {/* Today's Classes Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {todayClasses.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] bg-white py-16">
            <Calendar className="mb-4 h-12 w-12 text-gray-300" />
            <h3 className="text-lg font-medium text-[#1a1a2e]">No classes today</h3>
            <p className="mt-1 text-sm text-gray-500">
              Schedule classes to start taking attendance.
            </p>
            <Link
              href="/scheduling"
              className="mt-4 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white hover:bg-[#9b2c2c]"
            >
              Go to Scheduling
            </Link>
          </div>
        ) : (
          todayClasses.map((cls) => {
            const totalPresent = cls.attendance.filter(
              (a) => a.status === "present",
            ).length;
            return (
              <div
                key={cls.id}
                className="rounded-xl border border-[#e2e8f0] bg-white p-5 transition-colors hover:border-[#c53030]/30"
              >
                <div className="flex items-center gap-2">
                  <div
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: cls.program.color || "#c53030" }}
                  />
                  <h3 className="font-semibold text-[#1a1a2e] truncate">
                    {cls.program.name}
                  </h3>
                </div>
                <div className="mt-3 space-y-1.5 text-sm text-gray-500">
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {formatTime(cls.date)}
                    {cls.endTime && <> – {formatTime(new Date(cls.endTime))}</>}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-green-500" />
                    {totalPresent} / {cls._count.attendance + (cls.attendance.length - totalPresent)} checked in
                  </p>
                </div>
                <div className="mt-4 flex gap-2">
                  <Link
                    href={`/scheduling/attendance/${cls.id}`}
                    className="flex items-center gap-1.5 rounded-lg bg-[#c53030] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#9b2c2c]"
                  >
                    Take Attendance <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Recent Activity */}
      <div className="rounded-xl border border-[#e2e8f0] bg-white">
        <div className="border-b border-[#e2e8f0] px-6 py-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <Users className="h-5 w-5 text-[#c53030]" /> Recent Check-Ins
          </h2>
        </div>
        <div className="divide-y divide-[#e2e8f0]">
          {recent.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-gray-400">
              No check-ins yet today
            </p>
          ) : (
            recent.map((record) => (
              <div
                key={record.id}
                className="flex items-center gap-3 px-6 py-3 text-sm"
              >
                <Check className="h-4 w-4 shrink-0 text-green-500" />
                <span className="font-medium text-[#1a1a2e]">
                  {record.student.firstName} {record.student.lastName}
                </span>
                <span className="text-gray-400">
                  checked in for {record.class.program.name}
                </span>
                <span className="ml-auto text-xs text-gray-400">
                  {formatRelative(record.checkInAt)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
