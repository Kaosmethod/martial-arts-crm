"use client";

import { useTransition } from "react";
import { signUp, cancelSignUp, joinWaitlist, leaveWaitlist } from "@/lib/actions/class-signup";
import { Calendar, Clock, User, Users, Loader2, List } from "lucide-react";
import { cn } from "@/lib/utils";

type ClassInfo = {
  id: string;
  programId: string;
  date: string;
  endTime: string;
  instructorId: string | null;
  maxStudents: number | null;
  notes: string | null;
  isCancelled: boolean;
  createdAt: string;
  program: { id: string; name: string; color: string | null; maxStudents: number | null };
  instructor: { id: string; name: string } | null;
  _count: { attendance: number; waitlist: number };
  attendanceCount: number;
  waitlistCount: number;
  isFull: boolean;
  isRegistered: boolean;
  isWaitlisted: boolean;
  waitlistPosition: number | null;
};

export function ClassCardClient({ cls }: { cls: ClassInfo }) {
  const [pending, startTransition] = useTransition();
  const date = new Date(cls.date);
  const endTime = new Date(cls.endTime);

  const spotsLabel = cls.maxStudents !== null
    ? `${cls.attendanceCount}/${cls.maxStudents} spots filled`
    : `${cls.attendanceCount} attending`;

  function formatTime(d: Date) {
    return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  function handleSignUp() {
    startTransition(async () => {
      try {
        await signUp(cls.id);
      } catch (e) {
        alert(e instanceof Error ? e.message : "Failed to sign up");
      }
    });
  }

  function handleCancel() {
    startTransition(async () => {
      try {
        await cancelSignUp(cls.id);
      } catch (e) {
        alert(e instanceof Error ? e.message : "Failed to cancel");
      }
    });
  }

  function handleJoinWaitlist() {
    startTransition(async () => {
      try {
        await joinWaitlist(cls.id);
      } catch (e) {
        alert(e instanceof Error ? e.message : "Failed to join waitlist");
      }
    });
  }

  function handleLeaveWaitlist() {
    startTransition(async () => {
      try {
        await leaveWaitlist(cls.id);
      } catch (e) {
        alert(e instanceof Error ? e.message : "Failed to leave waitlist");
      }
    });
  }

  return (
    <div
      className={cn(
        "rounded-xl border bg-white p-5 transition-colors",
        cls.isRegistered ? "border-[#d4af37] bg-[#d4af37]/5" : "border-[#e2e8f0]"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: cls.program.color || "#d4af37" }}
            />
            <h3 className="font-semibold text-[#1a1a2e]">{cls.program.name}</h3>
            {cls.isRegistered && (
              <span className="inline-flex items-center rounded-full bg-[#d4af37]/10 px-2 py-0.5 text-[11px] font-medium text-[#d4af37]">
                Registered
              </span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              {date.toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {formatTime(date)} &ndash; {formatTime(endTime)}
            </span>
            {cls.instructor && (
              <span className="flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                {cls.instructor.name}
              </span>
            )}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-gray-400" />
            <span
              className={cn(
                "text-sm font-medium",
                cls.isFull ? "text-red-600" : "text-gray-600"
              )}
            >
              {cls.isFull ? "Full" : spotsLabel}
            </span>
          </div>
          {cls.maxStudents !== null && (
            <div className="mt-1.5 h-1.5 w-24 overflow-hidden rounded-full bg-gray-100">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  cls.isFull ? "bg-red-500" : "bg-[#d4af37]"
                )}
                style={{
                  width: `${Math.min((cls.attendanceCount / cls.maxStudents) * 100, 100)}%`,
                }}
              />
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        {cls.isRegistered ? (
          <button
            onClick={handleCancel}
            disabled={pending}
            className="flex items-center gap-1.5 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Cancel Registration
          </button>
        ) : cls.isWaitlisted ? (
          <div className="flex items-center gap-3">
            <button
              onClick={handleLeaveWaitlist}
              disabled={pending}
              className="flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:opacity-50"
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Leave Waitlist
            </button>
            <span className="flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700">
              <List className="h-3.5 w-3.5" />
              #{cls.waitlistPosition} on waitlist
            </span>
          </div>
        ) : cls.isFull ? (
          <button
            onClick={handleJoinWaitlist}
            disabled={pending}
            className="flex items-center gap-1.5 rounded-lg border border-[#d4af37] bg-[#d4af37] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#c49a2f] disabled:opacity-50"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Join Waitlist
          </button>
        ) : (
          <button
            onClick={handleSignUp}
            disabled={pending}
            className="flex items-center gap-1.5 rounded-lg bg-[#1a1a2e] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2a2a4a] disabled:opacity-50"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Sign Up
          </button>
        )}
      </div>
    </div>
  );
}
