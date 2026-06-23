"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const tabs = [
    { name: "Branding", href: "/settings" },
    { name: "Documents", href: "/settings/documents" },
    { name: "Belt Ranks", href: "/settings/belts" },
    { name: "Staff & Roles", href: "/settings/staff" },
    { name: "Logs", href: "/settings/logs" },
    { name: "Payment Recovery", href: "/settings/dunning" },
    { name: "Notifications", href: "/settings/notifications" },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-[#1a1a2e]">Settings</h1>

      <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className={`rounded-md px-4 py-2 text-sm font-medium ${
              pathname === tab.href
                ? "bg-[#1a1a1a] text-white"
                : "text-gray-700 hover:text-[#1a1a1a]"
            }`}
          >
            {tab.name}
          </Link>
        ))}
      </div>

      {children}
    </div>
  );
}
