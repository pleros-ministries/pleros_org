"use client";

import { Eye, EyeOff, LoaderCircle, Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth/auth-client";

/** Say what actually went wrong: a wrong password, too many tries, or something else. */
function passwordLoginError(status: number | undefined) {
  if (status === 429) return "Too many attempts. Wait a minute, then try again.";
  if (status === 401) return "Email or password is incorrect.";
  if (status === 403) return "Verify your email first. Check your inbox for the link.";
  return "Couldn't sign you in. Check your email address and try again.";
}

export function LearnerLoginForm({
  returnTo,
  alreadyEnrolledNotice = false,
}: {
  returnTo: string;
  alreadyEnrolledNotice?: boolean;
}) {
  const [mode, setMode] = useState<"password" | "code">("password");
  const [codeSent, setCodeSent] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A full page load, not a client move: the router may hold a prefetch of the
  // dashboard made while signed out, which sends you straight back to /login.
  const finish = () => {
    window.location.assign(returnTo);
  };

  async function passwordLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const result = await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) {
        setError(passwordLoginError(result.error.status));
        return;
      }
      finish();
    } catch {
      setError("Login is temporarily unavailable. Try again.");
    } finally {
      setPending(false);
    }
  }

  async function sendCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({
        email,
        type: "sign-in",
      });
      if (result.error) {
        setError("A sign-in code could not be sent. Try again shortly.");
        return;
      }
      setCodeSent(true);
    } catch {
      setError("A sign-in code could not be sent. Try again shortly.");
    } finally {
      setPending(false);
    }
  }

  async function codeLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the six-digit code from your email.");
      return;
    }

    setPending(true);
    try {
      const result = await authClient.signIn.emailOtp({ email, otp });
      if (result.error) {
        setError("That code is invalid or expired.");
        return;
      }
      finish();
    } catch {
      setError("Login is temporarily unavailable. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <h1 className="font-(family-name:--font-sen) text-2xl font-medium tracking-[-0.04em] text-[var(--color-text-strong)]">Welcome back</h1>
        <p className="font-(family-name:--font-be-vietnam-pro) [font-size:0.875rem] leading-[1.55] text-[var(--color-text-muted)]">Log in to continue your SOGP journey.</p>
      </div>

      {alreadyEnrolledNotice ? (
        <p
          role="status"
          className="rounded-[var(--radius-sm)] border border-[var(--color-line)] bg-[var(--color-brand-sky-soft)] px-4 py-2.5 font-(family-name:--font-be-vietnam-pro) [font-size:0.8125rem] leading-[1.5] text-[var(--color-brand-blue)]"
        >
          Looks like you already have a SOGP account for this email — sign in below.
        </p>
      ) : null}

      {mode === "password" ? (
        <form className="grid gap-4" noValidate onSubmit={passwordLogin}>
          <label className="grid gap-2" htmlFor="learner-email">
            <span className="[font-size:0.8125rem] font-medium text-[var(--color-text-strong)]">Email address</span>
            <Input id="learner-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required variant="muted" />
          </label>
          <div className="grid gap-2">
            <label htmlFor="learner-password" className="[font-size:0.8125rem] font-medium text-[var(--color-text-strong)]">Password</label>
            <div className="relative">
              <Input id="learner-password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required variant="muted" className="pr-12" />
              <button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-[var(--color-text-muted)]">
                {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
              </button>
            </div>
          </div>
          {error ? <p role="alert" className="[font-size:0.8125rem] text-red-700">{error}</p> : null}
          <Button type="submit" size="lg" disabled={pending} className="min-h-12 w-full rounded-full bg-[var(--color-brand-blue)] [font-size:0.875rem] text-white">
            {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
            {pending ? "Logging in" : "Log in"}
          </Button>
          <div className="flex flex-wrap items-center justify-between gap-3 [font-size:0.8125rem]">
            <button type="button" onClick={() => { setMode("code"); setError(null); }} className="font-medium text-[var(--color-brand-blue)]">Email me a sign-in code</button>
            <Link href="/forgot-password" className="font-medium text-[var(--color-brand-blue)]">Create or reset your password</Link>
          </div>
        </form>
      ) : (
        <form className="grid gap-4" noValidate onSubmit={codeSent ? codeLogin : sendCode}>
          <label className="grid gap-2" htmlFor="code-email">
            <span className="[font-size:0.8125rem] font-medium text-[var(--color-text-strong)]">Email address</span>
            <Input id="code-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} disabled={codeSent} required variant="muted" />
          </label>
          {codeSent ? (
            <label className="grid gap-2" htmlFor="login-code">
              <span className="[font-size:0.8125rem] font-medium text-[var(--color-text-strong)]">Sign-in code</span>
              <Input id="login-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} variant="muted" className="h-14 text-center text-lg tracking-[0.3em]" />
            </label>
          ) : null}
          {error ? <p role="alert" className="[font-size:0.8125rem] text-red-700">{error}</p> : null}
          <Button type="submit" size="lg" disabled={pending} className="min-h-12 w-full rounded-full bg-[var(--color-brand-blue)] [font-size:0.875rem] text-white">
            {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Mail className="size-4" aria-hidden="true" />}
            {pending ? "Please wait" : codeSent ? "Log in with code" : "Send sign-in code"}
          </Button>
          <button type="button" onClick={() => { setMode("password"); setCodeSent(false); setError(null); }} className="min-h-10 [font-size:0.8125rem] font-medium text-[var(--color-brand-blue)]">Use your password instead</button>
        </form>
      )}

      <div className="grid gap-3 border-t border-[var(--color-line)] pt-5">
        <p className="font-(family-name:--font-sen) text-base font-medium text-[var(--color-text-strong)]">New to SOGP?</p>
        <p className="[font-size:0.8125rem] leading-[1.55] text-[var(--color-text-muted)]">Enrol to create your account and access your dashboard.</p>
        <Link href="/signup" className="site-button-text inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--color-brand-blue)] px-5 [font-size:0.8125rem] font-medium text-[var(--color-brand-blue)]">Enrol for SOGP</Link>
      </div>
    </div>
  );
}
