"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("demo");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError("Invalid credentials");
      setLoading(false);
    } else {
      router.push("/");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f5f5]">
      <div className="w-full max-w-sm space-y-6 rounded-xl border border-[#e5e7eb] bg-white p-8 shadow-sm">
        <div className="text-center">
          <img src="/logo.svg" alt="MAS" className="mx-auto h-14 w-14" />
          <h1 className="mt-4 text-xl font-semibold text-[#1a1a1a]">MAS</h1>
          <p className="mt-1 text-sm text-gray-500">Sign in to your dojo</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-sm text-[#1a1a1a] placeholder-gray-400 focus:border-[#d4af37] focus:outline-none focus:ring-1 focus:ring-[#d4af37]"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-sm text-[#1a1a1a] placeholder-gray-400 focus:border-[#d4af37] focus:outline-none focus:ring-1 focus:ring-[#d4af37]"
              required
            />
          </div>

          {error && (
            <p className="text-sm text-red-500">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#1a1a1a] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#333] disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="border-t border-[#e5e7eb] pt-4 text-center">
          <a href="/employee/login" className="text-xs text-gray-400 hover:text-[#d4af37]">Employee Access</a>
        </div>

        <p className="text-center text-xs text-gray-400">
          Demo: any email + password &quot;demo&quot;
        </p>
      </div>
    </div>
  );
}
