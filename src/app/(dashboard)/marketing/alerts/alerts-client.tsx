"use client";

import { useState } from "react";
import { Plus, Megaphone, X, Send, Loader2, Trash2 } from "lucide-react";
import { createAlert, sendAlert, deleteAlert } from "@/lib/actions/messaging";
import type { AlertFormData } from "@/lib/actions/messaging";

type Alert = {
  id: string;
  title: string;
  content: string;
  type: string;
  priority: string;
  channel: string;
  targetAudience: string | null;
  sentAt: string | null;
  createdAt: string;
};

const typeOptions = [
  { value: "general", label: "General", color: "bg-gray-50 text-gray-700" },
  { value: "cancellation", label: "Cancellation", color: "bg-red-50 text-red-700" },
  { value: "special-class", label: "Special Class", color: "bg-blue-50 text-blue-700" },
  { value: "promotion", label: "Promotion", color: "bg-green-50 text-green-700" },
];

const priorityOptions = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

const channelOptions = [
  { value: "in-app", label: "In-App Only" },
  { value: "email", label: "Email" },
  { value: "sms", label: "SMS" },
  { value: "all", label: "All Channels" },
];

export default function AlertsClient({ alerts: initial }: { alerts: Alert[] }) {
  const [alerts, setAlerts] = useState(initial);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [type, setType] = useState("general");
  const [priority, setPriority] = useState("normal");
  const [channel, setChannel] = useState("in-app");
  const [targetAll, setTargetAll] = useState(true);

  const resetForm = () => {
    setTitle(""); setContent(""); setType("general");
    setPriority("normal"); setChannel("in-app"); setTargetAll(true);
    setError("");
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setError("");
    try {
      const data: AlertFormData = {
        title: title.trim(),
        content: content.trim(),
        type,
        priority,
        channel,
        targetAudience: targetAll ? JSON.stringify({ allStudents: true }) : "",
      };
      const alert = await createAlert(data);
      setAlerts((prev) => [alert as any, ...prev]);
      setShowModal(false);
      resetForm();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create");
    } finally { setSaving(false); }
  };

  const handleSend = async (id: string) => {
    const updated = await sendAlert(id);
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, sentAt: new Date().toISOString() } : a)));
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this alert?")) return;
    await deleteAlert(id);
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  const getTypeStyle = (t: string) => typeOptions.find((o) => o.value === t)?.color || "bg-gray-50 text-gray-700";
  const isSent = (a: Alert) => a.sentAt !== null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{alerts.length} alerts</p>
        <button onClick={() => { resetForm(); setShowModal(true); }}
          className="flex items-center gap-2 rounded-lg bg-[#1a1a2e] px-4 py-2 text-sm font-medium text-white hover:bg-[#333]">
          <Plus className="h-4 w-4" /> New Alert
        </button>
      </div>

      {alerts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] bg-white py-16">
          <Megaphone className="mb-4 h-12 w-12 text-gray-300" />
          <h3 className="text-lg font-medium text-[#1a1a2e]">No alerts</h3>
          <p className="mt-1 text-sm text-gray-500">Create announcements to notify students.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <div key={alert.id} className="rounded-xl border border-[#e2e8f0] bg-white p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${getTypeStyle(alert.type)}`}>
                      {alert.type.replace("-", " ")}
                    </span>
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600 capitalize">{alert.priority}</span>
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600 capitalize">{alert.channel}</span>
                    {isSent(alert) && (
                      <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">Sent</span>
                    )}
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-[#1a1a2e]">{alert.title}</h3>
                  <p className="mt-0.5 text-sm text-gray-600">{alert.content}</p>
                  <p className="mt-1 text-xs text-gray-400">
                    {new Date(alert.createdAt).toLocaleDateString()}
                    {isSent(alert) && ` · Sent ${new Date(alert.sentAt!).toLocaleDateString()}`}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {!isSent(alert) && (
                    <button onClick={() => handleSend(alert.id)}
                      className="rounded-lg bg-[#d4af37] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#b8962e]">
                      Send Now
                    </button>
                  )}
                  <button onClick={() => handleDelete(alert.id)}
                    className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Alert Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
                <Megaphone className="h-5 w-5 text-[#d4af37]" /> New Alert
              </h2>
              <button onClick={() => setShowModal(false)}><X className="h-5 w-5 text-gray-400" /></button>
            </div>
            {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Title *</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} required
                  className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Content *</label>
                <textarea value={content} onChange={(e) => setContent(e.target.value)} required rows={3}
                  className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]" />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Type</label>
                  <select value={type} onChange={(e) => setType(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]">
                    {typeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Priority</label>
                  <select value={priority} onChange={(e) => setPriority(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]">
                    {priorityOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Channel</label>
                  <select value={channel} onChange={(e) => setChannel(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]">
                    {channelOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="targetAll" checked={targetAll} onChange={(e) => setTargetAll(e.target.checked)}
                  className="h-4 w-4 rounded border-[#e2e8f0] text-[#1a1a2e] focus:ring-[#1a1a2e]" />
                <label htmlFor="targetAll" className="text-sm text-gray-700">Send to all students</label>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={saving}
                  className="flex items-center gap-2 rounded-lg bg-[#d4af37] px-4 py-2 text-sm font-medium text-white hover:bg-[#b8962e] disabled:opacity-50">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {saving ? "Creating..." : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
