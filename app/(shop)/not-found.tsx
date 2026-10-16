import type { Metadata } from "next";
import NotFoundContent from "@dmitra088/nextshop-web-kit/ui/not-found-content";

export const metadata: Metadata = { title: "Page not found" };

// Unknown products, categories and paths keep the storefront chrome, so browsing is still one click away.
export default function ShopNotFound() {
  return <NotFoundContent />;
}
