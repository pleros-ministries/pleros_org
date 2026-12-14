"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth/auth-client";
import { previewPortalAccess } from "@/app/ppc/_actions/auth-entry-actions";
import {
  formatAuthErrorMessage,
  getPortalAccessNotice,
  getPostAuthRedirectPath,
} from "@/lib/auth-entry";

type SignInFormProps = {
  returnTo: string;
};

export function SignInForm({ returnTo }: SignInFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [portalNotice, setPortalNotice] = useState<{
    tone: "default" | "info" | "warning";
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const googleEnabled =
    typeof process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED !== "undefined";

  const handleEmailBlur = () => {
    if (!email.trim()) {
      setPortalNotice(null);
      return;
    }

    startTransition(async () => {
      const access = await previewPortalAccess(email);
      if (!access) {
        setPortalNotice(null);
        return;
      }

      setPortalNotice(
        getPortalAccessNotice("student", access.role) as
          | { tone: "default" | "info" | "warning"; message: string }
          | null,
      );
    });
  };

  const handleEmailSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const [access, result] = await Promise.all([
        // The role lookup only steers the redirect, so a failed lookup falls back to the default.
        previewPortalAccess(email).catch(() => null),
        authClient.signIn.email({
          email,
          password,
        }),
      ]);

      if (result.error) {
        setError(formatAuthErrorMessage(result.error.message, "sign_in"));
        return;
      }

      // A full page load: a prefetch made while signed out would send you back here.
      window.location.assign(
        getPostAuthRedirectPath({
          resolvedRole: access?.role ?? "student",
          returnTo,
        }),
      );
    });
  };

  const handleGoogleSignIn = () => {
    startTransition(async () => {
      const access = await previewPortalAccess(email);
      await authClient.signIn.social({
        provider: "google",
        callbackURL: getPostAuthRedirectPath({
          resolvedRole: access?.role ?? "student",
          returnTo,
        }),
      });
    });
  };

  return (
    <>
      <p className="mt-1 text-xs text-zinc-500">
        Sign in with your account.
      </p>

      <form onSubmit={handleEmailSignIn} className="mt-4 grid gap-3">
        {error && (
          <div className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <label className="grid gap-1">
          <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-500">
            Email
          </span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={handleEmailBlur}
            placeholder="you@example.com"
            className="h-8 rounded-sm border border-zinc-300 px-2.5 text-xs outline-none focus:border-zinc-700"
          />
        </label>

        {portalNotice ? (
          <div
            className={
              portalNotice.tone === "warning"
                ? "rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700"
                : "rounded-sm border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600"
            }
          >
            {portalNotice.message}
          </div>
        ) : null}

        <label className="grid gap-1">
          <span className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-500">
              Password
            </span>
            <Link
              href="/ppc/forgot-password"
              className="text-[11px] font-medium text-zinc-700 underline-offset-2 hover:text-zinc-950 hover:underline"
            >
              Forgot password?
            </Link>
          </span>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="h-8 rounded-sm border border-zinc-300 px-2.5 text-xs outline-none focus:border-zinc-700"
          />
        </label>

        <button
          type="submit"
          disabled={isPending}
          className="mt-1 h-8 rounded-sm bg-[var(--color-brand-blue)] px-3 text-xs font-semibold text-white hover:bg-[var(--color-brand-blue-hover)] disabled:opacity-50"
        >
          {isPending ? "Signing in..." : "Sign in"}
        </button>
      </form>

      {googleEnabled && (
        <>
          <div className="my-3 flex items-center gap-3">
            <div className="h-px flex-1 bg-zinc-200" />
            <span className="text-[10px] uppercase text-zinc-400">or</span>
            <div className="h-px flex-1 bg-zinc-200" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isPending}
            className="flex h-8 w-full items-center justify-center gap-2 rounded-sm border border-zinc-300 bg-white text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
          >
            <svg className="size-3.5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continue with Google
          </button>
        </>
      )}

      <p className="mt-4 text-center text-[11px] text-zinc-500">
        No account?{" "}
        <Link
          href={`/ppc/signup${returnTo !== "/" ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`}
          className="font-medium text-zinc-900 underline-offset-2 hover:underline"
        >
          Sign up
        </Link>
      </p>
    </>
  );
}
