"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type AuthUser = {
  email: string;
  role: string;
};

type RecordStatus = "active" | "in_progress" | "completed";

type WorkspaceRecord = {
  _id: string;
  title: string;
  description: string;
  status: RecordStatus;
  updatedAt: string;
};

type RecordForm = {
  title: string;
  description: string;
  status: RecordStatus;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";
const EMPTY_FORM: RecordForm = {
  title: "",
  description: "",
  status: "active",
};

const isRecordStatus = (value: unknown): value is RecordStatus =>
  value === "active" || value === "in_progress" || value === "completed";

const isWorkspaceRecord = (value: unknown): value is WorkspaceRecord =>
  typeof value === "object" &&
  value !== null &&
  "_id" in value &&
  typeof value._id === "string" &&
  "title" in value &&
  typeof value.title === "string" &&
  "description" in value &&
  typeof value.description === "string" &&
  "status" in value &&
  isRecordStatus(value.status) &&
  "updatedAt" in value &&
  typeof value.updatedAt === "string";

const getResponseMessage = async (
  response: Response,
  fallback: string
): Promise<string> => {
  try {
    const result: unknown = await response.json();
    if (
      typeof result === "object" &&
      result !== null &&
      "message" in result &&
      typeof result.message === "string"
    ) {
      return result.message;
    }
  } catch {
    return fallback;
  }

  return fallback;
};

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [records, setRecords] = useState<WorkspaceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingRecords, setIsLoadingRecords] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState<RecordForm>(EMPTY_FORM);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRecords = useCallback(async () => {
    setIsLoadingRecords(true);
    try {
      const response = await fetch(`${API_URL}/api/records`, {
        credentials: "include",
        cache: "no-store",
      });

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        setError(await getResponseMessage(response, "Unable to load records."));
        return;
      }

      const result: unknown = await response.json();
      if (
        typeof result !== "object" ||
        result === null ||
        !("records" in result) ||
        !Array.isArray(result.records) ||
        !result.records.every(isWorkspaceRecord)
      ) {
        setError("The server returned an invalid records response.");
        return;
      }

      setRecords(result.records);
    } catch {
      setError("Unable to reach the server while loading records.");
    } finally {
      setIsLoadingRecords(false);
    }
  }, [router]);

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
          await loadRecords();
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
  }, [loadRecords, router]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId("");
  };

  const saveRecord = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setIsSaving(true);

    try {
      const response = await fetch(
        `${API_URL}/api/records${editingId ? `/${editingId}` : ""}`,
        {
          method: editingId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(form),
        }
      );

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        setError(await getResponseMessage(response, "Unable to save the record."));
        return;
      }

      const result: unknown = await response.json();
      if (
        typeof result !== "object" ||
        result === null ||
        !("record" in result) ||
        !isWorkspaceRecord(result.record)
      ) {
        setError("The server returned an invalid record response.");
        return;
      }

      const savedRecord = result.record;
      if (editingId) {
        setRecords((current) =>
          current.map((record) =>
            record._id === savedRecord._id ? savedRecord : record
          )
        );
        setNotice("Record updated successfully.");
      } else {
        setRecords((current) => [savedRecord, ...current]);
        setNotice("Record created successfully.");
      }
      resetForm();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const editRecord = (record: WorkspaceRecord) => {
    setEditingId(record._id);
    setForm({
      title: record.title,
      description: record.description,
      status: record.status,
    });
    setError("");
    setNotice("");
    document.getElementById("record-title")?.focus();
  };

  const deleteRecord = async (record: WorkspaceRecord) => {
    if (!window.confirm(`Delete "${record.title}"? This cannot be undone.`)) {
      return;
    }

    setError("");
    setNotice("");
    setDeletingId(record._id);
    try {
      const response = await fetch(`${API_URL}/api/records/${record._id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        setError(await getResponseMessage(response, "Unable to delete the record."));
        return;
      }

      setRecords((current) =>
        current.filter((item) => item._id !== record._id)
      );
      if (editingId === record._id) {
        resetForm();
      }
      setNotice("Record deleted successfully.");
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setDeletingId("");
    }
  };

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
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
              EnterpriseHub
            </p>
            <h1 className="mt-1 text-3xl font-bold text-slate-900">
              Your workspace
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Signed in as {user.email} · <span className="capitalize">{user.role}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            disabled={isLoggingOut}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoggingOut ? "Signing out..." : "Sign out"}
          </button>
        </header>

        {error && (
          <p role="alert" className="mb-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="mb-5 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {notice}
          </p>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
          <section className="h-fit rounded-2xl bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-semibold text-slate-900">
              {editingId ? "Edit record" : "Create a record"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Add a record to your private workspace.
            </p>

            <form onSubmit={saveRecord} className="mt-6 space-y-4">
              <div>
                <label htmlFor="record-title" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Title
                </label>
                <input
                  id="record-title"
                  required
                  maxLength={120}
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, title: event.target.value }))
                  }
                  placeholder="e.g. Q4 planning"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label htmlFor="record-description" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Description
                </label>
                <textarea
                  id="record-description"
                  maxLength={1000}
                  rows={4}
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Add some details..."
                  className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label htmlFor="record-status" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Status
                </label>
                <select
                  id="record-status"
                  value={form.status}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      status: event.target.value as RecordStatus,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="active">Active</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving
                    ? "Saving..."
                    : editingId
                      ? "Save changes"
                      : "Create record"}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={isSaving}
                    className="rounded-lg border border-slate-300 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Your records</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {records.length} {records.length === 1 ? "record" : "records"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadRecords()}
                disabled={isLoadingRecords}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                {isLoadingRecords ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            {isLoadingRecords && records.length === 0 ? (
              <p role="status" className="py-12 text-center text-sm text-slate-500">
                Loading your records...
              </p>
            ) : records.length === 0 ? (
              <div className="py-12 text-center">
                <p className="font-medium text-slate-800">No records yet</p>
                <p className="mt-1 text-sm text-slate-500">
                  Create your first record using the form.
                </p>
              </div>
            ) : (
              <ul className="mt-5 divide-y divide-slate-100">
                {records.map((record) => (
                  <li key={record._id} className="py-5 first:pt-1 last:pb-1">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="break-words font-semibold text-slate-900">
                            {record.title}
                          </h3>
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-600">
                            {record.status.replace("_", " ")}
                          </span>
                        </div>
                        {record.description && (
                          <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-600">
                            {record.description}
                          </p>
                        )}
                        <p className="mt-2 text-xs text-slate-400">
                          Updated {new Date(record.updatedAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => editRecord(record)}
                          className="rounded-md px-2.5 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteRecord(record)}
                          disabled={deletingId === record._id}
                          className="rounded-md px-2.5 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                        >
                          {deletingId === record._id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
