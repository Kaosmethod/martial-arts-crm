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
    <div className="flex min-h-screen items-center justify-center bg-[#0f0f1a]">
      <div className="w-full max-w-sm space-y-6 rounded-xl border border-[#2a2a4a] bg-[#1a1a2e] p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-[#c53030] text-xl font-bold text-white">
            M
          </div>
          <h1 className="mt-4 text-xl font-semibold text-white">Martial CRM</h1>
          <p className="mt-1 text-sm text-[#a0aec0]">Sign in to your dojo</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#a0aec0]">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-[#2a2a4a] bg-[#0f0f1a] px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-[#c53030] focus:outline-none focus:ring-1 focus:ring-[#c53030]"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#a0aec0]">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-[#2a2a4a] bg-[#0f0f1a] px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-[#c53030] focus:outline-none focus:ring-1 focus:ring-[#c53030]"
              required
            />
          </div>

          {error && (
            <p className="text-sm text-red-400">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#c53030] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-center text-xs text-[#a0aec0]">
          Demo: any email + password &quot;demo&quot;
        </p>
      </div>
    </div>
  );
}
