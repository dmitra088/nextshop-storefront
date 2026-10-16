"use client";

import { usePathname, useSearchParams } from "next/navigation";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import { safeNext } from "@dmitra088/nextshop-web-kit/zones";

/**
 * The access zone's top-bar link. Only sign-in has one, the way to register, and it carries ?next= along. Layouts don't
 * receive searchParams, so this reads the URL on the client; render it inside <Suspense>.
 */
export default function AuthHeaderLink() {
  const pathname = usePathname();
  const next = safeNext(useSearchParams()?.get("next"), "");
  if (pathname !== "/login") return null;

  return (
    <p className="text-muted text-[13px]">
      {/* Narrower than 375px there's no room for it beside the logo and the theme toggle. */}
      <span className="max-[375px]:hidden">New here? </span>
      <ZoneLink
        href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
        className="text-accent font-semibold underline"
      >
        Create an account
      </ZoneLink>
    </p>
  );
}
