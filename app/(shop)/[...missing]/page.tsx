import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Page not found" };

// The site-wide 404. Every path no other zone claims reaches the storefront, and any it doesn't serve lands here, so
// the 404 renders inside the storefront shell (header, footer, tab bar) as the design shows: "The header and footer
// stay put so you are never stranded." Static routes (/login, /healthz, /favicon.ico…) still match first.
export default function MissingPage(): never {
  notFound();
}
