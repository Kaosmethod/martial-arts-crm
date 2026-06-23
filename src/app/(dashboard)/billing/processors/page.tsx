"use client";

import { useState, useEffect } from "react";
import { getPaymentProcessor, upsertPaymentProcessor } from "@/lib/actions/payments";
import { CreditCard, CheckCircle, XCircle } from "lucide-react";

const providerLabels: Record<string, string> = {
  paypal: "PayPal",
  stripe: "Stripe",
  custom: "Custom",
};

export default function ProcessorsPage() {
  const [processor, setProcessor] = useState<any>(null);
  const [provider, setProvider] = useState("stripe");
  const [config, setConfig] = useState("{}");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    getPaymentProcessor().then((p) => {
      if (p) {
        setProcessor(p);
        setProvider(p.provider);
        setConfig(p.config);
      }
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const result = await upsertPaymentProcessor({ provider: provider as any, config });
      setProcessor(result);
      setMessage({ type: "success", text: "Payment processor saved successfully." });
    } catch {
      setMessage({ type: "error", text: "Failed to save payment processor." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1a2e]">Payment Processors</h1>
        <p className="mt-1 text-sm text-gray-500">Configure payment gateway integration.</p>
      </div>

      {processor && (
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <div className="flex items-center gap-3">
            <CreditCard className="h-5 w-5 text-green-600" />
            <div>
              <p className="text-sm font-medium text-[#1a1a2e]">
                Current Processor: {providerLabels[processor.provider]}
              </p>
              <p className="text-xs text-gray-500">
                Configured and ready to process payments
              </p>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-[#e2e8f0] bg-white p-8">
        <div>
          <label className="block text-sm font-medium text-gray-700">Provider *</label>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
          >
            <option value="paypal">PayPal</option>
            <option value="stripe">Stripe</option>
            <option value="custom">Custom</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Configuration (JSON)</label>
          <textarea
            value={config}
            onChange={(e) => setConfig(e.target.value)}
            rows={8}
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm font-mono outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            placeholder='{"apiKey": "...", "webhookSecret": "..."}'
          />
          <p className="mt-1 text-xs text-gray-500">
            Enter JSON configuration for API keys, webhook IDs, endpoint secrets, etc.
          </p>
        </div>

        {message && (
          <div className={`flex items-center gap-2 rounded-lg p-3 text-sm ${
            message.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
          }`}>
            {message.type === "success" ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
            {message.text}
          </div>
        )}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#c53030] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
          >
            {saving ? "Saving..." : processor ? "Update Processor" : "Save Processor"}
          </button>
        </div>
      </form>
    </div>
  );
}
