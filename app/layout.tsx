import type { Metadata } from "next";
import type { ReactNode } from "react";
import RootDocument from "@dmitra088/nextshop-web-kit/ui/root-document";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { template: "%s | NextShop", default: "NextShop" },
  description: "Twelve departments, 5,000+ products, free 30-day returns on everything.",
};

// The server always renders light; RootDocument's inline script switches data-theme to the saved theme before first
// paint. Each route group adds its own chrome: the full storefront shell for (shop), the sign-in bar for (auth).
export default function RootLayout({ children }: { children: ReactNode }) {
  return <RootDocument fontClassName={fontVariables}>{children}</RootDocument>;
}
