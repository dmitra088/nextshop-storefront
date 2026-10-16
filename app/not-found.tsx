import type { Metadata } from "next";
import NotFoundContent from "@dmitra088/nextshop-web-kit/ui/not-found-content";

export const metadata: Metadata = { title: "Page not found" };

// Renders inside the root layout only, so it brings its own logo and theme toggle. Next renders this boundary with
// every page, so it must stay cheap (no cookies, no session): the design's chrome-ful 404 for unmatched URLs comes from
// the (shop) catch-all route instead, which calls notFound() inside the storefront shell.
export default function NotFound() {
  return <NotFoundContent standalone />;
}
