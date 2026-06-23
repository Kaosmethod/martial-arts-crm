"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { searchSchools, logoutEmployee } from "@/lib/actions/employee";
import { Search, Shield, Building2, LogOut } from "lucide-react";

type SchoolResult = {
  id: string; name: string; slug: string;
  _count: { students: number; users: number };
};

export default function AdminDashboard({ employee }: { employee: { id: string; name: string; email: string } }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SchoolResult[]>([]);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.length < 2) { setResults([]); return; }
    setSearching(true);
    debounceRef.current = setTimeout(async () => {
      const res = await searchSchools(query);
      setResults(res);
      setSearching(false);
    }, 300);
  }, [query]);

  const handleSudo = (schoolId: string) => {
    window.location.href = `/api/admin/sudo?schoolId=${schoolId}`;
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      {/* Header */}
      <header className="border-b border-[#e2e8f0] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-[#d4af37]" />
            <span className="font-semibold text-[#1a1a2e]">MAS Admin</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">{employee.name}</span>
            <button onClick={async () => { await logoutEmployee(); }}
              className="flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50">
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-12">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-[#1a1a2e]">School Directory</h1>
          <p className="mt-2 text-gray-500">Search for a school to access with sudo privileges</p>
        </div>

        {/* Search */}
        <div className="relative mx-auto max-w-xl">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
          <input
            type="text" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by school name..."
            className="w-full rounded-xl border border-[#e2e8f0] bg-white py-3.5 pl-12 pr-4 text-sm shadow-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]"
            autoFocus
          />
          {searching && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#e2e8f0] border-t-[#1a1a2e]" />
            </div>
          )}
        </div>

        {/* Results */}
        {results.length > 0 && (
          <div className="mx-auto mt-6 max-w-xl space-y-2">
            {results.map((school) => (
              <div key={school.id} className="flex items-center justify-between rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1a1a2e]">
                    <Building2 className="h-5 w-5 text-[#d4af37]" />
                  </div>
                  <div>
                    <p className="font-medium text-[#1a1a2e]">{school.name}</p>
                    <p className="text-xs text-gray-500">{school._count.students} students &middot; {school._count.users} staff</p>
                  </div>
                </div>
                <button
                  onClick={() => handleSudo(school.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4af37] px-4 py-2 text-sm font-medium text-[#1a1a2e] transition-colors hover:bg-[#c5a028]"
                >
                  <Shield className="h-3.5 w-3.5" /> Sudo Access
                </button>
              </div>
            ))}
          </div>
        )}

        {query.length >= 2 && results.length === 0 && !searching && (
          <div className="mx-auto mt-8 max-w-xl text-center">
            <Building2 className="mx-auto mb-3 h-10 w-10 text-gray-300" />
            <p className="text-sm text-gray-500">No schools found matching &quot;{query}&quot;</p>
          </div>
        )}
      </div>
    </div>
  );
}
