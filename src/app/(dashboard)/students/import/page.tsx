"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  Upload,
  FileSpreadsheet,
  Check,
  X,
  ArrowLeft,
} from "lucide-react";
import { downloadCsvTemplate, parseStudentCsv, type CsvStudentRow } from "@/lib/csv";
import { importStudents } from "@/lib/actions/import";

type Stage = "idle" | "preview" | "importing" | "done";

export default function ImportStudentsPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [rows, setRows] = useState<CsvStudentRow[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [result, setResult] = useState<{ success: number; errors: string[] } | null>(null);

  async function handleDownload() {
    const csv = downloadCsvTemplate();
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "student-import-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const { data, errors } = parseStudentCsv(text);
      setRows(data);
      setParseErrors(errors);
      setStage(data.length > 0 ? "preview" : "idle");
    };
    reader.readAsText(file);
  }

  async function handleImport() {
    setStage("importing");
    const res = await importStudents(rows);
    setResult(res);
    setStage("done");
  }

  function handleReset() {
    setStage("idle");
    setRows([]);
    setParseErrors([]);
    setResult(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <button
          type="button"
          onClick={() => router.push("/students")}
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#c53030]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Students
        </button>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-[#1a1a2e]">Import Students</h1>
        <p className="mt-1 text-sm text-gray-500">
          Bulk import students from a CSV file. The file must include at least{" "}
          <strong>firstName</strong> and <strong>lastName</strong> columns.
          Optional columns include email, phone, dateOfBirth, emergencyContact,
          emergencyPhone, medicalFlags, notes, rank, discipline, and joinDate.
          If <strong>rank</strong> and <strong>discipline</strong> are provided,
          an initial belt promotion will be created for each student.
        </p>
      </div>

      {stage === "done" && result ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#e2e8f0] bg-white p-8">
            <div className="flex flex-col items-center text-center">
              {result.errors.length === 0 ? (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                  <Check className="h-8 w-8 text-green-600" />
                </div>
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-yellow-100">
                  <FileSpreadsheet className="h-8 w-8 text-yellow-600" />
                </div>
              )}
              <h2 className="mt-4 text-xl font-semibold text-[#1a1a2e]">
                Import Complete
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {result.success} student{result.success !== 1 ? "s" : ""} imported successfully
                {result.errors.length > 0 &&
                  `, ${result.errors.length} error${result.errors.length !== 1 ? "s" : ""}`}
                .
              </p>
            </div>

            {result.errors.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-red-700">Errors</h3>
                <ul className="mt-2 space-y-1">
                  {result.errors.map((err, i) => (
                    <li key={i} className="rounded bg-red-50 px-3 py-2 text-sm text-red-600">
                      {err}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => router.push("/students")}
                className="rounded-lg bg-[#c53030] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
              >
                View Students
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-lg border border-[#e2e8f0] px-6 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                Import Another File
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Download Template */}
          <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#1a1a2e]">Step 1: Download Template</h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  Get a pre-formatted CSV template with the correct columns.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownload}
                className="flex items-center gap-2 rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                <Download className="h-4 w-4" />
                Download Template
              </button>
            </div>
          </div>

          {/* Upload */}
          <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1a1a2e]">Step 2: Upload CSV</h2>
            <p className="mt-0.5 text-xs text-gray-500">
              Select a .csv file with your student data.
            </p>

            <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#e2e8f0] bg-gray-50 py-10 transition-colors hover:border-[#c53030] hover:bg-red-50/30">
              <Upload className="mb-2 h-8 w-8 text-gray-400" />
              <span className="text-sm font-medium text-gray-600">
                Click to choose a CSV file
              </span>
              <span className="mt-1 text-xs text-gray-400">.csv files only</span>
              <input
                ref={inputRef}
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          {/* Parse Errors */}
          {parseErrors.length > 0 && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <div className="flex items-start gap-3">
                <X className="mt-0.5 h-5 w-5 text-red-500" />
                <div>
                  <h3 className="text-sm font-semibold text-red-800">
                    {parseErrors.length} parse error{parseErrors.length !== 1 ? "s" : ""}
                  </h3>
                  <ul className="mt-2 space-y-1">
                    {parseErrors.map((err, i) => (
                      <li key={i} className="text-sm text-red-600">
                        {err}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Preview */}
          {stage === "preview" && rows.length > 0 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[#1a1a2e]">
                      Preview ({rows.length} student{rows.length !== 1 ? "s" : ""})
                    </h2>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Review the data before importing. Only valid rows are shown.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleImport}
                    className="flex items-center gap-2 rounded-lg bg-[#c53030] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
                  >
                    <Upload className="h-4 w-4" />
                    Import {rows.length} Student{rows.length !== 1 ? "s" : ""}
                  </button>
                </div>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#e2e8f0] bg-gray-50 text-xs font-medium uppercase tracking-wider text-gray-500">
                        <th className="px-4 py-2">Name</th>
                        <th className="px-4 py-2">Email</th>
                        <th className="px-4 py-2">Phone</th>
                        <th className="px-4 py-2">Rank</th>
                        <th className="px-4 py-2">Discipline</th>
                        <th className="px-4 py-2">Join Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e2e8f0]">
                      {rows.slice(0, 50).map((row, i) => (
                        <tr key={i} className="hover:bg-gray-50">
                          <td className="px-4 py-2 font-medium text-[#1a1a2e]">
                            {row.firstName} {row.lastName}
                          </td>
                          <td className="px-4 py-2 text-gray-600">
                            {row.email || "—"}
                          </td>
                          <td className="px-4 py-2 text-gray-600">
                            {row.phone || "—"}
                          </td>
                          <td className="px-4 py-2 text-gray-600">
                            {row.rank ? (
                              <span className="capitalize">{row.rank}</span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-4 py-2 text-gray-600">
                            {row.discipline
                              ? row.discipline.toUpperCase()
                              : "—"}
                          </td>
                          <td className="px-4 py-2 text-gray-600">
                            {row.joinDate || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {rows.length > 50 && (
                    <p className="mt-2 text-center text-xs text-gray-400">
                      Showing first 50 of {rows.length} rows.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-lg border border-[#e2e8f0] px-6 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
