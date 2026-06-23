"use client";

import { useState } from "react";
import { Send, MessageSquare, X, Loader2, CheckCircle2, Clock } from "lucide-react";
import { sendStaffMessage, closeConversation, markMessagesRead } from "@/lib/actions/messaging";

type Conversation = {
  id: string;
  subject: string | null;
  status: string;
  student: { id: string; firstName: string; lastName: string } | null;
  messages: {
    id: string;
    senderType: string;
    senderName: string | null;
    content: string;
    readAt: string | null;
    createdAt: string;
  }[];
  createdAt: string;
  updatedAt: string;
};

export default function MessagesClient({ conversations: initial }: { conversations: Conversation[] }) {
  const [conversations, setConversations] = useState(initial);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  const selectConversation = (conv: Conversation) => {
    setActiveConv(conv);
    markMessagesRead(conv.id);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conv.id
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.senderType === "student" ? { ...m, readAt: new Date().toISOString() } : m
              ),
            }
          : c
      )
    );
  };

  const handleSend = async () => {
    if (!activeConv || !reply.trim()) return;
    setSending(true);
    try {
      const msg = await sendStaffMessage(activeConv.id, reply.trim());
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id ? { ...c, messages: [...c.messages, msg as any] } : c
        )
      );
      setActiveConv((prev) =>
        prev ? { ...prev, messages: [...prev.messages, msg as any] } : prev
      );
      setReply("");
    } catch {}
    setSending(false);
  };

  const handleClose = async () => {
    if (!activeConv) return;
    await closeConversation(activeConv.id);
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConv.id ? { ...c, status: "closed" } : c))
    );
    setActiveConv((prev) => (prev ? { ...prev, status: "closed" } : prev));
  };

  const unreadCount = conversations.reduce(
    (sum, c) => sum + c.messages.filter((m) => m.senderType === "student" && !m.readAt).length,
    0
  );

  return (
    <div className="grid gap-6 lg:grid-cols-3" style={{ height: "calc(100vh - 200px)" }}>
      {/* Conversation List */}
      <div className="rounded-xl border border-[#e2e8f0] bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#e2e8f0] p-3">
          <h2 className="text-sm font-semibold text-[#1a1a2e]">
            Conversations
            {unreadCount > 0 && (
              <span className="ml-2 rounded-full bg-[#d4af37] px-2 py-0.5 text-[10px] text-white">{unreadCount}</span>
            )}
          </h2>
        </div>
        <div className="divide-y divide-[#e2e8f0] overflow-y-auto" style={{ height: "calc(100% - 49px)" }}>
          {conversations.length === 0 && (
            <p className="p-4 text-sm text-gray-400">No conversations yet.</p>
          )}
          {conversations.map((conv) => {
            const unread = conv.messages.filter((m) => m.senderType === "student" && !m.readAt).length;
            const lastMsg = conv.messages[conv.messages.length - 1];
            return (
              <button
                key={conv.id}
                onClick={() => selectConversation(conv)}
                className={`w-full p-3 text-left transition-colors hover:bg-gray-50 ${
                  activeConv?.id === conv.id ? "bg-gray-50" : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-[#1a1a2e] truncate">
                    {conv.student
                      ? `${conv.student.firstName} ${conv.student.lastName}`
                      : "Unknown Student"}
                  </p>
                  <div className="flex items-center gap-1">
                    {conv.status === "closed" && <CheckCircle2 className="h-3 w-3 text-gray-400" />}
                    {unread > 0 && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#d4af37] text-[10px] font-bold text-white">
                        {unread}
                      </span>
                    )}
                  </div>
                </div>
                <p className="mt-0.5 text-xs font-medium text-gray-500 truncate">
                  {conv.subject || "No subject"}
                </p>
                <p className="text-xs text-gray-400 truncate">{lastMsg?.content || "No messages"}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Message Area */}
      <div className="lg:col-span-2 flex flex-col rounded-xl border border-[#e2e8f0] bg-white overflow-hidden">
        {activeConv ? (
          <>
            <div className="flex items-center justify-between border-b border-[#e2e8f0] p-3">
              <div>
                <h3 className="text-sm font-semibold text-[#1a1a2e]">
                  {activeConv.student
                    ? `${activeConv.student.firstName} ${activeConv.student.lastName}`
                    : "Unknown Student"}
                </h3>
                <p className="text-xs text-gray-500">{activeConv.subject || "No subject"}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  activeConv.status === "open" ? "bg-green-50 text-green-700" : "bg-gray-50 text-gray-500"
                }`}>
                  {activeConv.status}
                </span>
                {activeConv.status === "open" && (
                  <button onClick={handleClose}
                    className="rounded-lg border border-[#e2e8f0] px-2 py-1 text-xs text-gray-500 hover:bg-gray-50">
                    Close
                  </button>
                )}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {activeConv.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.senderType === "staff" ? "justify-end" : "justify-start"}`}
                >
                  <div className={`max-w-[75%] rounded-lg px-4 py-2 ${
                    msg.senderType === "staff"
                      ? "bg-[#1a1a2e] text-white"
                      : "bg-gray-100 text-gray-800"
                  }`}>
                    {msg.senderType !== "staff" && (
                      <p className="text-[10px] font-medium text-gray-500 mb-0.5">
                        {activeConv.student?.firstName} {activeConv.student?.lastName}
                      </p>
                    )}
                    <p className="text-sm">{msg.content}</p>
                    <p className="mt-0.5 text-[10px] opacity-60">
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                      {msg.readAt && msg.senderType === "staff" && " · Read"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            {activeConv.status === "open" ? (
              <div className="border-t border-[#e2e8f0] p-3">
                <div className="flex gap-2">
                  <input type="text" value={reply} onChange={(e) => setReply(e.target.value)}
                    placeholder="Type your reply..."
                    onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
                    className="flex-1 rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]" />
                  <button onClick={handleSend} disabled={sending || !reply.trim()}
                    className="flex items-center gap-1 rounded-lg bg-[#1a1a2e] px-4 py-2 text-sm font-medium text-white hover:bg-[#333] disabled:opacity-50">
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            ) : (
              <div className="border-t border-[#e2e8f0] p-3 text-center text-sm text-gray-400">
                This conversation is closed.
              </div>
            )}
          </>
        ) : (
          <div className="flex h-full items-center justify-center">
            <div className="text-center">
              <MessageSquare className="mx-auto mb-3 h-12 w-12 text-gray-300" />
              <p className="text-sm font-medium text-gray-500">Select a conversation</p>
              <p className="text-xs text-gray-400">Choose a conversation from the left to view messages.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
