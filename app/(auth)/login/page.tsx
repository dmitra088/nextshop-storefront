import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { SearchParams } from "@dmitra088/nextshop-web-kit/commerce/catalog-query";
import { getCheckout } from "@dmitra088/nextshop-web-kit/server/checkout";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import { safeNext } from "@dmitra088/nextshop-web-kit/zones";
import { checkoutStepFor } from "@/lib/checkout-step";
import { sessionOrNull } from "@/lib/session";
import LoginForm from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

type LoginPageProps = { searchParams: Promise<SearchParams> };

const BENEFITS = [
  "Order history and reorder in one click",
  "Saved addresses and payment methods",
  "Self-serve returns without contacting support",
];

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

// Zone 0 · Sign in. Google first, email second, both returning to ?next=. The left column says why checkout needs an
// account and offers guest tracking as the way out.
export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const next = safeNext(params.next, "");
  // Only a session auth-service vouches for moves a shopper on; a stale or junk cookie never does (no redirect loop).
  if (await sessionOrNull()) redirect(next || "/account");

  const step = checkoutStepFor(next, await getCheckout());
  // Better Auth sends the Google flow's failures back here as ?error=<code> (errorCallbackURL).
  const errorCode = first(params.error)?.slice(0, 64);

  return (
    <div className="page pt-6 pb-10">
      <div className="mx-auto my-3 grid max-w-[1000px] grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] items-start gap-12">
        <div className="flex min-w-0 flex-col gap-5">
          <h1 className="text-[33px] leading-[1.15] font-semibold tracking-[-0.025em] text-pretty">
            {step ? "Sign in to check out" : "Sign in to NextShop"}
          </h1>
          <p className="text-muted max-w-[42ch] text-[15px] leading-[1.65] text-pretty">
            {step
              ? "Checkout requires an account so orders, addresses, and returns stay attached to a person. Google sign-in makes that one tap instead of a form."
              : "Your orders, addresses, and returns, all in one place. With Google, signing in is one tap instead of a form."}
          </p>
          <ul className="flex flex-col gap-3">
            {BENEFITS.map((benefit) => (
              <li key={benefit} className="text-muted flex gap-3 text-[13.5px] leading-[1.55]">
                <span aria-hidden="true" className="text-ink font-semibold">
                  ✓
                </span>
                {benefit}
              </li>
            ))}
          </ul>
          {/* box-content: the design's 44ch is the text width, inside the padding and border. */}
          <p className="border-line-2 text-muted box-content max-w-[44ch] rounded-[5px] border px-[18px] py-4 text-[13px] leading-[1.6]">
            <strong className="text-ink font-semibold">Just tracking a parcel?</strong> No account needed —{" "}
            <ZoneLink href="/track" className="text-accent underline">
              track your order
            </ZoneLink>{" "}
            with the order number and email.
          </p>
        </div>

        <div className="card flex min-w-0 flex-col gap-[15px] rounded-lg p-7">
          <div className="flex flex-col gap-[5px]">
            <h2 className="text-[19px] font-semibold tracking-[-0.01em]">Sign in</h2>
            <p className="text-muted text-[13px]">
              {step ? `Returning to checkout · step ${step} of 3` : "Welcome back."}
            </p>
          </div>
          <LoginForm next={next} errorCode={errorCode} passwordReset={first(params.reset) === "1"} />
        </div>
      </div>
    </div>
  );
}
