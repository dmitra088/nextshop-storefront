"use client";

import { useState, type FormEvent } from "react";
import { authClient, authErrorMessage } from "@dmitra088/nextshop-web-kit/auth/client";
import { safeNext } from "@dmitra088/nextshop-web-kit/zones";
import { UNREACHABLE } from "@/lib/auth-errors";
import { useHydrated } from "@/lib/use-hydrated";

const MIN_PASSWORD = 8;

/** Email sign-up through Better Auth's client; auth-service signs the new account in, then ?next= loads in full. */
export default function RegisterForm({ next }: { next: string }) {
  const destination = safeNext(next, "") || "/account";
  const hydrated = useHydrated();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (!name || !email.includes("@") || password.length < MIN_PASSWORD) {
      setError("Enter your name, a valid email and a password of at least 8 characters.");
      return;
    }

    setPending(true);
    setError("");
    try {
      const { error: signUpError } = await authClient.signUp.email({ name, email, password });
      if (signUpError) {
        setError(authErrorMessage(signUpError));
        setPending(false);
        return;
      }
      window.location.assign(destination);
    } catch {
      setError(UNREACHABLE);
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={register} className="mt-6 flex flex-col gap-4">
      <div>
        <label htmlFor="register-name" className="field-label">
          Full name
        </label>
        <input id="register-name" name="name" required maxLength={100} autoComplete="name" className="input" />
      </div>
      <div>
        <label htmlFor="register-email" className="field-label">
          Email
        </label>
        <input
          id="register-email"
          name="email"
          type="email"
          required
          maxLength={320}
          autoComplete="email"
          className="input"
        />
      </div>
      <div>
        <label htmlFor="register-password" className="field-label">
          Password
        </label>
        <input
          id="register-password"
          name="password"
          type="password"
          required
          minLength={MIN_PASSWORD}
          maxLength={128}
          autoComplete="new-password"
          aria-describedby="register-password-hint"
          className="input"
        />
        <p id="register-password-hint" className="text-subtle mt-1.5 text-[12px]">
          At least 8 characters.
        </p>
      </div>
      {error && (
        <p role="alert" className="bg-deal-soft text-deal rounded-md p-3 text-sm leading-normal">
          {error}
        </p>
      )}
      <button type="submit" disabled={!hydrated || pending} className="btn btn-primary w-full disabled:opacity-70">
        {pending ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
