"use client";

import { useState } from "react";
import { Download } from "lucide-react";

import type { CohortSelection } from "./format";

async function downloadReport(cohortId: CohortSelection, pastorFilter: string) {
  const response = await fetch(`/api/admin/sogp/report/export?cohortId=${cohortId}&pastorId=${pastorFilter}`);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? "Export failed");
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `sogp-report-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function ExportButton({ cohortId, pastorFilter }: { cohortId: CohortSelection; pastorFilter: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleExport() {
    setLoading(true);
    setError(null);
    try {
      await downloadReport(cohortId, pastorFilter);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-1">
      <button
        type="button"
        onClick={handleExport}
        disabled={loading}
        className="inline-flex h-8 w-fit items-center gap-1.5 rounded-sm bg-[var(--color-brand-blue)] px-3 text-xs font-medium text-white disabled:opacity-50"
      >
        <Download className="size-3.5" />
        {loading ? "Preparing…" : "Export to Excel"}
      </button>
      {error ? <p className="text-[10px] text-rose-700">{error}</p> : null}
    </div>
  );
}
