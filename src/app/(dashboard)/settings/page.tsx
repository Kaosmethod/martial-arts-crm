"use client";

import { useState, useEffect } from "react";
import { getSchoolBranding, upsertSchoolBranding } from "@/lib/actions/school-branding";
import { useRouter } from "next/navigation";

const DEFAULT_PRIMARY = "#1a1a2e";
const DEFAULT_ACCENT = "#c53030";

export default function BrandingPage() {
  const router = useRouter();
  const [logoUrl, setLogoUrl] = useState("");
  const [primaryColor, setPrimaryColor] = useState(DEFAULT_PRIMARY);
  const [accentColor, setAccentColor] = useState(DEFAULT_ACCENT);
  const [faviconUrl, setFaviconUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function isValidUrl(str: string) {
    if (!str) return true;
    try { new URL(str); return true; } catch { return false; }
  }

  function isValidHex(str: string) {
    return /^#[0-9a-fA-F]{6}$/.test(str);
  }

  useEffect(() => {
    getSchoolBranding().then((branding) => {
      if (branding) {
        setLogoUrl(branding.logoUrl || "");
        setPrimaryColor(branding.primaryColor || DEFAULT_PRIMARY);
        setAccentColor(branding.accentColor || DEFAULT_ACCENT);
        setFaviconUrl(branding.faviconUrl || "");
      }
      setLoading(false);
    });
  }, []);

  async function handleSave() {
    const newErrors: Record<string, string> = {};
    if (logoUrl && !isValidUrl(logoUrl)) newErrors.logoUrl = "Invalid URL format";
    if (faviconUrl && !isValidUrl(faviconUrl)) newErrors.faviconUrl = "Invalid URL format";
    if (primaryColor && !isValidHex(primaryColor)) newErrors.primaryColor = "Invalid hex color (e.g. #1a1a2e)";
    if (accentColor && !isValidHex(accentColor)) newErrors.accentColor = "Invalid hex color (e.g. #c53030)";
    if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return; }
    setErrors({});

    setSaving(true);
    setMessage("");
    try {
      await upsertSchoolBranding({
        logoUrl: logoUrl || undefined,
        primaryColor: primaryColor || undefined,
        accentColor: accentColor || undefined,
        faviconUrl: faviconUrl || undefined,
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
      <h2 className="mb-6 text-lg font-semibold text-[#1a1a2e]">School Branding</h2>

      <div className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Logo URL</label>
          <input
            type="text"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder="https://example.com/logo.png"
            className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#c53030]"
          />
          {errors.logoUrl && <p className="mt-1 text-xs text-red-500">{errors.logoUrl}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Primary Color</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                placeholder="#1a1a2e"
                className="flex-1 rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#c53030]"
              />
              <div
                className="h-9 w-9 shrink-0 rounded-lg border border-[#e2e8f0]"
                style={{ backgroundColor: primaryColor }}
              />
            </div>
            {errors.primaryColor && <p className="mt-1 text-xs text-red-500">{errors.primaryColor}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Accent Color</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                placeholder="#c53030"
                className="flex-1 rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#c53030]"
              />
              <div
                className="h-9 w-9 shrink-0 rounded-lg border border-[#e2e8f0]"
                style={{ backgroundColor: accentColor }}
              />
            </div>
            {errors.accentColor && <p className="mt-1 text-xs text-red-500">{errors.accentColor}</p>}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Favicon URL</label>
          <input
            type="text"
            value={faviconUrl}
            onChange={(e) => setFaviconUrl(e.target.value)}
            placeholder="https://example.com/favicon.ico"
            className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#c53030]"
          />
          {errors.faviconUrl && <p className="mt-1 text-xs text-red-500">{errors.faviconUrl}</p>}
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-[#e2e8f0] p-4">
        <h3 className="mb-3 text-sm font-medium text-[#1a1a2e]">Preview</h3>
        <div className="flex items-center gap-4">
          {logoUrl && isValidUrl(logoUrl) ? (
            <img src={logoUrl} alt="Logo" className="h-12 w-12 rounded-lg object-contain" />
          ) : (
            <div
              className="flex h-12 w-12 items-center justify-center rounded-lg text-sm font-bold text-white"
              style={{ backgroundColor: accentColor }}
            >
              M
            </div>
          )}
          <div>
            <p className="text-sm font-medium" style={{ color: primaryColor }}>School Name</p>
            <p className="text-xs text-gray-500">Branding preview</p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Branding"}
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
