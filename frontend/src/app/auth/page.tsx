"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { ArrowRight } from "lucide-react";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DevPilotLogo } from "@/components/brand/DevPilotLogo";

type Mode = "signin" | "signup" | "reset";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "strong" | "critical"; text: string } | null>(null);

  const configured = isFirebaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const auth = getFirebaseAuth();
    if (!auth) {
      setMessage({
        tone: "critical",
        text: "Firebase Web SDK env vars are not configured yet. Continue in Offline Guest Mode.",
      });
      return;
    }

    setBusy(true);
    try {
      if (mode === "signin") {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        router.push("/app/dashboard");
      } else if (mode === "signup") {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
        router.push("/app/dashboard");
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setMessage({ tone: "strong", text: "Password reset link sent. Check your inbox." });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Authentication failed.";
      setMessage({ tone: "critical", text: msg });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="console-grid flex min-h-[100dvh] flex-col items-center justify-center bg-canvas px-4 py-12">
      <Link href="/" className="mb-8" aria-label="DevPilot AI Home">
        <DevPilotLogo variant="dark" size="lg" showTagline />
      </Link>

      <Panel className="w-full max-w-md p-6 shadow-console">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-xl font-semibold tracking-tight text-ink-primary">
            Account &amp; Sync
          </h1>
          <StatusBadge tone={configured ? "teal" : "baseline"}>
            {configured ? "Firebase Ready" : "Guest Only"}
          </StatusBadge>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
          Sign in to sync your 5 engineering modules across devices via Firestore, or continue in
          offline guest mode.
        </p>

        <div className="mt-5 grid grid-cols-3 gap-1 rounded-control border border-line bg-canvas p-1">
          {(["signin", "signup", "reset"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setMessage(null);
              }}
              className={`rounded-badge py-1.5 font-mono text-[11px] uppercase tracking-wide transition-colors ${
                mode === m
                  ? "bg-elevated text-emerald-brand font-medium"
                  : "text-ink-subtle hover:text-ink-primary"
              }`}
            >
              {m === "signin" ? "Sign In" : m === "signup" ? "Sign Up" : "Reset"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label
              htmlFor="auth-email"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.06em] text-ink-subtle"
            >
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="engineer@domain.com"
              className="w-full rounded-control border border-line bg-canvas px-3 py-2.5 text-sm text-ink-primary placeholder:text-ink-subtle outline-none transition-colors focus:border-emerald-brand"
            />
          </div>

          {mode !== "reset" && (
            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.06em] text-ink-subtle"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full rounded-control border border-line bg-canvas px-3 py-2.5 text-sm text-ink-primary placeholder:text-ink-subtle outline-none transition-colors focus:border-emerald-brand"
              />
            </div>
          )}

          {message && (
            <div
              className={`rounded-control border px-3 py-2 text-xs ${
                message.tone === "strong"
                  ? "border-status-strong/30 bg-status-strong-bg text-status-strong"
                  : "border-status-critical/30 bg-status-critical-bg text-status-critical"
              }`}
            >
              {message.text}
            </div>
          )}

          <Button type="submit" variant="primary" className="w-full" disabled={busy}>
            {busy
              ? "Working..."
              : mode === "signin"
                ? "Sign In"
                : mode === "signup"
                  ? "Create Account"
                  : "Send Reset Link"}
          </Button>
        </form>

        <div className="mt-5 border-t border-line pt-4 text-center">
          <Link
            href="/app/dashboard"
            className="inline-flex min-h-[36px] items-center gap-1.5 font-mono text-xs text-ink-muted transition-colors hover:text-sage"
          >
            Continue in Offline Guest Mode
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </Panel>
    </div>
  );
}
