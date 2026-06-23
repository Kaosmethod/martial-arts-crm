"use client";

import { useState, useEffect } from "react";
import { getNotificationConfig, upsertNotificationConfig } from "@/lib/actions/notification-config";
import { useRouter } from "next/navigation";
import { Mail, MessageSquare, Save, Send } from "lucide-react";
import { sendTestNotification } from "@/lib/actions/notifications";

export default function NotificationsSettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [resendApiKey, setResendApiKey] = useState("");
  const [twilioAccountSid, setTwilioAccountSid] = useState("");
  const [twilioAuthToken, setTwilioAuthToken] = useState("");
  const [twilioPhoneNumber, setTwilioPhoneNumber] = useState("");
  const [fromEmail, setFromEmail] = useState("noreply@mas.app");
  const [testStatus, setTestStatus] = useState<{ type: string; success: boolean; message: string } | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    getNotificationConfig().then((config) => {
      if (config) {
        setResendApiKey(config.resendApiKey || "");
        setTwilioAccountSid(config.twilioAccountSid || "");
        setTwilioAuthToken(config.twilioAuthToken || "");
        setTwilioPhoneNumber(config.twilioPhoneNumber || "");
        setFromEmail(config.fromEmail || "noreply@mas.app");
      }
      setLoading(false);
    });
  }, []);

  async function handleSave() {
    setSaving(true);
    setMessage("");
    try {
      await upsertNotificationConfig({
        resendApiKey: resendApiKey || undefined,
        twilioAccountSid: twilioAccountSid || undefined,
        twilioAuthToken: twilioAuthToken || undefined,
        twilioPhoneNumber: twilioPhoneNumber || undefined,
        fromEmail: fromEmail || undefined,
      });
      setMessage("Saved successfully");
      router.refresh();
    } catch {
      setMessage("Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleTest(type: "email" | "sms") {
    setTesting(true);
    setTestStatus(null);
    try {
      const result = await sendTestNotification(type);
      if (result.success) {
        setTestStatus({ type, success: true, message: `Test ${type} sent successfully` });
      } else {
        setTestStatus({
          type,
          success: false,
          message: type === "sms" ? "SMS test requires a Twilio phone number configured" : "Test failed - check your email configuration",
        });
      }
    } catch {
      setTestStatus({ type, success: false, message: "Test failed" });
    } finally {
      setTesting(false);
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
        <Mail className="h-5 w-5 text-[#c53030]" />
        <h2 className="text-lg font-semibold text-[#1a1a2e]">Email & SMS Notifications</h2>
      </div>

      <div className="space-y-6">
        {/* Resend */}
        <div className="rounded-lg border border-[#e2e8f0] p-4">
          <div className="mb-3 flex items-center gap-2">
            <Mail className="h-4 w-4 text-gray-400" />
            <p className="text-sm font-medium text-[#1a1a2e]">Resend (Email)</p>
          </div>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Resend API Key</label>
              <input
                type="password"
                value={resendApiKey}
                onChange={(e) => setResendApiKey(e.target.value)}
                placeholder="re_..."
                className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">From Email</label>
              <input
                type="email"
                value={fromEmail}
                onChange={(e) => setFromEmail(e.target.value)}
                placeholder="noreply@mas.app"
                className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030]"
              />
            </div>
          </div>
        </div>

        {/* Twilio */}
        <div className="rounded-lg border border-[#e2e8f0] p-4">
          <div className="mb-3 flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-gray-400" />
            <p className="text-sm font-medium text-[#1a1a2e]">Twilio (SMS)</p>
          </div>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Account SID</label>
              <input
                type="text"
                value={twilioAccountSid}
                onChange={(e) => setTwilioAccountSid(e.target.value)}
                placeholder="AC..."
                className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Auth Token</label>
              <input
                type="password"
                value={twilioAuthToken}
                onChange={(e) => setTwilioAuthToken(e.target.value)}
                placeholder="..."
                className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Phone Number</label>
              <input
                type="text"
                value={twilioPhoneNumber}
                onChange={(e) => setTwilioPhoneNumber(e.target.value)}
                placeholder="+1234567890"
                className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030]"
              />
            </div>
          </div>
        </div>

        <p className="text-xs text-gray-400">
          Leave fields empty to fall back to mock/console logging. API keys are stored per-school in the database.
        </p>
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

      <div className="mt-8 border-t border-[#e2e8f0] pt-6">
        <div className="mb-4 flex items-center gap-3">
          <Send className="h-5 w-5 text-[#c53030]" />
          <h3 className="text-md font-semibold text-[#1a1a2e]">Test Notification</h3>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button
            onClick={() => handleTest("email")}
            disabled={testing}
            className="flex items-center gap-2 rounded-lg border border-[#c53030] px-4 py-2 text-sm font-medium text-[#c53030] transition-colors hover:bg-[#c53030] hover:text-white disabled:opacity-50"
          >
            <Mail className="h-4 w-4" />
            {testing ? "Sending..." : "Email Test"}
          </button>
          <button
            onClick={() => handleTest("sms")}
            disabled={testing}
            className="flex items-center gap-2 rounded-lg border border-[#c53030] px-4 py-2 text-sm font-medium text-[#c53030] transition-colors hover:bg-[#c53030] hover:text-white disabled:opacity-50"
          >
            <MessageSquare className="h-4 w-4" />
            {testing ? "Sending..." : "SMS Test"}
          </button>
          {testStatus && (
            <span className={`text-sm ${testStatus.success ? "text-green-600" : "text-red-600"}`}>
              {testStatus.message}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
