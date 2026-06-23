"use client";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0f0f1a]">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold text-white">Something went wrong</h1>
        <p className="mt-2 text-sm text-[#a0aec0]">
          {error.message || "An unexpected error occurred."}
        </p>
        <button
          onClick={reset}
          className="mt-6 rounded-lg bg-[#c53030] px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
