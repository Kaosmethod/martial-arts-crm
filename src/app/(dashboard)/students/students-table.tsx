"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, Plus, Upload, Users } from "lucide-react";
import type { getStudents } from "@/lib/actions/students";

type Student = Awaited<ReturnType<typeof getStudents>>[number];

const beltColors: Record<string, string> = {
  white: "text-gray-300",
  blue: "text-blue-500",
  purple: "text-purple-500",
  brown: "text-amber-700",
  black: "text-gray-900",
  red: "text-red-600",
};

type SortField = "name" | "joinDate" | "beltRank";
type SortDir = "asc" | "desc";

export default function StudentsTable({ students }: { students: Student[] }) {
  const [search, setSearch] = useState("");
  const [beltFilter, setBeltFilter] = useState("");
  const [disciplineFilter, setDisciplineFilter] = useState("");
  const [membershipFilter, setMembershipFilter] = useState("");
  const [sortKey, setSortKey] = useState("name-asc");

  const beltRanks = useMemo(() => {
    const ranks = new Set<string>();
    students.forEach((s) => {
      if (s.beltHistory[0]) ranks.add(s.beltHistory[0].rank);
    });
    return Array.from(ranks).sort();
  }, [students]);

  const disciplines = useMemo(() => {
    const disc = new Set<string>();
    students.forEach((s) => {
      s.beltHistory.forEach((b) => disc.add(b.discipline));
    });
    return Array.from(disc).sort();
  }, [students]);

  const filtered = useMemo(() => {
    const [sortField, sortDir] = sortKey.split("-") as [SortField, SortDir];

    let result = students.filter((s) => {
      if (search) {
        const q = search.toLowerCase();
        const name = `${s.firstName} ${s.lastName}`.toLowerCase();
        if (!name.includes(q)) return false;
      }
      if (beltFilter) {
        const latest = s.beltHistory[0];
        if (!latest || latest.rank !== beltFilter) return false;
      }
      if (disciplineFilter) {
        const latest = s.beltHistory[0];
        if (!latest || latest.discipline !== disciplineFilter) return false;
      }
      if (membershipFilter) {
        if (!s.memberships.some((m) => m.status === membershipFilter)) return false;
      }
      return true;
    });

    result.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "name": {
          cmp = `${a.lastName} ${a.firstName}`.localeCompare(
            `${b.lastName} ${b.firstName}`
          );
          break;
        }
        case "joinDate":
          cmp = a.joinDate.getTime() - b.joinDate.getTime();
          break;
        case "beltRank":
          cmp = (a.beltHistory[0]?.rank || "").localeCompare(
            b.beltHistory[0]?.rank || ""
          );
          break;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return result;
  }, [students, search, beltFilter, disciplineFilter, membershipFilter, sortKey]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Students</h1>
          <p className="mt-1 text-sm text-gray-500">
            Showing {filtered.length} of {students.length} student
            {students.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/students/import"
            className="flex items-center gap-2 rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            <Upload className="h-4 w-4" />
            Import CSV
          </Link>
          <Link
            href="/students/new"
            className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
          >
            <Plus className="h-4 w-4" />
            Add Student
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            placeholder="Search by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-[#e2e8f0] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
          />
        </div>
        <select
          value={beltFilter}
          onChange={(e) => setBeltFilter(e.target.value)}
          className="rounded-lg border border-[#e2e8f0] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#c53030]"
        >
          <option value="">All Ranks</option>
          {beltRanks.map((r) => (
            <option key={r} value={r}>
              {r.charAt(0).toUpperCase() + r.slice(1)}
            </option>
          ))}
        </select>
        <select
          value={disciplineFilter}
          onChange={(e) => setDisciplineFilter(e.target.value)}
          className="rounded-lg border border-[#e2e8f0] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#c53030]"
        >
          <option value="">All Disciplines</option>
          {disciplines.map((d) => (
            <option key={d} value={d}>
              {d.toUpperCase()}
            </option>
          ))}
        </select>
        <select
          value={membershipFilter}
          onChange={(e) => setMembershipFilter(e.target.value)}
          className="rounded-lg border border-[#e2e8f0] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#c53030]"
        >
          <option value="">All Memberships</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
          <option value="cancelled">Cancelled</option>
          <option value="expired">Expired</option>
        </select>
        <select
          value={sortKey}
          onChange={(e) => setSortKey(e.target.value)}
          className="rounded-lg border border-[#e2e8f0] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#c53030]"
        >
          <option value="name-asc">Name A-Z</option>
          <option value="name-desc">Name Z-A</option>
          <option value="joinDate-desc">Recently Joined</option>
          <option value="joinDate-asc">Oldest First</option>
          <option value="beltRank-asc">Belt Rank A-Z</option>
          <option value="beltRank-desc">Belt Rank Z-A</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] bg-white py-16">
          <Users className="mb-4 h-12 w-12 text-gray-300" />
          <h3 className="text-lg font-medium text-[#1a1a2e]">No students match your filters</h3>
          <p className="mt-1 text-sm text-gray-500">Try adjusting your search or filter criteria.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#e2e8f0] bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                <th className="px-6 py-3">Name</th>
                <th className="px-6 py-3">Rank</th>
                <th className="px-6 py-3">Contact</th>
                <th className="px-6 py-3">Membership</th>
                <th className="px-6 py-3">Attendance</th>
                <th className="px-6 py-3">Family</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {filtered.map((student) => {
                const latestBelt = student.beltHistory[0];
                const activeMembership = student.memberships.find(
                  (m) => m.status === "active"
                );

                return (
                  <tr key={student.id} className="transition-colors hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <Link
                        href={`/students/${student.id}`}
                        className="font-medium text-[#1a1a2e] hover:text-[#c53030]"
                      >
                        {student.firstName} {student.lastName}
                      </Link>
                    </td>
                    <td className="px-6 py-4">
                      {latestBelt ? (
                        <span
                          className={`inline-flex items-center gap-1.5 text-sm font-medium ${
                            beltColors[latestBelt.rank] || "text-gray-500"
                          }`}
                        >
                          <span className="h-2.5 w-2.5 rounded-full border border-current bg-current" />
                          {latestBelt.rank.charAt(0).toUpperCase() +
                            latestBelt.rank.slice(1)}{" "}
                          ({latestBelt.discipline.toUpperCase()})
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400">No rank</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-600">
                        {student.email || "—"}
                      </div>
                      <div className="text-xs text-gray-400">
                        {student.phone || "—"}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {activeMembership ? (
                        <span className="inline-flex items-center rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
                          {activeMembership.membershipType.name}
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400">None</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {student._count.attendance} classes
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {student.familyGroup ? (
                        <span className="text-xs text-gray-500">
                          {student.familyGroup.name}
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
