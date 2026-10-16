import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { SearchParams } from "@dmitra088/nextshop-web-kit/commerce/catalog-query";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import { loginHref, safeNext } from "@dmitra088/nextshop-web-kit/zones";
import { sessionOrNull } from "@/lib/session";
import RegisterForm from "./register-form";

export const metadata: Metadata = { title: "Create account" };

type RegisterPageProps = { searchParams: Promise<SearchParams> };

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const next = safeNext((await searchParams).next, "");
  if (await sessionOrNull()) redirect(next || "/account");

  return (
    <div className="page pt-6 pb-10">
      <div className="mx-auto w-full max-w-sm pt-6 pb-12">
        <h1 className="text-[26px] font-semibold tracking-[-0.02em]">Create an account</h1>
        <p className="text-muted mt-1.5 text-sm leading-[1.65]">
          Track orders, start returns and keep a wishlist across devices.
        </p>

        <RegisterForm next={next} />

        <p className="text-muted mt-6 text-[14px]">
          Already have an account?{" "}
          <ZoneLink href={next ? loginHref(next) : "/login"} className="text-accent underline">
            Sign in
          </ZoneLink>
        </p>
      </div>
    </div>
  );
}
