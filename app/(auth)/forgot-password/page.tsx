import type { Metadata } from "next";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import ForgotPasswordForm from "./forgot-password-form";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <div className="page pt-6 pb-10">
      <div className="mx-auto my-3 flex max-w-[400px] flex-col gap-4">
        <h1 className="text-[26px] font-semibold tracking-[-0.02em]">Reset your password</h1>
        <ForgotPasswordForm />
        <p className="text-[13.5px]">
          <ZoneLink href="/login" className="text-accent underline">
            Back to sign in
          </ZoneLink>
        </p>
      </div>
    </div>
  );
}
