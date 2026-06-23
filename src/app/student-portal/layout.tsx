"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function StudentPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", () => {
      setDeferredPrompt(null);
      setIsInstalled(true);
    });
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js");
    }
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-50 border-b border-[#e2e8f0] bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link
            href="/student-portal/dashboard"
            className="flex items-center gap-2"
          >
            <img src="/logo.png" alt="MAS" className="h-7 w-7" />
            <span className="text-sm font-semibold text-[#1a1a2e]">
              Student Portal
            </span>
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/student-portal/dashboard" className="text-sm text-gray-500 hover:text-[#d4af37]">
              Dashboard
            </Link>
            <Link href="/student-portal/videos" className="text-sm text-gray-500 hover:text-[#d4af37]">
              Videos
            </Link>
            <Link href="/student-portal/curriculum" className="text-sm text-gray-500 hover:text-[#d4af37]">
              Curriculum
            </Link>
            <Link href="/student-portal/classes" className="text-sm text-gray-500 hover:text-[#d4af37]">
              Classes
            </Link>
            <Link href="/student-portal/messages" className="text-sm text-gray-500 hover:text-[#d4af37]">
              Messages
            </Link>
            <Link href="/student-portal/profile" className="text-sm text-gray-500 hover:text-[#d4af37]">
              Profile
            </Link>
          </nav>
          {!isInstalled && deferredPrompt && (
            <button
              onClick={handleInstallClick}
              className="ml-4 rounded bg-[#d4af37] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#c4a030]"
            >
              Install App
            </button>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
