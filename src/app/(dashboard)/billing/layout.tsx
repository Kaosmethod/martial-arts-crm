"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { name: "Overview", href: "/billing" },
  { name: "Bookkeeping", href: "/billing/bookkeeping" },
  { name: "Processors", href: "/billing/processors" },
  { name: "Agreements", href: "/billing/agreements" },
];

export default function BillingLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-[#1a1a2e]">Billing</h1>

      <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className={`rounded-md px-4 py-2 text-sm font-medium ${
              pathname === tab.href
                ? "bg-[#c53030] text-white"
                : "text-gray-700 hover:text-[#1a1a2e]"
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
