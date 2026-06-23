"use client";

import { useState, useEffect } from "react";
import { getPaymentProcessor, upsertPaymentProcessor } from "@/lib/actions/payments";
import { CreditCard, CheckCircle, XCircle, AlertCircle } from "lucide-react";

const providerLabels: Record<string, string> = {
  paypal: "PayPal",
  stripe: "Stripe",
  custom: "Custom",
};

const providerFields: Record<string, Array<{ key: string; label: string; placeholder: string }>> = {
  stripe: [
    { key: "publishableKey", label: "Publishable Key", placeholder: "pk_live_..." },
    { key: "secretKey", label: "Secret Key", placeholder: "sk_live_..." },
    { key: "webhookSecret", label: "Webhook Secret", placeholder: "whsec_..." },
  ],
  paypal: [
    { key: "clientId", label: "Client ID", placeholder: "..." },
    { key: "secret", label: "Secret", placeholder: "..." },
    { key: "webhookId", label: "Webhook ID", placeholder: "..." },
  ],
  custom: [
    { key: "apiKey", label: "API Key", placeholder: "..." },
    { key: "webhookSecret", label: "Webhook Secret", placeholder: "..." },
  ],
};

function isConfigured(provider: string, config: Record<string, string>): boolean {
  if (provider === "stripe") return !!(config.publishableKey && config.secretKey);
  if (provider === "paypal") return !!(config.clientId && config.secret);
  if (provider === "custom") return !!config.apiKey;
  return false;
}

export default function ProcessorsPage() {
  const [processor, setProcessor] = useState<any>(null);
  const [provider, setProvider] = useState("stripe");
  const [config, setConfig] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    getPaymentProcessor().then((p) => {
      if (p) {
        setProcessor(p);
        setProvider(p.provider);
        try {
          setConfig(JSON.parse(p.config));
        } catch {
          setConfig({});
        }
      }
    });
  }, []);

  function handleConfigChange(key: string, value: string) {
    setConfig((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const result = await upsertPaymentProcessor({
        provider: provider as any,
        config: JSON.stringify(config),
      });
      setProcessor(result);
      setMessage({ type: "success", text: "Payment processor saved successfully." });
    } catch {
      setMessage({ type: "error", text: "Failed to save payment processor." });
    } finally {
      setSaving(false);
    }
  }

  const fields = providerFields[provider] || [];
  const configured = processor ? isConfigured(processor.provider, config) : false;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1a2e]">Payment Processors</h1>
        <p className="mt-1 text-sm text-gray-500">Configure payment gateway integration.</p>
      </div>

      {processor && (
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <div className="flex items-center gap-3">
            {configured ? (
              <CheckCircle className="h-5 w-5 text-green-600" />
            ) : (
              <AlertCircle className="h-5 w-5 text-yellow-600" />
            )}
            <div>
              <p className="text-sm font-medium text-[#1a1a2e]">
                Current Processor: {providerLabels[processor.provider]}
              </p>
              <p className={`text-xs ${configured ? "text-green-600" : "text-yellow-600"}`}>
                {configured ? "Connected and ready to process payments" : "Configuration incomplete"}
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
            onChange={(e) => {
              setProvider(e.target.value);
              setConfig({});
              setMessage(null);
            }}
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
          >
            <option value="stripe">Stripe</option>
            <option value="paypal">PayPal</option>
            <option value="custom">Custom</option>
          </select>
        </div>

        {fields.map((field) => (
          <div key={field.key}>
            <label className="block text-sm font-medium text-gray-700">{field.label}</label>
            <input
              type="password"
              value={config[field.key] || ""}
              onChange={(e) => handleConfigChange(field.key, e.target.value)}
              placeholder={field.placeholder}
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            />
          </div>
        ))}

        {message && (
          <div
            className={`flex items-center gap-2 rounded-lg p-3 text-sm ${
              message.type === "success"
                ? "bg-green-50 text-green-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <XCircle className="h-4 w-4" />
            )}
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
