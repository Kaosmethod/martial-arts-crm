import { cookies } from "next/headers";

const SUDO_COOKIE = "sudo_token";

interface SudoContext {
  schoolId: string;
  ghostUserId: string;
  employeeId: string;
  employeeName: string;
  employeeEmail: string;
}

export async function getSudoContext(): Promise<SudoContext | null> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(SUDO_COOKIE);
  if (!cookie) return null;

  try {
    const data = JSON.parse(Buffer.from(cookie.value, "base64").toString());
    if (!data.schoolId || !data.employeeId) return null;
    // Check expiry (1 hour)
    if (Date.now() - data.ts > 60 * 60 * 1000) return null;
    return data as SudoContext;
  } catch {
    return null;
  }
}

export async function clearSudoContext() {
  const cookieStore = await cookies();
  cookieStore.delete(SUDO_COOKIE);
}
