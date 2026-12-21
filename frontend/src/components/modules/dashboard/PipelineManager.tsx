"use client";

import React, { useState } from "react";
import {
  Download,
  Kanban,
  Plus,
  Table2,
  Trash2,
  Upload,
} from "lucide-react";
import { apiDownloadBlob, apiRequest } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { StageFunnelBar } from "@/components/charts/StageFunnelBar";
import { cn } from "@/lib/cn";

export interface PipelineApplication {
  id: string;
  company: string;
  role: string;
  tier: string;
  stage: string;
  applied_date: string;
  compensation?: string;
  referral?: string;
  location?: string;
  notes?: string;
}

export interface PipelineAnalytics {
  total: number;
  active: number;
  interviews: number;
  offers: number;
  rejected: number;
  interview_rate: number;
  offer_rate: number;
  by_stage: Record<string, number>;
}

const DEFAULT_STAGES = [
  "Wishlist",
  "Applied",
  "OA / Screen",
  "Technical Round",
  "Final Round",
  "Offer Received",
  "Archived / Rejected",
];

const STAGE_HEX: Record<string, string> = {
  Wishlist: "#71717A",
  Applied: "#7DD3FC",
  "OA / Screen": "#E4E4E7",
  "Technical Round": "#F59E0B",
  "Final Round": "#A1A1AA",
  "Offer Received": "#22C55E",
  "Archived / Rejected": "#EF4444",
};

