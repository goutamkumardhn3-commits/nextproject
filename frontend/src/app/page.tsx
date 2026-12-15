"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type AuthUser = {
  email: string;
  role: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadSession = async () => {
      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          credentials: "include",
          cache: "no-store",
        });

        if (response.status === 401) {
          router.replace("/login");
          return;
        }

        if (!response.ok) {
          setError("We couldn't load your account. Please try again.");
          return;
        }

        const result: unknown = await response.json();
        if (
          typeof result !== "object" ||
          result === null ||
          !("user" in result) ||
          typeof result.user !== "object" ||
          result.user === null ||
          !("email" in result.user) ||
          typeof result.user.email !== "string" ||
          !("role" in result.user) ||
          typeof result.user.role !== "string"
        ) {
          setError("The server returned an invalid account response.");
          return;
        }

        if (active) {
          setUser({ email: result.user.email, role: result.user.role });
        }
      } catch {
        if (active) {
          setError("Unable to reach the server. Please try again.");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void loadSession();

    return () => {
      active = false;
    };
  }, [router]);

  const logout = useCallback(async () => {
    setIsLoggingOut(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        setError("We couldn't sign you out. Please try again.");
        return;
      }

      router.replace("/login");
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  }, [router]);

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <p role="status" aria-live="polite" className="text-slate-600">
          Checking your session...
        </p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <div className="text-center">
          <p role="alert" className="text-slate-700">
            {error || "Your account could not be loaded."}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 font-medium text-blue-600 hover:underline"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12">
      <section className="w-full max-w-xl rounded-2xl bg-white p-8 shadow-sm sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
          EnterpriseHub
        </p>
        <h1 className="mt-3 text-3xl font-bold text-slate-900">
          Welcome to your workspace
        </h1>
        <p className="mt-3 text-slate-600">
          You are signed in as <span className="font-medium">{user.email}</span>.
        </p>
        <p className="mt-1 text-sm capitalize text-slate-500">
          Account role: {user.role}
        </p>

        {error && (
          <p role="alert" className="mt-5 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={logout}
          disabled={isLoggingOut}
          className="mt-8 rounded-lg bg-slate-900 px-5 py-3 font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoggingOut ? "Signing out..." : "Sign out"}
        </button>
      </section>
    </main>
  );
}
