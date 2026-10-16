"use client";

import { useState, type FormEvent } from "react";
import { authClient, authErrorMessage } from "@dmitra088/nextshop-web-kit/auth/client";
import { GoogleIcon } from "@dmitra088/nextshop-web-kit/ui/icons";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import { loginHref, safeNext } from "@dmitra088/nextshop-web-kit/zones";
import { isTransient, UNREACHABLE } from "@/lib/auth-errors";
import { useHydrated } from "@/lib/use-hydrated";

const GOOGLE_NOT_SET_UP = "Google sign-in isn't set up yet — use email.";
/** For ?error= codes the copy map doesn't know: the Google round trip failed for a reason the shopper can't act on. */
const GOOGLE_INCOMPLETE = "Google sign-in didn’t complete. Try again, or use your email and password below.";

type LoginFormProps = {
  /** The validated ?next= ("" when absent). */
  next: string;
  /** Better Auth's ?error= code from a failed Google round trip (not_invited, account_not_linked, …). */
  errorCode?: string;
  /** ?reset=1: the shopper just chose a new password. */
  passwordReset: boolean;
};

/**
 * Both sign-in methods run in the browser through Better Auth's client, which sends the Origin header auth-service
 * checks. Success is a full page load to ?next=, because the destination is often another zone (/account, /checkout).
 */
export default function LoginForm({ next, errorCode, passwordReset }: LoginFormProps) {
  const destination = safeNext(next, "") || "/account";
  const hydrated = useHydrated();
  const [pending, setPending] = useState<"google" | "email" | null>(null);
  const [googleNotice, setGoogleNotice] = useState(() =>
    errorCode ? authErrorMessage({ code: errorCode, message: GOOGLE_INCOMPLETE }) : ""
  );
  const [emailError, setEmailError] = useState("");

  async function continueWithGoogle() {
    setPending("google");
    setGoogleNotice("");
    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: destination,
        // Back to this page with ?error=, keeping ?next= so a retry still returns where the shopper was going.
        errorCallbackURL: next ? loginHref(next) : "/login",
      });
      if (error) {
        // auth-service answers PROVIDER_NOT_FOUND when no Google client is configured.
        setGoogleNotice(isTransient(error) ? authErrorMessage(error) : GOOGLE_NOT_SET_UP);
        setPending(null);
      }
      // On success the client is already navigating to Google; keep the pending label until the page unloads.
    } catch {
      setGoogleNotice(UNREACHABLE);
      setPending(null);
    }
  }

  async function signInWithEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending("email");
    setEmailError("");
    try {
      const { error } = await authClient.signIn.email({
        email: String(form.get("email") ?? "").trim(),
        password: String(form.get("password") ?? ""),
      });
      if (error) {
        setEmailError(authErrorMessage(error));
        setPending(null);
        return;
      }
      window.location.assign(destination);
    } catch {
      setEmailError(UNREACHABLE);
      setPending(null);
    }
  }

  const busy = !hydrated || pending !== null;

  return (
    <>
      {passwordReset && (
        <p role="status" className="bg-accent-soft text-accent-strong rounded-md p-3 text-[13px] leading-relaxed">
          Password updated — sign in with your new password.
        </p>
      )}

      {googleNotice && (
        <p role="alert" className="bg-deal-soft text-deal rounded-md p-3 text-[13px] leading-relaxed">
          {googleNotice}
        </p>
      )}

      <button
        type="button"
        onClick={continueWithGoogle}
        disabled={busy}
        className="btn btn-secondary w-full gap-3 rounded-md border-[1.5px] disabled:opacity-70"
      >
        <GoogleIcon className="size-[19px] flex-none" />
        {pending === "google" ? "Connecting to Google…" : "Continue with Google"}
      </button>

      <div className="my-[3px] flex items-center gap-3.5">
        <span aria-hidden="true" className="bg-line-2 h-px flex-1" />
        <span className="label-mono">Or use email</span>
        <span aria-hidden="true" className="bg-line-2 h-px flex-1" />
      </div>

      <form method="post" onSubmit={signInWithEmail} className="flex flex-col gap-[15px]">
        <div>
          <label htmlFor="login-email" className="field-label">
            Email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            required
            maxLength={320}
            autoComplete="email"
            placeholder="you@example.com"
            className="input"
          />
        </div>
        <div>
          <div className="flex items-baseline">
            <label htmlFor="login-password" className="field-label">
              Password
            </label>
            <ZoneLink href="/forgot-password" className="text-accent ml-auto text-[12.5px] underline">
              Forgot<span className="sr-only"> password</span>?
            </ZoneLink>
          </div>
          <input
            id="login-password"
            name="password"
            type="password"
            required
            maxLength={128}
            autoComplete="current-password"
            placeholder="••••••••"
            className="input"
          />
        </div>
        {emailError && (
          <p role="alert" className="bg-deal-soft text-deal rounded px-[13px] py-[11px] text-[12.5px] leading-normal">
            {emailError}
          </p>
        )}
        <button type="submit" disabled={busy} className="btn btn-primary w-full disabled:opacity-70">
          {pending === "email" ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="text-muted text-[13px]">
        New to NextShop?{" "}
        <ZoneLink
          href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
          className="text-accent font-semibold underline"
        >
          Create an account
        </ZoneLink>
      </p>
    </>
  );
}
