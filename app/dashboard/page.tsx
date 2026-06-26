"use client";

import { useCallback, useEffect, useState } from "react";
import type { DashboardStats, Lead } from "@/lib/types";

interface DashboardResponse {
  stats: DashboardStats;
  recentLeads: Lead[];
}

function MetricCard({
  label,
  value,
  suffix,
}: {
  label: string;
  value: number;
  suffix?: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-gray-900">
        {value.toLocaleString()}
        {suffix && <span className="text-xl text-gray-500">{suffix}</span>}
      </p>
    </div>
  );
}

function StatusBadge({ active, label }: { active: boolean; label: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
        active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"
      }`}
    >
      {label}
    </span>
  );
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleString();
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setError("");
      const response = await fetch("/api/dashboard/stats");
      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        throw new Error(body.error ?? "Failed to load dashboard");
      }
      const json = (await response.json()) as DashboardResponse;
      setData(json);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const stats = data?.stats;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Lead Dashboard</h1>
          <p className="mt-1 text-gray-600">
            Live metrics and recent lead activity
            {lastUpdated && (
              <span className="ml-2 text-sm text-gray-400">
                · Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
          </p>
        </div>
        <button
          onClick={() => {
            setLoading(true);
            fetchData();
          }}
          disabled={loading}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-60"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard label="Total Leads" value={stats?.totalLeads ?? 0} />
        <MetricCard label="Emails Sent" value={stats?.emailsSent ?? 0} />
        <MetricCard label="Emails Opened" value={stats?.emailsOpened ?? 0} />
        <MetricCard label="Open Rate" value={stats?.openRate ?? 0} suffix="%" />
        <MetricCard label="Links Clicked" value={stats?.linksClicked ?? 0} />
        <MetricCard label="Click Rate" value={stats?.clickRate ?? 0} suffix="%" />
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900">Recent Leads</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left font-medium text-gray-500">Name</th>
                <th className="px-6 py-3 text-left font-medium text-gray-500">Email</th>
                <th className="px-6 py-3 text-left font-medium text-gray-500">Company</th>
                <th className="px-6 py-3 text-left font-medium text-gray-500">Submitted</th>
                <th className="px-6 py-3 text-left font-medium text-gray-500">Status</th>
                <th className="px-6 py-3 text-left font-medium text-gray-500">AI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {loading && !data ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    Loading leads...
                  </td>
                </tr>
              ) : data?.recentLeads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    No leads yet. Submit one from the home page.
                  </td>
                </tr>
              ) : (
                data?.recentLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-gray-50">
                    <td className="whitespace-nowrap px-6 py-4 font-medium text-gray-900">
                      {lead.name}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-gray-600">
                      {lead.email}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-gray-600">
                      {lead.company ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-gray-600">
                      {formatDate(lead.created_at)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        <StatusBadge active={lead.email_sent} label="Sent" />
                        <StatusBadge active={lead.opened} label="Opened" />
                        <StatusBadge active={lead.clicked} label="Clicked" />
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {lead.ai_category ? (
                        <div>
                          <span className="font-medium">{lead.ai_category}</span>
                          {lead.ai_priority && (
                            <span
                              className={`ml-2 rounded px-1.5 py-0.5 text-xs font-medium ${
                                lead.ai_priority === "High"
                                  ? "bg-red-100 text-red-800"
                                  : lead.ai_priority === "Medium"
                                    ? "bg-yellow-100 text-yellow-800"
                                    : "bg-blue-100 text-blue-800"
                              }`}
                            >
                              {lead.ai_priority}
                            </span>
                          )}
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
