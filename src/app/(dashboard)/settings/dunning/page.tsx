"use client";

import { useState, useEffect } from "react";
import { getDunningRules, upsertDunningRule } from "@/lib/actions/dunning";
import { useRouter } from "next/navigation";
import { Bell, Mail, MessageSquare, Save } from "lucide-react";

export default function DunningSettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [isActive, setIsActive] = useState(true);
  const [waitDays, setWaitDays] = useState("3");
  const [maxAttempts, setMaxAttempts] = useState("4");
  const [retryIntervalDays, setRetryIntervalDays] = useState("3");
  const [sendSmsReminder, setSendSmsReminder] = useState(true);
  const [sendEmailReminder, setSendEmailReminder] = useState(true);

  useEffect(() => {
    getDunningRules().then((rule) => {
      if (rule) {
        setIsActive(rule.isActive);
        setWaitDays(String(rule.waitDays));
        setMaxAttempts(String(rule.maxAttempts));
        setRetryIntervalDays(String(rule.retryIntervalDays));
        setSendSmsReminder(rule.sendSmsReminder);
        setSendEmailReminder(rule.sendEmailReminder);
      }
      setLoading(false);
    });
  }, []);

  async function handleSave() {
    setSaving(true);
    setMessage("");
    try {
      await upsertDunningRule({
        isActive,
        waitDays: Number(waitDays),
        maxAttempts: Number(maxAttempts),
        retryIntervalDays: Number(retryIntervalDays),
        sendSmsReminder,
        sendEmailReminder,
      });
      setMessage("Saved successfully");
      router.refresh();
    } catch {
      setMessage("Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
        <p className="text-sm text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
      <div className="mb-6 flex items-center gap-3">
        <Bell className="h-5 w-5 text-[#c53030]" />
        <h2 className="text-lg font-semibold text-[#1a1a2e]">Automated Dunning</h2>
      </div>

      <div className="space-y-6">
        {/* Active Toggle */}
        <div className="flex items-center justify-between rounded-lg border border-[#e2e8f0] p-4">
          <div>
            <p className="text-sm font-medium text-[#1a1a2e]">Enable Dunning</p>
            <p className="text-xs text-gray-500">Automatically retry failed payments and send reminders</p>
          </div>
          <label className="relative inline-flex cursor-pointer items-center">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="peer sr-only"
            />
            <div className="h-6 w-11 rounded-full bg-gray-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-[#c53030] peer-checked:after:translate-x-full" />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Wait Days</label>
            <input
              type="number"
              min="0"
              value={waitDays}
              onChange={(e) => setWaitDays(e.target.value)}
              className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030]"
            />
            <p className="mt-1 text-xs text-gray-400">Days after due date before first attempt</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Max Attempts</label>
            <input
              type="number"
              min="1"
              value={maxAttempts}
              onChange={(e) => setMaxAttempts(e.target.value)}
              className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030]"
            />
            <p className="mt-1 text-xs text-gray-400">Total retry attempts before marking overdue</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Retry Interval</label>
            <input
              type="number"
              min="1"
              value={retryIntervalDays}
              onChange={(e) => setRetryIntervalDays(e.target.value)}
              className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030]"
            />
            <p className="mt-1 text-xs text-gray-400">Days between retry attempts</p>
          </div>
        </div>

        {/* Reminder Channels */}
        <div>
          <p className="mb-3 text-sm font-medium text-[#1a1a2e]">Reminder Channels</p>
          <div className="space-y-3">
            <label className="flex items-center gap-3 rounded-lg border border-[#e2e8f0] p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={sendEmailReminder}
                onChange={(e) => setSendEmailReminder(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-[#c53030] focus:ring-[#c53030]"
              />
              <Mail className="h-4 w-4 text-gray-400" />
              <div>
                <p className="text-sm font-medium text-[#1a1a2e]">Email Reminders</p>
                <p className="text-xs text-gray-500">Send reminder emails for overdue invoices</p>
              </div>
            </label>
            <label className="flex items-center gap-3 rounded-lg border border-[#e2e8f0] p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={sendSmsReminder}
                onChange={(e) => setSendSmsReminder(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-[#c53030] focus:ring-[#c53030]"
              />
              <MessageSquare className="h-4 w-4 text-gray-400" />
              <div>
                <p className="text-sm font-medium text-[#1a1a2e]">SMS Reminders</p>
                <p className="text-xs text-gray-500">Send SMS reminders for overdue invoices</p>
              </div>
            </label>
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Settings"}
        </button>
        {message && (
          <span className={`text-sm ${message === "Saved successfully" ? "text-green-600" : "text-red-600"}`}>
            {message}
          </span>
        )}
      </div>
    </div>
  );
}
