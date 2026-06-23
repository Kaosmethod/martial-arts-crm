"use client";

import { Search, Shield, Eye, UserPlus, Settings as SettingsIcon, CreditCard, Calendar, FileText, AlertTriangle } from "lucide-react";
import { useState } from "react";

type Log = {
  id: string; action: string; details: string | null; ipAddress: string | null; createdAt: string | Date;
  employee: { name: string; email: string };
};

const ACTION_ICONS: Record<string, typeof Shield> = {
  sudo_access: Shield,
  view_student: Eye,
  edit_student: UserPlus,
  update_settings: SettingsIcon,
  view_billing: CreditCard,
  update_schedule: Calendar,
  view_documents: FileText,
};

const ACTION_LABELS: Record<string, string> = {
  sudo_access: "Sudo Access",
  view_student: "Viewed Student",
  edit_student: "Edited Student",
  update_settings: "Updated Settings",
  view_billing: "Viewed Billing",
  update_schedule: "Updated Schedule",
  view_documents: "Viewed Documents",
};

export default function LogsViewer({ logs }: { logs: Log[] }) {
  const [search, setSearch] = useState("");

  const filtered = search
    ? logs.filter((l) =>
        l.action.toLowerCase().includes(search.toLowerCase()) ||
        l.employee.name.toLowerCase().includes(search.toLowerCase())
      )
    : logs;

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search logs..."
          className="w-full rounded-lg border border-[#e2e8f0] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]" />
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] bg-white py-16">
          <AlertTriangle className="mb-4 h-12 w-12 text-gray-300" />
          <p className="text-sm text-gray-500">No activity logs found.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((log) => {
            const Icon = ACTION_ICONS[log.action] || Shield;
            let details: Record<string, unknown> | null = null;
            try { details = log.details ? JSON.parse(log.details) : null; } catch {}

            return (
              <div key={log.id} className="flex items-start gap-4 rounded-lg border border-[#e2e8f0] bg-white p-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1a1a2e]/5">
                  <Icon className="h-4 w-4 text-[#d4af37]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-[#1a1a2e]">{ACTION_LABELS[log.action] || log.action}</span>
                    <span className="text-xs text-gray-400">by {log.employee.name}</span>
                  </div>
                  {details && (
                    <p className="mt-0.5 text-xs text-gray-500 truncate">{JSON.stringify(details).slice(0, 120)}</p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="text-xs text-gray-400">{new Date(log.createdAt).toLocaleDateString()}</span>
                  <span className="text-xs text-gray-400">{new Date(log.createdAt).toLocaleTimeString()}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
