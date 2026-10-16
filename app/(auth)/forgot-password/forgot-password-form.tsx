"use client";

import { useState, type FormEvent } from "react";
import { authClient } from "@dmitra088/nextshop-web-kit/auth/client";
import { useHydrated } from "@/lib/use-hydrated";

/**
 * Asks auth-service to email a reset link. The link goes through /api/auth/reset-password/<token>, which checks the
 * token and lands on /reset-password?token=…. The page confirms the same way whatever happens, so it never reveals
 * which addresses have accounts.
 */
export default function ForgotPasswordForm() {
  const hydrated = useHydrated();
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  async function sendResetLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    setPending(true);
    try {
      await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    } catch {
      // Deliberately the same confirmation: the outcome isn't the shopper's to learn here.
    }
    setSent(true);
  }

  if (sent) {
    return (
      <p role="status" className="bg-accent-soft text-accent-strong rounded-md p-4 text-[13.5px] leading-[1.65]">
        If there&apos;s an account for that email, a reset link is on its way. It expires in one hour.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted text-[13.5px] leading-[1.65]">
        Enter the email you signed up with and we&apos;ll send you a link to choose a new password.
      </p>
      <form method="post" onSubmit={sendResetLink} className="flex flex-col gap-[15px]">
        <div>
          <label htmlFor="reset-email" className="field-label">
            Email
          </label>
          <input
            id="reset-email"
            name="email"
            type="email"
            required
            maxLength={320}
            autoComplete="email"
            placeholder="you@example.com"
            className="input"
          />
        </div>
        <button type="submit" disabled={!hydrated || pending} className="btn btn-primary w-full disabled:opacity-70">
          {pending ? "Sending…" : "Send reset link"}
        </button>
      </form>
    </div>
  );
}
