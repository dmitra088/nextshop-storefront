import type { ReactNode } from "react";
import StorefrontShell from "@dmitra088/nextshop-web-kit/ui/storefront-shell";

// Discover and Decide carry the full chrome: utility bar, six-slot header, department row, full footer and, on mobile,
// the tab bar (the product page swaps it for its buy bar). Cart count, subtotal and wishlist count come from
// getShellData(), which renders signed out if auth-service is down.
export default function ShopLayout({ children }: { children: ReactNode }) {
  return <StorefrontShell>{children}</StorefrontShell>;
}
