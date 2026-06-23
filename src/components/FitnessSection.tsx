"use client";

import { useState } from "react";
import { Activity, Plus, TrendingUp } from "lucide-react";

const METRICS_CONFIG: Record<string, { label: string; unit: string; color: string }> = {
  pushups: { label: "Push-Ups", unit: "reps", color: "text-blue-600" },
  situps: { label: "Sit-Ups", unit: "reps", color: "text-green-600" },
  "run-1mile": { label: "1-Mile Run", unit: "seconds", color: "text-orange-600" },
  flexibility: { label: "Flexibility", unit: "inches", color: "text-purple-600" },
  pullups: { label: "Pull-Ups", unit: "reps", color: "text-red-600" },
  plank: { label: "Plank", unit: "seconds", color: "text-teal-600" },
};

interface Benchmark {
  id: string;
  metric: string;
  value: number;
  unit: string;
  measuredAt: string;
  notes: string | null;
}

export default function FitnessSection({
  studentId,
  initialBenchmarks,
}: {
  studentId: string;
  initialBenchmarks: Record<string, Benchmark[]>;
}) {
  const [benchmarks, setBenchmarks] = useState(initialBenchmarks);
  const [showRecord, setShowRecord] = useState(false);
  const [newMetric, setNewMetric] = useState("pushups");
  const [newValue, setNewValue] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const handleRecord = async () => {
    if (!newValue) return;
    setSaving(true);
    try {
      const config = METRICS_CONFIG[newMetric] || { unit: "reps" };
      const res = await fetch(`/api/students/${studentId}/fitness`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          metric: newMetric,
          value: parseFloat(newValue),
          unit: config.unit,
          notes: newNotes || undefined,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        setBenchmarks((prev) => ({
          ...prev,
          [newMetric]: [created, ...(prev[newMetric] || [])],
        }));
        setNewValue("");
        setNewNotes("");
        setShowRecord(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const sortedMetrics = Object.keys(METRICS_CONFIG).filter(
    (m) => benchmarks[m]?.length
  );
  const hasData = sortedMetrics.length > 0;

  return (
    <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
          <Activity className="h-5 w-5 text-[#c53030]" /> Fitness Benchmarking
        </h2>
        <button
          onClick={() => setShowRecord(!showRecord)}
          className="flex items-center gap-1.5 rounded-lg bg-[#c53030] px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
        >
          <Plus className="h-4 w-4" />
          Record New
        </button>
      </div>

      {showRecord && (
        <div className="mt-4 rounded-lg border border-[#e2e8f0] p-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <select
              value={newMetric}
              onChange={(e) => setNewMetric(e.target.value)}
              className="rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 text-sm outline-none focus:border-[#c53030]"
            >
              {Object.entries(METRICS_CONFIG).map(([key, cfg]) => (
                <option key={key} value={key}>
                  {cfg.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.1"
              placeholder="Value"
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              className="rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030]"
            />
            <input
              type="text"
              placeholder="Notes (optional)"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              className="rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030]"
            />
            <button
              onClick={handleRecord}
              disabled={saving || !newValue}
              className="rounded-lg bg-[#c53030] px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      )}

      {!hasData ? (
        <p className="mt-4 text-sm text-gray-400">No fitness benchmarks recorded yet.</p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {Object.entries(METRICS_CONFIG).map(([key, cfg]) => {
            const records = benchmarks[key];
            if (!records?.length) return null;
            const latest = records[0];
            return (
              <div key={key} className="rounded-lg border border-[#e2e8f0] p-4">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-sm font-medium text-[#1a1a2e]">
                    <TrendingUp className={`h-4 w-4 ${cfg.color}`} />
                    {cfg.label}
                  </h3>
                  <span className="text-lg font-bold text-[#1a1a2e]">
                    {latest.value} <span className="text-xs font-normal text-gray-500">{latest.unit}</span>
                  </span>
                </div>
                <div className="mt-2 space-y-1">
                  {records.slice(0, 5).map((r) => (
                    <div key={r.id} className="flex items-center justify-between text-xs text-gray-500">
                      <span>{new Date(r.measuredAt).toLocaleDateString()}</span>
                      <span className="font-medium text-[#1a1a2e]">
                        {r.value} {r.unit}
                      </span>
                    </div>
                  ))}
                </div>
                {records.length > 5 && (
                  <p className="mt-1 text-xs text-gray-400">+{records.length - 5} more records</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
