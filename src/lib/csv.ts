export interface CsvStudentRow {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  emergencyContact: string;
  emergencyPhone: string;
  medicalFlags: string;
  notes: string;
  rank: string;
  discipline: string;
  joinDate: string;
}

export function downloadCsvTemplate(): string {
  const headers = [
    "firstName", "lastName", "email", "phone", "dateOfBirth",
    "emergencyContact", "emergencyPhone", "medicalFlags", "notes",
    "rank", "discipline", "joinDate",
  ];

  const escape = (val: string) => {
    if (val.includes(",") || val.includes('"') || val.includes("\n")) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };

  const example: Record<string, string> = {
    firstName: "John", lastName: "Doe", email: "john@example.com",
    phone: "555-0100", dateOfBirth: "2010-01-15",
    emergencyContact: "Jane Doe", emergencyPhone: "555-0101",
    medicalFlags: "asthma, allergies", notes: "Allergic to penicillin",
    rank: "white", discipline: "bjj", joinDate: "2024-01-01",
  };

  return headers.join(",") + "\n" + headers.map((h) => escape(example[h])).join(",") + "\n";
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') { current += '"'; i++; }
        else { inQuotes = false; }
      } else { current += char; }
    } else {
      if (char === '"') { inQuotes = true; }
      else if (char === ",") { result.push(current); current = ""; }
      else { current += char; }
    }
  }
  result.push(current);
  return result;
}

export function parseStudentCsv(csvContent: string): { data: CsvStudentRow[]; errors: string[] } {
  const lines = csvContent.trim().split("\n");
  if (lines.length < 2) {
    return { data: [], errors: ["CSV must have a header row and at least one data row"] };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.trim());
  const errors: string[] = [];
  const data: CsvStudentRow[] = [];
  const requiredFields = ["firstName", "lastName"];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const values = parseCsvLine(line);
    const row: Record<string, string> = {};
    headers.forEach((header, idx) => { row[header] = (values[idx] || "").trim(); });

    const missing = requiredFields.filter((f) => !row[f]);
    if (missing.length > 0) {
      errors.push(`Row ${i + 1}: missing required fields: ${missing.join(", ")}`);
      continue;
    }
    data.push(row as unknown as CsvStudentRow);
  }

  return { data, errors };
}
