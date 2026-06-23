"use client";

import { useState } from "react";
import { MessageSquare, Send, AlertTriangle, Megaphone, X, Loader2 } from "lucide-react";

type Conversation = {
  id: string;
  subject: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  messages: {
    id: string;
    senderType: string;
    senderName: string | null;
    content: string;
    readAt: string | null;
    createdAt: string;
  }[];
};

type Alert = {
  id: string;
  title: string;
  content: string;
  type: string;
  priority: string;
  sentAt: string | null;
  createdAt: string;
};

export default function StudentMessagesClient({
  conversations: initialConvs,
  alerts: initialAlerts,
  studentId,
  schoolId,
}: {
  conversations: Conversation[];
  alerts: Alert[];
  studentId: string;
  schoolId: string;
}) {
  const [conversations, setConversations] = useState(initialConvs);
  const [alerts] = useState(initialAlerts);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [newSubject, setNewSubject] = useState("");
  const [newContent, setNewContent] = useState("");
  const [showNewConv, setShowNewConv] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSendMessage = async () => {
    if (!activeConv || !newMessage.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/student/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConv.id,
          content: newMessage.trim(),
        }),
      });
      const data = await res.json();
      if (data.message) {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConv.id
              ? { ...c, messages: [...c.messages, data.message] }
              : c
          )
        );
        setActiveConv((prev) =>
          prev ? { ...prev, messages: [...prev.messages, data.message] } : prev
        );
        setNewMessage("");
      }
    } catch {}
    setSending(false);
  };

  const handleCreateConversation = async () => {
    if (!newSubject.trim() || !newContent.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/student/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          subject: newSubject.trim(),
          content: newContent.trim(),
        }),
      });
      const data = await res.json();
      if (data.conversation) {
        setConversations((prev) => [data.conversation, ...prev]);
        setShowNewConv(false);
        setNewSubject("");
        setNewContent("");
        setActiveConv(data.conversation);
      }
    } catch {}
    setSending(false);
  };

  const typeColors: Record<string, string> = {
    cancellation: "bg-red-50 border-red-200 text-red-700",
    "special-class": "bg-blue-50 border-blue-200 text-blue-700",
    promotion: "bg-green-50 border-green-200 text-green-700",
    general: "bg-gray-50 border-gray-200 text-gray-700",
  };

  const priorityIcons: Record<string, string> = {
    urgent: "🔴",
    high: "🟠",
    normal: "🟡",
    low: "🟢",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1a2e]">Messages & Announcements</h1>
        <p className="mt-1 text-sm text-gray-500">Chat with your school and view announcements</p>
      </div>

      {/* Alerts Section */}
      {alerts.length > 0 && (
        <div>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#1a1a2e]">
            <Megaphone className="h-4 w-4 text-[#d4af37]" /> Announcements
          </h2>
          <div className="space-y-2">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`rounded-lg border p-3 ${typeColors[alert.type] || typeColors.general}`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs">{priorityIcons[alert.priority] || "🟡"}</span>
                  <h3 className="text-sm font-medium">{alert.title}</h3>
                  {alert.sentAt && (
                    <span className="text-xs opacity-60 ml-auto">
                      {new Date(alert.sentAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm opacity-80">{alert.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Conversations */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <div className="rounded-xl border border-[#e2e8f0] bg-white">
            <div className="flex items-center justify-between border-b border-[#e2e8f0] p-3">
              <h2 className="text-sm font-semibold text-[#1a1a2e]">My Messages</h2>
              <button
                onClick={() => setShowNewConv(true)}
                className="rounded-lg bg-[#1a1a2e] px-3 py-1 text-xs font-medium text-white hover:bg-[#333]"
              >
                New
              </button>
            </div>
            <div className="divide-y divide-[#e2e8f0]">
              {conversations.length === 0 && (
                <p className="p-4 text-sm text-gray-400">No conversations yet.</p>
              )}
              {conversations.map((conv) => {
                const lastMsg = conv.messages[conv.messages.length - 1];
                const unread = conv.messages.filter((m) => m.senderType === "staff" && !m.readAt).length;
                return (
                  <button
                    key={conv.id}
                    onClick={() => setActiveConv(conv)}
                    className={`w-full p-3 text-left transition-colors hover:bg-gray-50 ${
                      activeConv?.id === conv.id ? "bg-gray-50" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-[#1a1a2e] truncate">
                        {conv.subject || "Conversation"}
                      </p>
                      {unread > 0 && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#d4af37] text-[10px] font-bold text-white">
                          {unread}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500 truncate">
                      {lastMsg?.content || "No messages"}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          {activeConv ? (
            <div className="flex h-[500px] flex-col rounded-xl border border-[#e2e8f0] bg-white">
              <div className="flex items-center justify-between border-b border-[#e2e8f0] p-3">
                <h3 className="text-sm font-semibold text-[#1a1a2e]">{activeConv.subject || "Conversation"}</h3>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  activeConv.status === "open" ? "bg-green-50 text-green-700" : "bg-gray-50 text-gray-500"
                }`}>{activeConv.status}</span>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {activeConv.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.senderType === "student" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[75%] rounded-lg px-4 py-2 ${
                        msg.senderType === "student"
                          ? "bg-[#1a1a2e] text-white"
                          : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {msg.senderType !== "student" && msg.senderName && (
                        <p className="text-[10px] font-medium text-[#d4af37] mb-0.5">{msg.senderName}</p>
                      )}
                      <p className="text-sm">{msg.content}</p>
                      <p className="mt-0.5 text-[10px] opacity-60">
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t border-[#e2e8f0] p-3">
                <div className="flex gap-2">
                  <input
                    type="text" value={newMessage} onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
                    className="flex-1 rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]"
                  />
                  <button
                    onClick={handleSendMessage} disabled={sending || !newMessage.trim()}
                    className="flex items-center gap-1 rounded-lg bg-[#1a1a2e] px-4 py-2 text-sm font-medium text-white hover:bg-[#333] disabled:opacity-50"
                  >
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-[500px] flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] bg-white">
              <MessageSquare className="mb-4 h-12 w-12 text-gray-300" />
              <h3 className="text-lg font-medium text-gray-500">Select a conversation</h3>
              <p className="mt-1 text-sm text-gray-400">Or start a new one to ask a question.</p>
            </div>
          )}
        </div>
      </div>

      {/* New Conversation Modal */}
      {showNewConv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#1a1a2e]">New Message</h2>
              <button onClick={() => setShowNewConv(false)}><X className="h-5 w-5 text-gray-400" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Subject</label>
                <input type="text" value={newSubject} onChange={(e) => setNewSubject(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Message</label>
                <textarea value={newContent} onChange={(e) => setNewContent(e.target.value)} rows={4}
                  className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]" />
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowNewConv(false)}
                  className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  Cancel
                </button>
                <button
                  onClick={handleCreateConversation} disabled={sending || !newSubject.trim() || !newContent.trim()}
                  className="flex items-center gap-2 rounded-lg bg-[#1a1a2e] px-4 py-2 text-sm font-medium text-white hover:bg-[#333] disabled:opacity-50">
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Send
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
