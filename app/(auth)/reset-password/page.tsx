import type { Metadata } from "next";
import type { SearchParams } from "@dmitra088/nextshop-web-kit/commerce/catalog-query";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import ResetPasswordForm, { InvalidResetLink } from "./reset-password-form";

export const metadata: Metadata = { title: "Choose a new password" };

type ResetPasswordPageProps = { searchParams: Promise<SearchParams> };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/**
 * Not in the design: the landing page for the emailed reset link, styled like Forgot password. auth-service checks
 * the token at /api/auth/reset-password/<token> and sends the shopper here with ?token=…, or with ?error=INVALID_TOKEN
 * when it's unknown or expired.
 */
export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const params = await searchParams;
  const token = first(params.token)?.trim() ?? "";
  const usable = token !== "" && first(params.error) === undefined;

  return (
    <div className="page pt-6 pb-10">
      <div className="mx-auto my-3 flex max-w-[400px] flex-col gap-4">
        <h1 className="text-[26px] font-semibold tracking-[-0.02em]">Choose a new password</h1>
        {usable ? <ResetPasswordForm token={token} /> : <InvalidResetLink />}
        <p className="text-[13.5px]">
          <ZoneLink href="/login" className="text-accent underline">
            Back to sign in
          </ZoneLink>
        </p>
      </div>
    </div>
  );
}
