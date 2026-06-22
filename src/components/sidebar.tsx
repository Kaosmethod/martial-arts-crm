"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Users,
  Calendar,
  CreditCard,
  Megaphone,
  LayoutDashboard,
  LogOut,
  ArrowUpRight,
} from "lucide-react";
import { signOut } from "next-auth/react";

const navItems = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Students", href: "/students", icon: Users },
  { label: "Scheduling", href: "/scheduling", icon: Calendar },
  { label: "Billing", href: "/billing", icon: CreditCard },
  { label: "Marketing", href: "/marketing", icon: Megaphone },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-60 flex-col bg-[#1a1a2e] text-[#a0aec0]">
      <div className="flex items-center gap-3 border-b border-[#2a2a4a] px-6 py-5">
        <img src="/logo.svg" alt="MAS" className="h-8 w-8" />
        <span className="text-lg font-semibold text-white">MAS</span>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-[#c53030]/10 text-white"
                  : "text-[#a0aec0] hover:bg-[#2a2a4a] hover:text-white"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[#2a2a4a] p-3">
        <a
          href="/student-portal/dashboard"
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#a0aec0] transition-colors hover:bg-[#2a2a4a] hover:text-white"
        >
          <ArrowUpRight className="h-4 w-4" />
          Student Portal
        </a>
        <button
          onClick={() => signOut({ redirectTo: "/login" })}
          className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#a0aec0] transition-colors hover:bg-[#2a2a4a] hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
