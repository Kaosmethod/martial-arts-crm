"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { getAtRiskStudents, dismissFlag, runChurnDetection, getChurnSummary } from "@/lib/actions/churn";
import { AlertTriangle, RefreshCw, X, Users, ShieldAlert } from "lucide-react";

type Flag = Awaited<ReturnType<typeof getAtRiskStudents>>[number];
type Summary = Awaited<ReturnType<typeof getChurnSummary>>;

const reasonLabels: Record<string, string> = {
  "low-attendance": "Low Attendance",
  "missed-belt": "Missed Belt Promotion",
  "unpaid-invoice": "Unpaid Invoice",
  "payment-failure": "Payment Failure",
};

const reasonColors: Record<string, string> = {
  "low-attendance": "bg-yellow-50 text-yellow-700",
  "missed-belt": "bg-orange-50 text-orange-700",
  "unpaid-invoice": "bg-red-50 text-red-700",
  "payment-failure": "bg-red-50 text-red-700",
};

function scoreColor(score: number): string {
  if (score >= 80) return "text-red-600";
  if (score >= 50) return "text-orange-500";
  return "text-yellow-500";
}

function scoreBg(score: number): string {
  if (score >= 80) return "bg-red-50";
  if (score >= 50) return "bg-orange-50";
  return "bg-yellow-50";
}

export default function AtRiskPage() {
  const [flags, setFlags] = useState<Flag[]>([]);
  const [summary, setSummary] = useState<Summary>({ total: 0, byReason: [] });
  const [loading, setLoading] = useState(true);
  const [detecting, setDetecting] = useState(false);
  const [detectResult, setDetectResult] = useState("");

  async function loadData() {
    const [f, s] = await Promise.all([getAtRiskStudents(), getChurnSummary()]);
    setFlags(f);
    setSummary(s);
    setLoading(false);
  }

  useEffect(() => { loadData(); }, []);

  async function handleDismiss(flagId: string) {
    await dismissFlag(flagId);
    await loadData();
  }

  async function handleRunDetection() {
    setDetecting(true);
    setDetectResult("");
    try {
      const result = await runChurnDetection();
      await loadData();
      setDetectResult(`Detection complete. ${result.flagsCreated} new flag(s) created.`);
    } catch {
      setDetectResult("Detection failed.");
    } finally {
      setDetecting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-sm text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">
            {summary.total} student{summary.total !== 1 ? "s" : ""} currently flagged
          </p>
        </div>
        <button
          onClick={handleRunDetection}
          disabled={detecting}
          className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${detecting ? "animate-spin" : ""}`} />
          {detecting ? "Running..." : "Run Detection"}
        </button>
      </div>

      {detectResult && (
        <div className="rounded-lg bg-blue-50 p-4 text-sm text-blue-700">
          {detectResult}
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500">Total At-Risk</p>
            <div className="rounded-lg bg-red-50 p-2">
              <ShieldAlert className="h-4 w-4 text-red-500" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#1a1a2e]">{summary.total}</p>
        </div>
        {summary.byReason.map((r) => (
          <div key={r.reason} className="rounded-xl border border-[#e2e8f0] bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">{reasonLabels[r.reason] || r.reason}</p>
              <div className={`rounded-lg p-2 ${scoreBg(r.avgScore)}`}>
                <AlertTriangle className={`h-4 w-4 ${scoreColor(r.avgScore)}`} />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#1a1a2e]">{r.count}</p>
            <p className={`mt-1 text-xs ${scoreColor(r.avgScore)}`}>Avg score: {r.avgScore}</p>
          </div>
        ))}
      </div>

      {/* Flags List */}
      {flags.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] bg-white py-16">
          <Users className="mb-4 h-12 w-12 text-gray-300" />
          <h3 className="text-lg font-medium text-[#1a1a2e]">No at-risk students</h3>
          <p className="mt-1 text-sm text-gray-500">Run detection to scan for students showing signs of churn.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {flags.map((flag) => (
            <div key={flag.id} className="flex items-center justify-between rounded-xl border border-[#e2e8f0] bg-white p-4">
              <div className="flex items-center gap-4">
                <div className={`flex h-10 w-10 items-center justify-center rounded-full ${scoreBg(flag.score)}`}>
                  <span className={`text-sm font-bold ${scoreColor(flag.score)}`}>{Math.round(flag.score)}</span>
                </div>
                <div>
                  <Link
                    href={`/students/${flag.student.id}`}
                    className="text-sm font-medium text-[#1a1a2e] hover:text-[#c53030]"
                  >
                    {flag.student.firstName} {flag.student.lastName}
                  </Link>
                  <div className="mt-1 flex items-center gap-2">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${reasonColors[flag.reason] || "bg-gray-50 text-gray-600"}`}>
                      {reasonLabels[flag.reason] || flag.reason}
                    </span>
                    {flag.note && (
                      <span className="text-xs text-gray-400">{flag.note}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-semibold ${scoreColor(flag.score)}`}>
                  Score: {Math.round(flag.score)}
                </span>
                <button
                  onClick={() => handleDismiss(flag.id)}
                  className="rounded-lg border border-[#e2e8f0] px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
