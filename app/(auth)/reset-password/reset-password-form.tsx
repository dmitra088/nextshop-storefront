"use client";

import { useState, type FormEvent } from "react";
import { authClient, authErrorMessage } from "@dmitra088/nextshop-web-kit/auth/client";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import { UNREACHABLE } from "@/lib/auth-errors";
import { useHydrated } from "@/lib/use-hydrated";

const MIN_PASSWORD = 8;

/** An unknown, used or expired token: the only way on is a fresh link. */
export function InvalidResetLink() {
  return (
    <p role="alert" className="bg-deal-soft text-deal rounded-md p-4 text-[13.5px] leading-[1.65]">
      This reset link is invalid or has expired.{" "}
      <ZoneLink href="/forgot-password" className="font-semibold underline">
        Request a new link
      </ZoneLink>
    </p>
  );
}

/** Sets the new password with the emailed token, then sends the shopper to sign in with it. */
export default function ResetPasswordForm({ token }: { token: string }) {
  const hydrated = useHydrated();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState(false);

  async function resetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("password") ?? "");
    if (newPassword.length < MIN_PASSWORD) {
      setError("Use a password of at least 8 characters.");
      return;
    }
    if (newPassword !== String(form.get("confirm") ?? "")) {
      setError("The two passwords don't match.");
      return;
    }

    setPending(true);
    setError("");
    try {
      const { error: resetError } = await authClient.resetPassword({ newPassword, token });
      if (resetError) {
        if (resetError.code === "INVALID_TOKEN") setInvalid(true);
        else setError(authErrorMessage(resetError));
        setPending(false);
        return;
      }
      // A full load, like every auth success (contracts §6): resetting may revoke sessions, so start from a clean page.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- deliberate full page load
      window.location.assign("/login?reset=1");
    } catch {
      setError(UNREACHABLE);
      setPending(false);
    }
  }

  if (invalid) return <InvalidResetLink />;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted text-[13.5px] leading-[1.65]">
        Pick a new password for your NextShop account. You&apos;ll use it to sign in from now on.
      </p>
      <form method="post" onSubmit={resetPassword} className="flex flex-col gap-[15px]">
        <div>
          <label htmlFor="reset-password" className="field-label">
            New password
          </label>
          <input
            id="reset-password"
            name="password"
            type="password"
            required
            minLength={MIN_PASSWORD}
            maxLength={128}
            autoComplete="new-password"
            aria-describedby="reset-password-hint"
            className="input"
          />
          <p id="reset-password-hint" className="text-subtle mt-1.5 text-[12px]">
            At least 8 characters.
          </p>
        </div>
        <div>
          <label htmlFor="reset-confirm" className="field-label">
            Confirm new password
          </label>
          <input
            id="reset-confirm"
            name="confirm"
            type="password"
            required
            minLength={MIN_PASSWORD}
            maxLength={128}
            autoComplete="new-password"
            className="input"
          />
        </div>
        {error && (
          <p role="alert" className="bg-deal-soft text-deal rounded px-[13px] py-[11px] text-[12.5px] leading-normal">
            {error}
          </p>
        )}
        <button type="submit" disabled={!hydrated || pending} className="btn btn-primary w-full disabled:opacity-70">
          {pending ? "Updating…" : "Update password"}
        </button>
      </form>
    </div>
  );
}
