"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getOnboardingStatus, saveBrandingStep, saveBeltsStep, getDisciplinesWithBelts, generateCurriculumForDiscipline, saveProgramsStep, completeOnboarding } from "@/lib/actions/onboarding";
import { Check, ChevronLeft, ChevronRight, Upload, GripVertical, ArrowUp, ArrowDown, Plus, Trash2 } from "lucide-react";

const STEPS = ["Branding", "Belt Ranks", "Curriculum", "Programs & Schedule", "Done"];

const DISCIPLINES = [
  { value: "bjj", label: "BJJ" },
  { value: "karate", label: "Karate" },
  { value: "muay-thai", label: "Muay Thai" },
  { value: "tkd", label: "TKD" },
  { value: "judo", label: "Judo" },
];

const DEFAULT_BELTS: Record<string, Array<{ name: string; color: string }>> = {
  bjj: [
    { name: "White", color: "#ffffff" },
    { name: "Blue", color: "#0066cc" },
    { name: "Purple", color: "#800080" },
    { name: "Brown", color: "#8B4513" },
    { name: "Black", color: "#000000" },
  ],
  karate: [
    { name: "White", color: "#ffffff" },
    { name: "Yellow", color: "#ffd700" },
    { name: "Orange", color: "#ff8c00" },
    { name: "Green", color: "#228B22" },
    { name: "Blue", color: "#0066cc" },
    { name: "Brown", color: "#8B4513" },
    { name: "Black", color: "#000000" },
  ],
  "muay-thai": [
    { name: "White", color: "#ffffff" },
    { name: "Yellow", color: "#ffd700" },
    { name: "Orange", color: "#ff8c00" },
    { name: "Blue", color: "#0066cc" },
    { name: "Brown", color: "#8B4513" },
    { name: "Black", color: "#000000" },
  ],
  tkd: [
    { name: "White", color: "#ffffff" },
    { name: "Yellow", color: "#ffd700" },
    { name: "Orange", color: "#ff8c00" },
    { name: "Green", color: "#228B22" },
    { name: "Blue", color: "#0066cc" },
    { name: "Brown", color: "#8B4513" },
    { name: "Red", color: "#dc2626" },
    { name: "Black", color: "#000000" },
  ],
  judo: [
    { name: "White", color: "#ffffff" },
    { name: "Yellow", color: "#ffd700" },
    { name: "Orange", color: "#ff8c00" },
    { name: "Green", color: "#228B22" },
    { name: "Blue", color: "#0066cc" },
    { name: "Brown", color: "#8B4513" },
    { name: "Black", color: "#000000" },
  ],
};

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const DEFAULT_PRIMARY = "#1a1a2e";
const DEFAULT_ACCENT = "#d4af37";

