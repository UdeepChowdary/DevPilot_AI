"use client";

import React, { useEffect, useState } from "react";
import { KeyRound, X } from "lucide-react";
import { useDevPilot } from "@/lib/store";
import { Button } from "@/components/ui/Button";

export function ByokModal() {
  const { byokModalOpen, setByokModalOpen, geminiKey, setGeminiKey, githubToken, setGithubToken } =
    useDevPilot();
  const [gemInput, setGemInput] = useState(geminiKey);
  const [ghInput, setGhInput] = useState(githubToken);

  useEffect(() => {
    if (byokModalOpen) {
      setGemInput(geminiKey);
      setGhInput(githubToken);
    }
  }, [byokModalOpen, geminiKey, githubToken]);

  if (!byokModalOpen) return null;

  const handleSave = () => {
    setGeminiKey(gemInput);
    setGithubToken(ghInput);
    setByokModalOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-[3px]"
      onClick={() => setByokModalOpen(false)}
    >
      <div
        className="w-full max-w-md rounded-panel border border-line-strong bg-surface p-5 shadow-console"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-control bg-emerald-muted text-emerald-brand">
              <KeyRound className="h-3.5 w-3.5" />
            </div>
            <h2 className="font-display text-sm font-semibold text-ink-primary">
              Browser-Only API Credentials
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setByokModalOpen(false)}
            aria-label="Close modal"
            className="rounded p-1 text-ink-subtle transition-colors hover:bg-elevated hover:text-ink-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-ink-muted">
          Stored strictly in <code className="font-mono text-emerald-brand">sessionStorage</code>{" "}
          and forwarded per request via headers (
          <code className="font-mono text-ink-primary">X-Gemini-Api-Key</code> /{" "}
          <code className="font-mono text-ink-primary">X-GitHub-Token</code>). Never logged or
          stored on the server.
        </p>

        <div className="mt-4 space-y-3.5">
          <div>
            <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.06em] text-ink-subtle">
              Google Gemini API Key (Optional)
            </label>
            <input
              type="password"
              value={gemInput}
              onChange={(e) => setGemInput(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full rounded-control border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink-primary placeholder:text-ink-subtle outline-none transition-colors focus:border-emerald-brand"
            />
          </div>
          <div>
            <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.06em] text-ink-subtle">
              GitHub PAT (Optional — 5,000 req/hr)
            </label>
            <input
              type="password"
              value={ghInput}
              onChange={(e) => setGhInput(e.target.value)}
              placeholder="ghp_..."
              className="w-full rounded-control border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink-primary placeholder:text-ink-subtle outline-none transition-colors focus:border-emerald-brand"
            />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2 border-t border-line pt-3.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setGemInput("");
              setGhInput("");
              setGeminiKey("");
              setGithubToken("");
            }}
          >
            Clear All
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setByokModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSave}>
              Save to Session
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