export function PipelineManager({
  applications,
  analytics,
  stages,
  tierNames,
  samplePipeline,
  onChange,
  onError,
}: {
  applications: PipelineApplication[];
  analytics: PipelineAnalytics;
  stages: string[];
  tierNames: string[];
  samplePipeline: PipelineApplication[];
  onChange: (next: PipelineApplication[]) => void;
  onError: (msg: string | null) => void;
}) {
  const activeStages = stages.length ? stages : DEFAULT_STAGES;
  const [view, setView] = useState<"kanban" | "table">("kanban");
  const [showAdd, setShowAdd] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [rawImport, setRawImport] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [tier, setTier] = useState(tierNames[0] || "Tier-1 (FAANG / Quant / HFT / Top Unicorn)");
  const [stage, setStage] = useState("Applied");
  const [comp, setComp] = useState("");
  const [location, setLocation] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim()) {
      onError("Company name is required.");
      return;
    }
    const next: PipelineApplication = {
      id: `app_${Date.now()}`,
      company: company.trim(),
      role: role.trim() || "Software Engineer",
      tier,
      stage,
      applied_date: new Date().toISOString().slice(0, 10),
      compensation: comp.trim() || "N/A",
      location: location.trim() || "Hybrid",
      referral: "None",
      notes: "",
    };
    onChange([next, ...applications]);
    setCompany("");
    setRole("");
    setComp("");
    setLocation("");
    setShowAdd(false);
    onError(null);
  };

  const handleStageChange = (id: string, nextStage: string) => {
    onChange(applications.map((a) => (a.id === id ? { ...a, stage: nextStage } : a)));
  };

  const handleDelete = (id: string) => {
    onChange(applications.filter((a) => a.id !== id));
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(applications, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "placement_applications.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = async () => {
    try {
      await apiDownloadBlob(
        "/api/v1/dashboard/pipeline/export-csv",
        { method: "POST", body: { applications } },
        "placement_applications.csv"
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : "CSV export failed.");
    }
  };

  const handleImportJson = async () => {
    try {
      const res = await apiRequest<{ applications: PipelineApplication[] }>(
        "/api/v1/dashboard/pipeline/import-json",
        { method: "POST", body: { raw_json: rawImport } }
      );
      onChange(res.applications);
      setRawImport("");
      setShowImport(false);
      onError(null);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Invalid pipeline JSON.");
    }
  };

  return (
    <div className="space-y-4">
      {/* Funnel KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: "Total Tracked", value: analytics.total, sub: "applications" },
          { label: "Active", value: analytics.active, sub: "in progress" },
          {
            label: "Interviews",
            value: analytics.interviews,
            sub: `${analytics.interview_rate}% rate`,
          },
          { label: "Offers", value: analytics.offers, sub: `${analytics.offer_rate}% rate` },
          { label: "Archived", value: analytics.rejected, sub: "closed" },
        ].map((k) => (
          <div key={k.label} className="rounded-panel border border-line bg-surface p-3">
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
              {k.label}
            </div>
            <div className="mt-1 font-mono text-xl font-semibold text-ink-primary tabular-nums">
              {k.value}
            </div>
            <div className="font-mono text-[10px] text-ink-muted">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Stage Funnel Chart */}
      {applications.length > 0 && (
        <Panel className="p-4">
          <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
            Stage Distribution Funnel
          </div>
          <StageFunnelBar
            items={activeStages.map((s) => ({
              label: s,
              value: analytics.by_stage[s] || 0,
              color: STAGE_HEX[s] || "#E06D53",
            }))}
            height={210}
          />
        </Panel>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-control border border-line bg-inset p-1">
          <button
            type="button"
            onClick={() => setView("kanban")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-[11px]",
              view === "kanban" ? "bg-cobalt-muted text-cobalt" : "text-ink-subtle hover:text-ink-primary"
            )}
          >
            <Kanban className="h-3.5 w-3.5" /> Kanban
          </button>
          <button
            type="button"
            onClick={() => setView("table")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-[11px]",
              view === "table" ? "bg-cobalt-muted text-cobalt" : "text-ink-subtle hover:text-ink-primary"
            )}
          >
            <Table2 className="h-3.5 w-3.5" /> Table
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" onClick={() => setShowAdd((v) => !v)}>
            <Plus className="h-3.5 w-3.5" /> Add Application
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setShowImport((v) => !v)}>
            <Upload className="h-3.5 w-3.5" /> Import JSON
          </Button>
          {applications.length > 0 && (
            <>
              <Button variant="secondary" size="sm" onClick={handleExportJson}>
                <Download className="h-3.5 w-3.5" /> JSON
              </Button>
              <Button variant="secondary" size="sm" onClick={() => void handleExportCsv()}>
                <Download className="h-3.5 w-3.5" /> CSV
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChange(samplePipeline)}
            title="Explicitly load sample applications for testing"
          >
            Load Sample Pipeline
          </Button>
        </div>
      </div>

      {/* Add Form */}
      {showAdd && (
        <Panel className="p-4">
          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company name *"
              className="h-9 rounded-control border border-line bg-inset px-3 text-xs text-ink-primary outline-none focus:border-cobalt"
            />
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Role (e.g. SDE-1)"
              className="h-9 rounded-control border border-line bg-inset px-3 text-xs text-ink-primary outline-none focus:border-cobalt"
            />
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value)}
              className="h-9 rounded-control border border-line bg-inset px-3 text-xs text-ink-primary outline-none focus:border-cobalt"
            >
              {activeStages.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={tier}
              onChange={(e) => setTier(e.target.value)}
              className="h-9 rounded-control border border-line bg-inset px-3 text-xs text-ink-primary outline-none focus:border-cobalt"
            >
              {tierNames.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={comp}
              onChange={(e) => setComp(e.target.value)}
              placeholder="Target compensation (optional)"
              className="h-9 rounded-control border border-line bg-inset px-3 text-xs text-ink-primary outline-none focus:border-cobalt"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location"
                className="h-9 flex-1 rounded-control border border-line bg-inset px-3 text-xs text-ink-primary outline-none focus:border-cobalt"
              />
              <Button type="submit" variant="primary" size="sm">
                Save
              </Button>
            </div>
          </form>
        </Panel>
      )}

      {/* Import JSON Panel */}
      {showImport && (
        <Panel className="space-y-2 p-4">
          <textarea
            value={rawImport}
            onChange={(e) => setRawImport(e.target.value)}
            placeholder='Paste exported JSON array (e.g. [{"company": "Acme", "stage": "Applied", ...}])'
            className="h-28 w-full rounded-control border border-line bg-inset p-3 font-mono text-xs text-ink-primary outline-none focus:border-cobalt"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setShowImport(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={() => void handleImportJson()}>
              Validate & Import
            </Button>
          </div>
        </Panel>
      )}

      {/* Empty State vs Views */}
      {applications.length === 0 ? (
        <EmptyState
          title="No applications tracked yet"
          description="Pipeline starts empty by design so no fake applications inflate your metrics. Add a real application above or click Load Sample Pipeline to preview."
          action={
            <Button variant="primary" size="sm" onClick={() => setShowAdd(true)}>
              <Plus className="h-3.5 w-3.5" /> Add First Application
            </Button>
          }
        />
      ) : view === "kanban" ? (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {activeStages.map((colStage) => {
            const items = applications.filter((a) => a.stage === colStage);
            return (
              <div
                key={colStage}
                className="w-60 shrink-0 rounded-panel border border-line bg-surface p-2.5"
              >
                <div className="mb-2.5 flex items-center justify-between border-b border-line-subtle px-1 pb-2">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wide text-ink-muted">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: STAGE_HEX[colStage] || "#E06D53" }}
                    />
                    {colStage}
                  </span>
                  <span className="font-mono text-[10px] text-ink-subtle tabular-nums">
                    {items.length}
                  </span>
                </div>

                <div className="space-y-2">
                  {items.length === 0 ? (
                    <div className="rounded border border-dashed border-line-subtle py-4 text-center font-mono text-[10px] text-ink-subtle">
                      Empty
                    </div>
                  ) : (
                    items.map((app) => (
                      <div
                        key={app.id}
                        className="rounded-control border border-line bg-inset p-2.5"
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span className="text-xs font-semibold text-ink-primary">
                            {app.company}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDelete(app.id)}
                            className="text-ink-subtle hover:text-status-critical"
                            title="Delete application"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="mt-0.5 text-[11px] text-ink-muted">{app.role}</div>
                        <div className="mt-2 flex items-center justify-between gap-1">
                          <select
                            value={app.stage}
                            onChange={(e) => handleStageChange(app.id, e.target.value)}
                            className="h-6 flex-1 rounded border border-line bg-surface px-1 font-mono text-[10px] text-ink-muted outline-none"
                          >
                            {activeStages.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Application pipeline table"
          className="table-region rounded-panel border border-line bg-surface"
        >
          <table className="stack-table w-full text-left text-xs">
            <thead className="border-b border-line bg-sidebar font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
              <tr>
                <th scope="col" className="px-4 py-3">Company</th>
                <th scope="col" className="px-4 py-3">Role</th>
                <th scope="col" className="px-4 py-3">Stage</th>
                <th scope="col" className="px-4 py-3">Date</th>
                <th scope="col" className="px-4 py-3">Compensation</th>
                <th scope="col" className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {applications.map((app) => (
                <tr key={app.id} className="hover:bg-elevated/50">
                  <td data-label="Company" className="px-4 py-3 font-medium text-ink-primary">{app.company}</td>
                  <td data-label="Role" className="px-4 py-3 text-ink-muted">{app.role}</td>
                  <td data-label="Stage" className="px-4 py-3">
                    <select
                      aria-label={`Stage for ${app.company}`}
                      value={app.stage}
                      onChange={(e) => handleStageChange(app.id, e.target.value)}
                      className="h-8 rounded-control border border-line bg-inset px-2 font-mono text-[11px] text-ink-primary outline-none focus:border-sage"
                    >
                      {activeStages.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td data-label="Date" className="px-4 py-3 font-mono text-[11px] text-ink-subtle tabular-nums">
                    {app.applied_date}
                  </td>
                  <td data-label="Comp" className="px-4 py-3 font-mono text-[11px] text-ink-muted">
                    <StatusBadge tone="neutral">{app.compensation || "N/A"}</StatusBadge>
                  </td>
                  <td data-label="Action" className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(app.id)}
                      aria-label={`Delete ${app.company}`}
                      className="rounded-control p-1.5 text-ink-subtle hover:bg-status-critical-bg hover:text-status-critical"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
