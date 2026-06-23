"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  getClassesWithWaitlists,
} from "@/lib/actions/waitlist";
import {
  List,
  Loader2,
  Users,
  Calendar,
  Clock,
  ChevronRight,
  Bell,
} from "lucide-react";

type WaitlistClass = Awaited<ReturnType<typeof getClassesWithWaitlists>>[number];

function formatDate(d: Date) {
  return new Date(d).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatTime(d: Date) {
  return new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function WaitlistsPage() {
  const [classes, setClasses] = useState<WaitlistClass[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getClassesWithWaitlists().then(setClasses).finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <p className="text-sm text-gray-500">
        {classes.length} class{classes.length !== 1 ? "es" : ""} with active waitlists
      </p>

      {loading ? (
        <div className="flex items-center justify-center py-32">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      ) : classes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] py-32">
          <List className="mb-3 h-12 w-12 text-gray-300" />
          <p className="text-sm font-medium text-gray-500">No active waitlists</p>
          <p className="text-xs text-gray-400">Waitlists appear here when students are added.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {classes.map((c) => {
            const date = new Date(c.date);
            return (
              <Link
                key={c.id}
                href={`/scheduling/attendance/${c.id}`}
                className="flex items-center gap-4 rounded-xl border border-[#e2e8f0] bg-white p-5 transition-colors hover:bg-gray-50"
              >
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: (c.program.color || "#c53030") + "18" }}
                >
                  <List className="h-5 w-5" style={{ color: c.program.color || "#c53030" }} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-[#1a1a2e]">{c.program.name}</h3>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(date)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatTime(date)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                    <Users className="h-3 w-3" />
                    {c.waitlistStatus.waiting} waiting
                  </div>
                  {c.waitlistStatus.notified > 0 && (
                    <div className="flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                      <Bell className="h-3 w-3" />
                      {c.waitlistStatus.notified} notified
                    </div>
                  )}
                  <ChevronRight className="h-4 w-4 text-gray-300" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
