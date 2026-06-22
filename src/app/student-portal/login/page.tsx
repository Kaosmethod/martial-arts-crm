"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { studentLogin } from "@/lib/actions/student-portal";
import Link from "next/link";

export default function StudentLoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const formData = new FormData(e.currentTarget);
      await studentLogin(formData);
      router.push("/student-portal/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="w-full max-w-sm rounded-xl border border-[#e2e8f0] bg-white p-8">
        <div className="mb-6 text-center">
          <img src="/logo.svg" alt="MAS" className="mx-auto h-10 w-10" />
          <h1 className="mt-3 text-xl font-bold text-[#1a1a2e]">Student Portal</h1>
          <p className="mt-1 text-sm text-gray-500">Enter your email to sign in</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#c53030] focus:outline-none focus:ring-1 focus:ring-[#c53030]"
              placeholder="student@example.com"
            />
          </div>
          <div>
            <label htmlFor="phoneLast4" className="block text-sm font-medium text-gray-700">
              Phone (last 4 digits) <span className="text-gray-400">optional</span>
            </label>
            <input
              id="phoneLast4"
              name="phoneLast4"
              type="text"
              maxLength={4}
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#c53030] focus:outline-none focus:ring-1 focus:ring-[#c53030]"
              placeholder="1234"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#c53030] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#a42828] disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
        <div className="mt-6 text-center">
          <Link href="/" className="text-sm text-gray-500 hover:text-[#c53030]">
            Back to main site
          </Link>
        </div>
      </div>
    </div>
  );
}
