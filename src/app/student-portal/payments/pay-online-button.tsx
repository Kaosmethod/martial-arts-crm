"use client";

import { useState } from "react";

interface PayOnlineButtonProps {
  invoiceId: string;
  studentId: string;
  schoolId: string;
}

export function PayOnlineButton({ invoiceId, studentId, schoolId }: PayOnlineButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePayOnline() {
    setLoading(true);
    setError(null);

    try {
      const resp = await fetch("/api/payments/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, studentId, schoolId }),
      });

      const data = await resp.json();

      if (!resp.ok) {
        setError(data.error || "Failed to create checkout session");
        return;
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handlePayOnline}
        disabled={loading}
        className="rounded-lg bg-[#c53030] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
      >
        {loading ? "Redirecting..." : "Pay Online"}
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
