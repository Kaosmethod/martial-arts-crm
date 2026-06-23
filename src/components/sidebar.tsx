"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  Calendar,
  CreditCard,
  Megaphone,
  Film,
  ClipboardList,
  Settings,
  Smartphone,
  ArrowUpRight,
  QrCode,
  LogOut,
  X,
  Search,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { getSchoolBranding } from "@/lib/actions/school-branding";

const modules = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Students", href: "/students", icon: Users },
  { label: "Scheduling", href: "/scheduling", icon: Calendar },
  { label: "Billing", href: "/billing", icon: CreditCard },
  { label: "Marketing", href: "/marketing", icon: Megaphone },
  { label: "Curriculum", href: "/curriculum", icon: ClipboardList },
  { label: "Video Library", href: "/videos", icon: Film },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [showGetApp, setShowGetApp] = useState(false);
  const [showKioskPin, setShowKioskPin] = useState(false);
  const [kioskPinValue, setKioskPinValue] = useState("");
  const [kioskError, setKioskError] = useState("");

  async function handleKioskSubmit(e: React.FormEvent) {
    e.preventDefault();
    setKioskError("");
    const branding = await getSchoolBranding();
    if (!branding?.kioskPin) {
      setKioskError("Set a kiosk PIN in Settings > Branding first.");
      return;
    }
    if (kioskPinValue !== branding.kioskPin) {
      setKioskError("Incorrect PIN.");
      return;
    }
    setShowKioskPin(false);
    setKioskPinValue("");
    router.push("/scheduling/kiosk");
  }

  function isModuleActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  return (
    <>
      <aside className="fixed left-0 top-0 z-40 flex h-screen w-56 flex-col bg-[#1a1a1a] text-[#9ca3af]">
        <Link href="/" className="flex items-center gap-3 border-b border-[#2a2a2a] px-5 py-5">
          <img src="/logo.svg" alt="MAS" className="h-8 w-8" />
          <span className="text-lg font-semibold text-white">MAS</span>
        </Link>

        <nav className="flex-1 space-y-0.5 px-2 py-3">
          {modules.map((item) => {
            const active = isModuleActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                  active
                    ? "bg-[#d4af37]/10 text-[#d4af37]"
                    : "text-[#9ca3af] hover:bg-[#2a2a2a] hover:text-white"
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#2a2a2a] p-2 space-y-0.5">
          <button
            onClick={() => setShowGetApp(true)}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#9ca3af] transition-colors hover:bg-[#2a2a2a] hover:text-white"
          >
            <Smartphone className="h-4 w-4 shrink-0" />
            Get the App
          </button>
          <a
            href="/student-portal/dashboard"
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#9ca3af] transition-colors hover:bg-[#2a2a2a] hover:text-white"
          >
            <ArrowUpRight className="h-4 w-4 shrink-0" />
            Student Portal
          </a>
          <a
            href="/bookkeeper/login"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#9ca3af] transition-colors hover:bg-[#2a2a2a] hover:text-white"
          >
            <ArrowUpRight className="h-4 w-4 shrink-0" />
            Bookkeeper Portal
          </a>
          <button
            onClick={() => setShowKioskPin(true)}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#9ca3af] transition-colors hover:bg-[#2a2a2a] hover:text-white"
          >
            <QrCode className="h-4 w-4 shrink-0" />
            Kiosk Mode
          </button>
          <button
            onClick={() => signOut({ redirectTo: "/login" })}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#9ca3af] transition-colors hover:bg-[#2a2a2a] hover:text-white"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            Sign Out
          </button>
        </div>
      </aside>

      {showGetApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-80 rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#1a1a2e]">Get the App</h3>
              <button onClick={() => setShowGetApp(false)}>
                <X className="h-5 w-5 text-gray-400" />
              </button>
            </div>
            <div className="space-y-3">
              <a href="#" className="flex items-center gap-3 rounded-lg border border-[#e2e8f0] p-3 hover:bg-gray-50">
                <Smartphone className="h-5 w-5 text-[#1a1a2e]" />
                <span className="text-sm font-medium text-[#1a1a2e]">App Store</span>
              </a>
              <a href="#" className="flex items-center gap-3 rounded-lg border border-[#e2e8f0] p-3 hover:bg-gray-50">
                <Smartphone className="h-5 w-5 text-[#1a1a2e]" />
                <span className="text-sm font-medium text-[#1a1a2e]">Google Play</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {showKioskPin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-80 rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#1a1a2e]">Kiosk Mode</h3>
              <button onClick={() => { setShowKioskPin(false); setKioskPinValue(""); setKioskError(""); }}>
                <X className="h-5 w-5 text-gray-400" />
              </button>
            </div>
            <form onSubmit={handleKioskSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Enter PIN</label>
                <input
                  type="password"
                  value={kioskPinValue}
                  onChange={(e) => setKioskPinValue(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#c53030] focus:outline-none focus:ring-1 focus:ring-[#c53030]"
                  placeholder="Enter kiosk PIN"
                  autoFocus
                />
              </div>
              {kioskError && <p className="text-sm text-red-600">{kioskError}</p>}
              <button
                type="submit"
                className="w-full rounded-lg bg-[#c53030] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#a42828]"
              >
                Enter Kiosk Mode
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
