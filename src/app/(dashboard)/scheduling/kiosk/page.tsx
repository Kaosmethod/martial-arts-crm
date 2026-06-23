"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  getTodayClasses,
  getClassWithAttendance,
  recordAttendance,
} from "@/lib/actions/scheduling";
import { checkForDropInCharge, acknowledgeDropInCharge } from "@/lib/actions/drop-in-billing";
import { getSchoolBranding } from "@/lib/actions/school-branding";
import { quickCreateStudent, checkInWalkin } from "@/lib/actions/kiosk";
import { cn } from "@/lib/utils";
import { Search, ArrowLeft, WifiOff, Check, Clock, DollarSign } from "lucide-react";

type ClassSummary = Awaited<ReturnType<typeof getTodayClasses>>[number];
type ClassData = Awaited<ReturnType<typeof getClassWithAttendance>>;

const beltColors: Record<string, string> = {
  white: "text-gray-300",
  blue: "text-blue-500",
  purple: "text-purple-500",
  brown: "text-amber-700",
  black: "text-gray-900",
  red: "text-red-600",
};

const beltBg: Record<string, string> = {
  white: "bg-gray-100",
  blue: "bg-blue-100",
  purple: "bg-purple-100",
  brown: "bg-amber-100",
  black: "bg-gray-200",
  red: "bg-red-100",
};

