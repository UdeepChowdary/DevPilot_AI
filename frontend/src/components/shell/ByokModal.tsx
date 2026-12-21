"use client";

import React, { useEffect, useRef, useState } from "react";
import { KeyRound, ShieldCheck, X } from "lucide-react";
import { useDevPilot } from "@/lib/store";
import { Button } from "@/components/ui/Button";

export function ByokModal() {
  const { byokModalOpen, setByokModalOpen, geminiKey, setGeminiKey, githubToken, setGithubToken } =
    useDevPilot();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [gemInput, setGemInput] = useState(geminiKey);
  const [ghInput, setGhInput] = useState(githubToken);

  // Sync native <dialog> top-layer modal open/close with React state
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (byokModalOpen) {
      setGemInput(geminiKey);
      setGhInput(githubToken);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [byokModalOpen, geminiKey, githubToken]);

  // Progressive enhancement fallback for light dismiss where closedby is unsupported (e.g., Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) dialog.close();
    };
    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setGeminiKey(gemInput);
    setGithubToken(ghInput);
    setByokModalOpen(false);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="byok-dialog-title"
      {...({ closedby: "any" } as React.DialogHTMLAttributes<HTMLDialogElement>)}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        setByokModalOpen(false);
      }}
    >
      <div className="rounded-panel border border-line-strong bg-surface p-5 shadow-console text-ink-primary">
        <div className="flex items-center justify-between border-b border-line pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-control bg-sage-muted text-sage">
              <KeyRound className="h-4 w-4" />
            </div>
            <h2 id="byok-dialog-title" className="font-display text-sm font-semibold text-ink-primary">
              Browser-Only API Credentials
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setByokModalOpen(false)}
            aria-label="Close credentials dialog"
            className="flex h-8 w-8 items-center justify-center rounded-control text-ink-subtle transition-colors hover:bg-elevated hover:text-ink-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-ink-muted">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" />
          <span>
            Stored strictly in <code className="font-mono text-ice">sessionStorage</code> and
            forwarded per request via HTTP headers. Never logged or persisted on any server.
          </span>
        </p>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="byok-gemini-input"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.06em] text-ink-subtle"
            >
              Google Gemini API Key (Optional)
            </label>
            <input
              id="byok-gemini-input"
              type="password"
              autoFocus
              value={gemInput}
              onChange={(e) => setGemInput(e.target.value)}
              placeholder="AIzaSy..."
              className="h-10 w-full rounded-control border border-line bg-canvas px-3 font-mono text-xs text-ink-primary placeholder:text-ink-subtle outline-none transition-colors focus:border-sage"
            />
          </div>
          <div>
            <label
              htmlFor="byok-github-input"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.06em] text-ink-subtle"
            >
              GitHub PAT (Optional — 5,000 req/hr)
            </label>
            <input
              id="byok-github-input"
              type="password"
              value={ghInput}
              onChange={(e) => setGhInput(e.target.value)}
              placeholder="ghp_..."
              className="h-10 w-full rounded-control border border-line bg-canvas px-3 font-mono text-xs text-ink-primary placeholder:text-ink-subtle outline-none transition-colors focus:border-sage"
            />
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
            <Button
              type="button"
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
              <Button type="button" variant="secondary" size="sm" onClick={() => setByokModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save to Session
              </Button>
            </div>
          </div>
        </form>
      </div>
    </dialog>
  );
}
