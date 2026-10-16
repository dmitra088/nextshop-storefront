import type { ReactNode } from "react";
import { Suspense } from "react";
import SiteFooter from "@dmitra088/nextshop-web-kit/ui/site-footer";
import ThemeToggle from "@dmitra088/nextshop-web-kit/ui/theme-toggle";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import AuthHeaderLink from "@/components/auth-header-link";

// Zone 0 · Access. A gate, not a destination: logo only (plus sign-in's "Create an account" link and the theme toggle),
// reduced footer, and every form returns the user to ?next=. Each page sets its own width.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* The design's bar is 16px + the 25px logo line + 16px; the theme toggle sits inside that height. Below sm the
          gaps tighten so "New here? Create an account" still fits beside the toggle at 375px. */}
      <header className="border-line-1 bg-card border-b">
        <div className="page flex h-[57px] items-center gap-3 sm:gap-4">
          <ZoneLink href="/" className="mr-auto text-[19px] font-bold tracking-[-0.02em]">
            NextShop
          </ZoneLink>
          <Suspense>
            <AuthHeaderLink />
          </Suspense>
          <ThemeToggle />
        </div>
      </header>
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter variant="reduced" />
    </>
  );
}