function formatTime(d: Date) {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function getInitials(first: string, last: string) {
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

function StudentCard({
  student,
  attendance,
  onCheckIn,
  pending,
}: {
  student: NonNullable<ClassData>["students"][number];
  attendance: NonNullable<ClassData>["class"]["attendance"][number] | undefined;
  onCheckIn: () => void;
  pending: boolean;
}) {
  const latestBelt = student.beltHistory[0];
  const belt = latestBelt?.rank || "";
  const checkedIn = attendance?.status === "present";
  const checkedInAt = attendance?.checkInAt;

  return (
    <button
      onClick={onCheckIn}
      disabled={pending || checkedIn}
      className={cn(
        "flex items-center gap-4 rounded-2xl border-2 p-5 text-left transition-all",
        checkedIn
          ? "border-green-400 bg-green-50"
          : "border-[#e2e8f0] bg-white hover:border-[#c53030]/40 hover:shadow-md active:scale-[0.98]",
        "disabled:cursor-default",
      )}
    >
      <div
        className={cn(
          "flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-bold",
          checkedIn ? "bg-green-200 text-green-700" : belt ? beltBg[belt] : "bg-gray-100",
        )}
      >
        {checkedIn ? (
          <Check className="h-6 w-6" />
        ) : (
          <span className={belt ? beltColors[belt] : "text-gray-400"}>
            {getInitials(student.firstName, student.lastName)}
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-lg font-semibold text-[#1a1a2e] truncate">
          {student.firstName} {student.lastName}
        </p>
        {latestBelt && (
          <p className={cn("text-sm font-medium mt-0.5", beltColors[belt] || "text-gray-500")}>
            {latestBelt.rank.charAt(0).toUpperCase() + latestBelt.rank.slice(1)} ·{" "}
            {latestBelt.discipline.toUpperCase()}
          </p>
        )}
      </div>
      {checkedIn && checkedInAt && (
        <div className="flex items-center gap-1.5 text-sm text-green-600 shrink-0">
          <Clock className="h-4 w-4" />
          {formatTime(new Date(checkedInAt))}
        </div>
      )}
    </button>
  );
}

function ClassGrid({
  classes,
  onSelect,
}: {
  classes: ClassSummary[];
  onSelect: (c: ClassSummary) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-6">
      {classes.length === 0 && (
        <div className="col-span-full flex flex-col items-center justify-center py-20 text-gray-400">
          <p className="text-xl">No classes scheduled today</p>
        </div>
      )}
      {classes.map((cls) => {
        const totalPresent = cls.attendance.filter((a) => a.status === "present").length;
        return (
          <button
            key={cls.id}
            onClick={() => onSelect(cls)}
            className="flex flex-col items-start gap-3 rounded-2xl border-2 border-[#e2e8f0] bg-white p-6 text-left transition-all hover:border-[#c53030]/40 hover:shadow-md active:scale-[0.98]"
          >
            <div
              className="h-4 w-4 rounded-full"
              style={{ backgroundColor: cls.program.color || "#c53030" }}
            />
            <div>
              <p className="text-xl font-bold text-[#1a1a2e]">{cls.program.name}</p>
              <p className="text-base text-gray-500 mt-1">
                {formatTime(cls.date)} · {cls.instructor?.name || "No instructor"}
              </p>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-400 mt-auto">
              <Check className="h-4 w-4 text-green-500" />
              <span>{totalPresent} checked in</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export default function KioskPage() {
  const router = useRouter();
  const [classes, setClasses] = useState<ClassSummary[]>([]);
  const [selectedClass, setSelectedClass] = useState<ClassSummary | null>(null);
  const [classData, setClassData] = useState<ClassData>(null);
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [branding, setBranding] = useState<{ logoUrl?: string; primaryColor?: string; accentColor?: string } | null>(null);
  const [schoolName, setSchoolName] = useState("MAS");
  const [dropInCharge, setDropInCharge] = useState<{
    studentId: string;
    studentName: string;
    amount: number;
    reason: string;
    attendanceId?: string;
  } | null>(null);
  const [walkinOpen, setWalkinOpen] = useState(false);
  const [walkinForm, setWalkinForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
  });
  const [walkinPending, setWalkinPending] = useState(false);

  useEffect(() => {
    getTodayClasses().then(setClasses);
    getSchoolBranding().then((b) => {
      if (b) {
        setBranding({ logoUrl: b.logoUrl || undefined, primaryColor: b.primaryColor, accentColor: b.accentColor });
        if (b.faviconUrl) {
          const link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
          if (link) link.href = b.faviconUrl;
        }
      }
    });
  }, []);

  useEffect(() => {
    setIsOffline(!navigator.onLine);
    const handler = () => setIsOffline(!navigator.onLine);
    window.addEventListener("online", handler);
    window.addEventListener("offline", handler);
    return () => {
      window.removeEventListener("online", handler);
      window.removeEventListener("offline", handler);
    };
  }, []);

  async function handleSelectClass(cls: ClassSummary) {
    setSelectedClass(cls);
    const data = await getClassWithAttendance(cls.id);
    setClassData(data);
    setSearch("");
  }

  async function handleCheckIn(studentId: string) {
    if (!selectedClass) return;
    setPending(studentId);
    try {
      const attendance = await recordAttendance(selectedClass.id, studentId, "present");
      const data = await getClassWithAttendance(selectedClass.id);
      setClassData(data);

      const dropInResult = await checkForDropInCharge(studentId, selectedClass.id);
      if (dropInResult?.isDropIn) {
        const student = data?.students.find((s) => s.id === studentId);
        setDropInCharge({
          studentId,
          studentName: student ? `${student.firstName} ${student.lastName}` : "Student",
          amount: dropInResult.price,
          reason: dropInResult.reason,
          attendanceId: attendance?.id,
        });
      }
    } finally {
      setPending(null);
    }
  }

  async function handleAcknowledgeDropInCharge() {
    if (!dropInCharge || !selectedClass) return;
    try {
      await acknowledgeDropInCharge(
        dropInCharge.studentId,
        selectedClass.id,
        dropInCharge.attendanceId || "",
      );
    } catch {
      // Charge already exists or not needed
    }
    setDropInCharge(null);
  }

  async function handleWalkinSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedClass) return;
    setWalkinPending(true);
    try {
      const { firstName, lastName, phone, email } = walkinForm;
      const student = await quickCreateStudent({ firstName, lastName, phone, email: email || undefined });
      const result = await checkInWalkin(selectedClass.id, student.id);
      const data = await getClassWithAttendance(selectedClass.id);
      setClassData(data);
      if (result.dropInCharge?.isDropIn) {
        setDropInCharge({
          studentId: student.id,
          studentName: `${student.firstName} ${student.lastName}`,
          amount: result.dropInCharge.price,
          reason: result.dropInCharge.reason,
          attendanceId: result.attendance?.id,
        });
      }
      setWalkinOpen(false);
      setWalkinForm({ firstName: "", lastName: "", phone: "", email: "" });
    } finally {
      setWalkinPending(false);
    }
  }

  const filteredStudents = useMemo(() => {
    if (!classData) return [];
    const q = search.toLowerCase();
    return classData.students.filter(
      (s) =>
        s.firstName.toLowerCase().includes(q) ||
        s.lastName.toLowerCase().includes(q),
    );
  }, [classData, search]);

  if (selectedClass && classData) {
    const attendanceMap = new Map(
      classData.class.attendance.map((a) => [a.studentId, a]),
    );
    const checkedInStudents = filteredStudents.filter((s) =>
      attendanceMap.has(s.id) && attendanceMap.get(s.id)!.status === "present",
    );
    const notCheckedIn = filteredStudents.filter(
      (s) => !attendanceMap.has(s.id) || attendanceMap.get(s.id)!.status !== "present",
    );

    const showModal = dropInCharge !== null;

    return (
      <>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="mx-4 w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-full bg-amber-100 p-3">
                  <DollarSign className="h-8 w-8 text-amber-600" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[#1a1a2e]">Drop-In Charge</h2>
                  <p className="text-sm text-gray-500">{dropInCharge.studentName}</p>
                </div>
              </div>
              <p className="mb-2 text-sm text-gray-600">
                This class is not covered by an active membership. A drop-in fee of
                <strong className="text-[#1a1a2e]"> ${dropInCharge.amount.toFixed(2)}</strong> will be
                added to your account.
              </p>
              <p className="mb-6 text-xs text-gray-400">{dropInCharge.reason}</p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDropInCharge(null)}
                  className="flex-1 rounded-xl border border-[#e2e8f0] bg-white py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAcknowledgeDropInCharge}
                  className="flex-1 rounded-xl bg-[#c53030] py-3 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
                >
                  Acknowledge & Check In
                </button>
              </div>
            </div>
          </div>
        )}
        {walkinOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="mx-4 w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
              <h2 className="mb-6 text-xl font-bold text-[#1a1a2e]">Walk-in Student</h2>
              <form onSubmit={handleWalkinSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">First Name</label>
                  <input
                    type="text"
                    required
                    value={walkinForm.firstName}
                    onChange={(e) => setWalkinForm({ ...walkinForm, firstName: e.target.value })}
                    className="w-full rounded-xl border-2 border-[#e2e8f0] bg-white px-4 py-3 text-base outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                    placeholder="John"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Last Name</label>
                  <input
                    type="text"
                    required
                    value={walkinForm.lastName}
                    onChange={(e) => setWalkinForm({ ...walkinForm, lastName: e.target.value })}
                    className="w-full rounded-xl border-2 border-[#e2e8f0] bg-white px-4 py-3 text-base outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                    placeholder="Doe"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Phone</label>
                  <input
                    type="tel"
                    required
                    value={walkinForm.phone}
                    onChange={(e) => setWalkinForm({ ...walkinForm, phone: e.target.value })}
                    className="w-full rounded-xl border-2 border-[#e2e8f0] bg-white px-4 py-3 text-base outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                    placeholder="(555) 123-4567"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Email (optional)</label>
                  <input
                    type="email"
                    value={walkinForm.email}
                    onChange={(e) => setWalkinForm({ ...walkinForm, email: e.target.value })}
                    className="w-full rounded-xl border-2 border-[#e2e8f0] bg-white px-4 py-3 text-base outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                    placeholder="john@example.com"
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setWalkinOpen(false);
                      setWalkinForm({ firstName: "", lastName: "", phone: "", email: "" });
                    }}
                    className="flex-1 rounded-xl border border-[#e2e8f0] bg-white py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={walkinPending}
                    className="flex-1 rounded-xl bg-[#c53030] py-3 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
                  >
                    {walkinPending ? "Checking in..." : "Check In"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        <div className="min-h-screen bg-gray-50">
        <header className="sticky top-0 z-10 border-b border-[#e2e8f0] bg-white px-6 py-4">
          <div className="mx-auto flex max-w-6xl items-center gap-4">
            <button
              onClick={() => {
                setSelectedClass(null);
                setClassData(null);
              }}
              className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] px-4 py-3 text-base font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              <ArrowLeft className="h-5 w-5" /> Back
            </button>
            <div className="flex items-center gap-2 flex-1">
              {branding?.logoUrl && <img src={branding.logoUrl} alt="" className="h-8 w-8 rounded" />}
              <div>
                <h1 className="text-xl font-bold text-[#1a1a2e]">
                  {selectedClass.program.name}
                </h1>
              <p className="text-sm text-gray-500">
                {formatTime(selectedClass.date)} ·{" "}
                {selectedClass.instructor?.name || "No instructor"}
              </p>
            </div>
            </div>
            {isOffline && (
              <span className="flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 text-sm font-medium text-amber-700">
                <WifiOff className="h-4 w-4" /> Offline Mode
              </span>
            )}
          </div>
        </header>

        <div className="mx-auto max-w-6xl p-6">
          <div className="relative mb-6">
            <Search className="absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              placeholder="Search students..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border-2 border-[#e2e8f0] bg-white py-4 pl-12 pr-36 text-lg outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
              autoFocus
            />
            <button
              onClick={() => setWalkinOpen(true)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
            >
              Walk-in
            </button>
          </div>

          <div className="space-y-3">
            {notCheckedIn.map((student) => (
              <StudentCard
                key={student.id}
                student={student}
                attendance={attendanceMap.get(student.id)}
                onCheckIn={() => handleCheckIn(student.id)}
                pending={pending === student.id}
              />
            ))}
            {checkedInStudents.length > 0 && (
              <>
                <div className="flex items-center gap-2 pt-4 pb-2">
                  <Check className="h-5 w-5 text-green-500" />
                  <span className="text-lg font-semibold text-green-700">
                    Checked In ({checkedInStudents.length})
                  </span>
                </div>
                {checkedInStudents.map((student) => (
                  <StudentCard
                    key={student.id}
                    student={student}
                    attendance={attendanceMap.get(student.id)}
                    onCheckIn={() => {}}
                    pending={false}
                  />
                ))}
              </>
            )}
          </div>
        </div>
      </div>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-[#e2e8f0] bg-white px-6 py-5">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              {branding?.logoUrl && <img src={branding.logoUrl} alt="" className="h-10 w-10 rounded-lg" />}
              <div>
                <h1 className="text-2xl font-bold text-[#1a1a2e]">
                  {branding?.logoUrl ? "" : "MAS "}Kiosk Check-In
                </h1>
                <p className="mt-1 text-base text-gray-500">
                  Tap a class to start check-in
                </p>
              </div>
            </div>
          </div>
          {isOffline && (
            <span className="flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 text-sm font-medium text-amber-700">
              <WifiOff className="h-4 w-4" /> Offline Mode - will sync when connected
            </span>
          )}
        </div>
      </header>
      <ClassGrid classes={classes} onSelect={handleSelectClass} />
    </div>
  );
}
