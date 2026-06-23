"use client";

import { useState } from "react";
import { bookkeeperLogin } from "@/lib/actions/bookkeeper-auth";
import Link from "next/link";

export default function BookkeeperLoginPage() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const formData = new FormData(e.currentTarget);
      await bookkeeperLogin(formData);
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
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#c53030] text-xl font-bold text-white">
            M
          </span>
          <h1 className="mt-4 text-xl font-bold text-[#1a1a2e]">
            Bookkeeper Login
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Sign in to access financial reports
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#c53030] focus:outline-none focus:ring-1 focus:ring-[#c53030]"
              placeholder="bookkeeper@example.com"
            />
          </div>
          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-gray-700"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#c53030] focus:outline-none focus:ring-1 focus:ring-[#c53030]"
              placeholder="Enter your password"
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
          <Link
            href="/"
            className="text-sm text-gray-500 hover:text-[#c53030]"
          >
            Back to main site
          </Link>
        </div>
      </div>
    </div>
  );
}
