import Link from "next/link";

export default function StudentPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-50 border-b border-[#e2e8f0] bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link
            href="/student-portal/dashboard"
            className="flex items-center gap-2"
          >
            <img src="/logo.svg" alt="MAS" className="h-7 w-7" />
            <span className="text-sm font-semibold text-[#1a1a2e]">
              Student Portal
            </span>
          </Link>
          <nav className="flex items-center gap-4">
            <Link
              href="/"
              className="text-sm text-gray-500 hover:text-[#c53030]"
            >
              Main Site
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
