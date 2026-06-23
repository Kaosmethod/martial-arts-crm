"use client";

import { useRouter } from "next/navigation";
import { sendCampaignNow } from "@/lib/actions/marketing";
import { useState } from "react";
import { Send } from "lucide-react";

export default function SendButton({ campaignId }: { campaignId: string }) {
  const router = useRouter();
  const [sending, setSending] = useState(false);

  async function handleSend() {
    if (!confirm("Send this campaign now?")) return;
    setSending(true);
    try {
      await sendCampaignNow(campaignId);
      router.refresh();
    } catch {
      alert("Failed to send campaign");
      setSending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleSend}
      disabled={sending}
      className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
    >
      <Send className="h-4 w-4" />
      {sending ? "Sending..." : "Send Now"}
    </button>
  );
}