type BeltEntry = {
  id: string;
  discipline: string;
  name: string;
  color: string;
};

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<Awaited<ReturnType<typeof getOnboardingStatus>> | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getOnboardingStatus().then((s) => {
      setStatus(s);
      if (s.completed) router.replace("/");
      else setLoading(false);
    });
  }, [router]);

  async function handleNext(saveFn?: () => Promise<void>) {
    if (saveFn) {
      setSaving(true);
      setError("");
      try {
        await saveFn();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong");
        setSaving(false);
        return;
      }
      setSaving(false);
    }
    if (step < STEPS.length - 1) setStep(step + 1);
  }

  // Step 1: Branding
  const [schoolName, setSchoolName] = useState("");
  const [logoDataUrl, setLogoDataUrl] = useState("");
  const [primaryColor, setPrimaryColor] = useState(DEFAULT_PRIMARY);
  const [accentColor, setAccentColor] = useState(DEFAULT_ACCENT);

  useEffect(() => {
    if (status) {
      setSchoolName(status.schoolName);
    }
  }, [status]);

  function handleLogoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setLogoDataUrl(ev.target?.result as string);
    reader.readAsDataURL(file);
  }

  async function saveBranding() {
    await saveBrandingStep({
      logoUrl: logoDataUrl || undefined,
      schoolName: schoolName || undefined,
      primaryColor,
      accentColor,
    });
  }

  // Step 2: Belt Ranks
  const [selectedDisciplines, setSelectedDisciplines] = useState<string[]>([]);
  const [beltEntries, setBeltEntries] = useState<BeltEntry[]>([]);
  let beltIdCounter = 0;

  function toggleDiscipline(d: string) {
    setSelectedDisciplines((prev) => {
      if (prev.includes(d)) {
        setBeltEntries((b) => b.filter((be) => be.discipline !== d));
        return prev.filter((x) => x !== d);
      }
      const defaults = DEFAULT_BELTS[d] || [];
      const newBelts: BeltEntry[] = defaults.map((bd, i) => ({
        id: `new_${d}_${i}`,
        discipline: d,
        name: bd.name,
        color: bd.color,
      }));
      setBeltEntries((b) => [...b, ...newBelts]);
      return [...prev, d];
    });
  }

  function updateBelt(id: string, field: "name" | "color", value: string) {
    setBeltEntries((prev) => prev.map((b) => (b.id === id ? { ...b, [field]: value } : b)));
  }

  function addBelt(discipline: string) {
    setBeltEntries((prev) => [
      ...prev,
      { id: `new_${Date.now()}`, discipline, name: "", color: "#ffffff" },
    ]);
  }

  function removeBelt(id: string) {
    setBeltEntries((prev) => prev.filter((b) => b.id !== id));
  }

  function moveBelt(id: string, dir: -1 | 1) {
    setBeltEntries((prev) => {
      const idx = prev.findIndex((b) => b.id === id);
      if (idx === -1) return prev;
      const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= prev.length || prev[idx].discipline !== prev[newIdx].discipline) return prev;
      const arr = [...prev];
      [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
      return arr;
    });
  }

  async function saveBelts() {
    const belts = beltEntries
      .filter((b) => b.name.trim())
      .map((b, i) => ({
        discipline: b.discipline,
        name: b.name,
        color: b.color,
        sortOrder: i,
      }));
    await saveBeltsStep({ disciplines: selectedDisciplines, belts });
  }

  // Step 3: Curriculum
  const [disciplinesWithBelts, setDisciplinesWithBelts] = useState<string[]>([]);
  const [generating, setGenerating] = useState<string | null>(null);
  const [generatedCount, setGeneratedCount] = useState<Record<string, number>>({});

  useEffect(() => {
    if (step === 2) {
      getDisciplinesWithBelts().then(setDisciplinesWithBelts);
    }
  }, [step]);

  async function handleGenerate(discipline: string) {
    setGenerating(discipline);
    try {
      const result = await generateCurriculumForDiscipline(discipline);
      setGeneratedCount((prev) => ({ ...prev, [discipline]: result.created }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate curriculum");
    } finally {
      setGenerating(null);
    }
  }

  // Step 4: Programs & Schedule
  const [programs, setPrograms] = useState<
    Array<{
      id: string;
      name: string;
      description: string;
      color: string;
      classTemplates: Array<{ dayOfWeek: number; startTime: string; endTime: string; id: string }>;
    }>
  >([]);

  function addProgram() {
    setPrograms((prev) => [
      ...prev,
      {
        id: `prog_${Date.now()}`,
        name: "",
        description: "",
        color: "#1a1a2e",
        classTemplates: [],
      },
    ]);
  }

  function updateProgram(id: string, field: string, value: string) {
    setPrograms((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  }

  function removeProgram(id: string) {
    setPrograms((prev) => prev.filter((p) => p.id !== id));
  }

  function addClassTemplate(programId: string) {
    setPrograms((prev) =>
      prev.map((p) =>
        p.id === programId
          ? { ...p, classTemplates: [...p.classTemplates, { id: `ct_${Date.now()}`, dayOfWeek: 1, startTime: "09:00", endTime: "10:00" }] }
          : p
      )
    );
  }

  function updateClassTemplate(programId: string, ctId: string, field: string, value: string | number) {
    setPrograms((prev) =>
      prev.map((p) =>
        p.id === programId
          ? {
              ...p,
              classTemplates: p.classTemplates.map((ct) =>
                ct.id === ctId ? { ...ct, [field]: value } : ct
              ),
            }
          : p
      )
    );
  }

  function removeClassTemplate(programId: string, ctId: string) {
    setPrograms((prev) =>
      prev.map((p) =>
        p.id === programId
          ? { ...p, classTemplates: p.classTemplates.filter((ct) => ct.id !== ctId) }
          : p
      )
    );
  }

  async function savePrograms() {
    const validPrograms = programs.filter((p) => p.name.trim());
    await saveProgramsStep({
      programs: validPrograms.map((p) => ({
        name: p.name,
        description: p.description || undefined,
        color: p.color || undefined,
        classTemplates: p.classTemplates.map((ct) => ({
          dayOfWeek: ct.dayOfWeek,
          startTime: ct.startTime,
          endTime: ct.endTime,
        })),
      })),
    });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-sm text-gray-400">Loading...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* Step indicator */}
      <div className="flex items-center justify-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                i < step
                  ? "bg-[#d4af37] text-white"
                  : i === step
                    ? "border-2 border-[#d4af37] text-[#d4af37]"
                    : "border-2 border-gray-200 text-gray-400"
              }`}
            >
              {i < step ? <Check className="h-4 w-4" /> : i + 1}
            </div>
            <span className={`hidden text-sm sm:inline ${i === step ? "font-medium text-[#1a1a2e]" : "text-gray-400"}`}>
              {s}
            </span>
            {i < STEPS.length - 1 && <div className="h-px w-8 bg-gray-200" />}
          </div>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">{error}</div>
      )}

      {/* Step 1: Branding */}
      {step === 0 && (
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-8">
          <h2 className="text-xl font-bold text-[#1a1a2e]">Brand Your School</h2>
          <p className="mt-1 text-sm text-gray-500">Set up your school identity.</p>

          <div className="mt-6 space-y-5">
            <div>
              <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">School Name</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#d4af37]"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Logo</label>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
                >
                  <Upload className="h-4 w-4" /> Upload Logo
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoFile}
                />
                {logoDataUrl && (
                  <div className="relative">
                    <img src={logoDataUrl} alt="Logo preview" className="h-12 w-12 rounded-lg object-contain border border-[#e2e8f0]" />
                    <button
                      onClick={() => setLogoDataUrl("")}
                      className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white text-xs"
                    >
                      x
                    </button>
                  </div>
                )}
                {!logoDataUrl && (
                  <span className="text-xs text-gray-400">
                    PNG, JPG or SVG. Will be stored as data URL.
                  </span>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Primary Color</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="flex-1 rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#d4af37]"
                  />
                  <div className="h-9 w-9 shrink-0 rounded-lg border border-[#e2e8f0]" style={{ backgroundColor: primaryColor }} />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Accent Color</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="flex-1 rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#d4af37]"
                  />
                  <div className="h-9 w-9 shrink-0 rounded-lg border border-[#e2e8f0]" style={{ backgroundColor: accentColor }} />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex items-center justify-between">
            <button onClick={() => handleNext()} className="text-sm text-gray-400 hover:text-gray-600 underline">
              Skip this step
            </button>
            <button
              onClick={() => handleNext(saveBranding)}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-[#d4af37] px-5 py-2 text-sm font-medium text-white hover:bg-[#b8942e] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Next"} <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Belt Ranks */}
      {step === 1 && (
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-8">
          <h2 className="text-xl font-bold text-[#1a1a2e]">Configure Belt Ranks</h2>
          <p className="mt-1 text-sm text-gray-500">Select the disciplines you teach and configure their rank structure.</p>

          <div className="mt-6 space-y-6">
            <div>
              <label className="mb-2 block text-sm font-medium text-[#1a1a2e]">What disciplines do you teach?</label>
              <div className="flex flex-wrap gap-3">
                {DISCIPLINES.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => toggleDiscipline(d.value)}
                    className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                      selectedDisciplines.includes(d.value)
                        ? "border-[#d4af37] bg-[#d4af37]/10 text-[#d4af37]"
                        : "border-[#e2e8f0] text-gray-600 hover:border-gray-300"
                    }`}
                  >
                    {selectedDisciplines.includes(d.value) && <Check className="mr-1 inline h-3.5 w-3.5" />}
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {selectedDisciplines.map((disc) => {
              const discBelts = beltEntries.filter((b) => b.discipline === disc);
              return (
                <div key={disc} className="rounded-lg border border-[#e2e8f0] p-4">
                  <h3 className="text-sm font-semibold text-[#1a1a2e] capitalize mb-3">
                    {DISCIPLINES.find((d) => d.value === disc)?.label || disc} Ranks
                  </h3>
                  <div className="space-y-2">
                    {discBelts.map((belt, i) => (
                      <div key={belt.id} className="flex items-center gap-2 rounded-lg border border-[#e2e8f0] bg-white px-3 py-2">
                        <GripVertical className="h-4 w-4 shrink-0 text-gray-300" />
                        <div
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-bold"
                          style={{ borderColor: belt.color, color: belt.color, backgroundColor: belt.color === "#ffffff" ? "#f3f4f6" : undefined }}
                        >
                          {belt.name ? belt.name[0] : "?"}
                        </div>
                        <input
                          type="text"
                          value={belt.name}
                          onChange={(e) => updateBelt(belt.id, "name", e.target.value)}
                          placeholder="Rank name"
                          className="flex-1 rounded border border-[#e2e8f0] px-2 py-1 text-sm outline-none focus:border-[#d4af37]"
                        />
                        <input
                          type="color"
                          value={belt.color}
                          onChange={(e) => updateBelt(belt.id, "color", e.target.value)}
                          className="h-7 w-7 cursor-pointer rounded border border-[#e2e8f0]"
                        />
                        <button
                          onClick={() => moveBelt(belt.id, -1)}
                          disabled={i === 0}
                          className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => moveBelt(belt.id, 1)}
                          disabled={i === discBelts.length - 1}
                          className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => removeBelt(belt.id)}
                          className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => addBelt(disc)}
                    className="mt-2 flex items-center gap-1 text-xs text-[#d4af37] hover:text-[#b8942e]"
                  >
                    <Plus className="h-3 w-3" /> Add rank
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex items-center justify-between">
            <button onClick={() => handleNext()} className="text-sm text-gray-400 hover:text-gray-600 underline">
              Skip this step
            </button>
            <button
              onClick={() => handleNext(saveBelts)}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-[#d4af37] px-5 py-2 text-sm font-medium text-white hover:bg-[#b8942e] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Next"} <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Curriculum */}
      {step === 2 && (
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-8">
          <h2 className="text-xl font-bold text-[#1a1a2e]">Auto-Generate Curriculum</h2>
          <p className="mt-1 text-sm text-gray-500">Generate curriculum items from standard templates for each discipline.</p>

          {disciplinesWithBelts.length === 0 ? (
            <div className="mt-6 rounded-lg border border-dashed border-[#e2e8f0] p-8 text-center">
              <p className="text-sm text-gray-500">No belts configured yet. Go back and set up belt ranks first, or skip this step.</p>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {disciplinesWithBelts.map((d) => {
                const label = DISCIPLINES.find((x) => x.value === d)?.label || d;
                const generated = generatedCount[d];
                return (
                  <div key={d} className="flex items-center justify-between rounded-lg border border-[#e2e8f0] p-4">
                    <div>
                      <p className="text-sm font-medium text-[#1a1a2e] capitalize">{label}</p>
                      {generated !== undefined && (
                        <p className="text-xs text-green-600">{generated} curriculum items created</p>
                      )}
                    </div>
                    <button
                      onClick={() => handleGenerate(d)}
                      disabled={generating === d || generated !== undefined}
                      className="rounded-lg bg-[#d4af37] px-4 py-2 text-sm font-medium text-white hover:bg-[#b8942e] disabled:opacity-50"
                    >
                      {generating === d ? "Generating..." : generated !== undefined ? "Done" : "Generate"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-8 flex items-center justify-between">
            <button onClick={() => handleNext()} className="text-sm text-gray-400 hover:text-gray-600 underline">
              Skip this step
            </button>
            <button
              onClick={() => handleNext()}
              className="flex items-center gap-2 rounded-lg bg-[#d4af37] px-5 py-2 text-sm font-medium text-white hover:bg-[#b8942e]"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Programs & Schedule */}
      {step === 3 && (
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-8">
          <h2 className="text-xl font-bold text-[#1a1a2e]">Programs & Schedule</h2>
          <p className="mt-1 text-sm text-gray-500">Create programs and their class schedules.</p>

          <div className="mt-6 space-y-6">
            {programs.map((p, pi) => (
              <div key={p.id} className="rounded-lg border border-[#e2e8f0] p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-[#1a1a2e]">Program {pi + 1}</h3>
                  <button onClick={() => removeProgram(p.id)} className="text-xs text-red-500 hover:text-red-700">
                    Remove
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={p.name}
                    onChange={(e) => updateProgram(p.id, "name", e.target.value)}
                    placeholder="Program name (e.g. Adult BJJ Gi)"
                    className="rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#d4af37]"
                  />
                  <input
                    type="text"
                    value={p.description}
                    onChange={(e) => updateProgram(p.id, "description", e.target.value)}
                    placeholder="Description (optional)"
                    className="rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#d4af37]"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={p.color}
                      onChange={(e) => updateProgram(p.id, "color", e.target.value)}
                      className="h-9 w-9 cursor-pointer rounded border border-[#e2e8f0]"
                    />
                    <span className="text-xs text-gray-400">Calendar color</span>
                  </div>
                </div>

                {p.classTemplates.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-xs font-medium text-gray-500">Class Times</p>
                    {p.classTemplates.map((ct) => (
                      <div key={ct.id} className="flex items-center gap-2">
                        <select
                          value={ct.dayOfWeek}
                          onChange={(e) => updateClassTemplate(p.id, ct.id, "dayOfWeek", Number(e.target.value))}
                          className="rounded-lg border border-[#e2e8f0] px-2 py-1.5 text-xs outline-none focus:border-[#d4af37]"
                        >
                          {DAYS.map((day, i) => (
                            <option key={day} value={i}>{day}</option>
                          ))}
                        </select>
                        <input
                          type="time"
                          value={ct.startTime}
                          onChange={(e) => updateClassTemplate(p.id, ct.id, "startTime", e.target.value)}
                          className="rounded-lg border border-[#e2e8f0] px-2 py-1.5 text-xs outline-none focus:border-[#d4af37]"
                        />
                        <span className="text-xs text-gray-400">to</span>
                        <input
                          type="time"
                          value={ct.endTime}
                          onChange={(e) => updateClassTemplate(p.id, ct.id, "endTime", e.target.value)}
                          className="rounded-lg border border-[#e2e8f0] px-2 py-1.5 text-xs outline-none focus:border-[#d4af37]"
                        />
                        <button
                          onClick={() => removeClassTemplate(p.id, ct.id)}
                          className="rounded p-1 text-gray-400 hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => addClassTemplate(p.id)}
                  className="mt-3 flex items-center gap-1 text-xs text-[#d4af37] hover:text-[#b8942e]"
                >
                  <Plus className="h-3 w-3" /> Add class time
                </button>
              </div>
            ))}

            <button
              type="button"
              onClick={addProgram}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#e2e8f0] py-4 text-sm text-gray-500 hover:border-gray-300 hover:text-gray-700"
            >
              <Plus className="h-4 w-4" /> Add Program
            </button>
          </div>

          <div className="mt-8 flex items-center justify-between">
            <button onClick={() => handleNext()} className="text-sm text-gray-400 hover:text-gray-600 underline">
              Skip this step
            </button>
            <button
              onClick={() => handleNext(savePrograms)}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-[#d4af37] px-5 py-2 text-sm font-medium text-white hover:bg-[#b8942e] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Next"} <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Done */}
      {step === 4 && (
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
            <Check className="h-8 w-8 text-green-600" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-[#1a1a2e]">You're All Set!</h2>
          <p className="mt-2 text-sm text-gray-500 max-w-md mx-auto">
            Your school is configured and ready to go. You can always change these settings later from the dashboard.
          </p>

          <div className="mt-6 mx-auto max-w-sm space-y-2 text-left">
            {[
              { label: "Branding", done: true },
              { label: "Belt Ranks", done: selectedDisciplines.length > 0 },
              { label: "Curriculum", done: Object.keys(generatedCount).length > 0 },
              { label: "Programs", done: programs.some((p) => p.name.trim()) },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-3 rounded-lg border border-[#e2e8f0] px-4 py-3">
                <div
                  className={`flex h-6 w-6 items-center justify-center rounded-full ${
                    item.done ? "bg-green-100 text-green-600" : "bg-gray-100 text-gray-400"
                  }`}
                >
                  {item.done ? <Check className="h-3.5 w-3.5" /> : <span className="text-xs">-</span>}
                </div>
                <span className={`text-sm ${item.done ? "text-[#1a1a2e]" : "text-gray-400"}`}>{item.label}</span>
              </div>
            ))}
          </div>

          <button
            onClick={() => {
              setSaving(true);
              completeOnboarding().catch(() => setSaving(false));
            }}
            disabled={saving}
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[#d4af37] px-6 py-3 text-sm font-medium text-white hover:bg-[#b8942e] disabled:opacity-50"
          >
            {saving ? "Finalizing..." : "Go to Dashboard"} <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
