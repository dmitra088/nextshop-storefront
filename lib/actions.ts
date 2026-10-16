"use server";

import { requireUser } from "@dmitra088/nextshop-web-kit/auth/server";
import { MAX_QTY, clampQty, sameLine, type CartLine } from "@dmitra088/nextshop-web-kit/commerce/cart";
import { getProduct, shortName } from "@dmitra088/nextshop-web-kit/commerce/catalog";
import { formatDate } from "@dmitra088/nextshop-web-kit/commerce/format";
import { statusLabel } from "@dmitra088/nextshop-web-kit/commerce/orders";
import { getCartLines, writeCartLines } from "@dmitra088/nextshop-web-kit/server/cart";
import { findOrderForGuest } from "@dmitra088/nextshop-web-kit/server/orders";
import { getWishlistIds, writeWishlistIds } from "@dmitra088/nextshop-web-kit/server/wishlist";
import { isAuthUnavailable } from "./session";

// Server Actions are public POST endpoints: every input is untrusted, and an action that needs a signed-in shopper
// checks the session itself rather than trusting the proxy or the page that rendered the form.

/** A trimmed form field, capped so a hand-made POST can't push megabytes through the parsers. */
const text = (formData: FormData, key: string, max = 320) => {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
};

const UNAVAILABLE = "This product is no longer available.";

// ── Decide: product page ─────────────────────────────────────────────────────────

/** `at` is when the action finished; the page keys its toast on it, so a repeat of the same message shows again. */
export type AddToCartState =
  { status: "added"; at: number; name: string; qty: number } | { status: "error"; at: number; message: string } | null;

/** Adds a product (and colour) to the cart cookie. Public: the cart doesn't need an account. */
export async function addToCart(_state: AddToCartState, formData: FormData): Promise<AddToCartState> {
  const at = Date.now();
  const product = getProduct(text(formData, "productId"));
  if (!product) return { status: "error", at, message: UNAVAILABLE };

  const colour = product.colours?.find((c) => c.name === text(formData, "colour"))?.name ?? product.colours?.[0]?.name;
  const qty = clampQty(formData.get("qty"));
  const line: CartLine = colour ? { productId: product.id, qty, colour } : { productId: product.id, qty };

  const lines = await getCartLines();
  const existing = lines.find((other) => sameLine(other, line));
  if (existing && existing.qty >= MAX_QTY) {
    return { status: "error", at, message: `You already have the maximum of ${MAX_QTY} in your cart.` };
  }
  if (existing) existing.qty = Math.min(MAX_QTY, existing.qty + qty);
  else lines.push(line);

  // The store caps lines and bytes by dropping the newest, so check the line actually made it in.
  const stored = await writeCartLines(lines);
  if (!stored.some((other) => sameLine(other, line))) {
    return { status: "error", at, message: "Your cart is full. Remove something to make room for this." };
  }
  return { status: "added", at, name: shortName(product), qty };
}

export type WishlistState =
  { status: "saved" | "removed"; at: number } | { status: "error"; at: number; message: string } | null;

/**
 * Saves or unsaves a product. The wishlist belongs to an account, so a signed-out shopper is sent to sign in and
 * brought back to this product page.
 */
export async function toggleWishlist(_state: WishlistState, formData: FormData): Promise<WishlistState> {
  const at = Date.now();
  const product = getProduct(text(formData, "productId"));
  if (!product) return { status: "error", at, message: UNAVAILABLE };

  try {
    await requireUser(`/products/${product.id}`);
  } catch (error) {
    // requireUser's redirect is thrown too; only an auth-service outage is handled here.
    if (!isAuthUnavailable(error)) throw error;
    return { status: "error", at, message: "We couldn't check your sign-in just now. Please try again in a moment." };
  }

  const ids = await getWishlistIds();
  if (ids.includes(product.id)) {
    await writeWishlistIds(ids.filter((id) => id !== product.id));
    return { status: "removed", at };
  }
  const stored = await writeWishlistIds([...ids, product.id]);
  if (!stored.includes(product.id)) {
    return { status: "error", at, message: "Your wishlist is full. Remove something to make room for this." };
  }
  return { status: "saved", at };
}

// ── Guest tracking ───────────────────────────────────────────────────────────────

export type TrackState =
  { status: "found"; id: string; label: string; placed: string; items: string[] } | { status: "missing" } | null;

/** /track: the order number plus the email it was placed with. Public by design: no sign-in needed. */
export async function trackOrder(_state: TrackState, formData: FormData): Promise<TrackState> {
  const order = await findOrderForGuest(text(formData, "order", 32), text(formData, "email"));
  if (!order) return { status: "missing" };
  return {
    status: "found",
    id: order.id,
    label: statusLabel(order),
    placed: formatDate(order.placedAt),
    items: order.items.map((item) => `${item.name} × ${item.qty}`),
  };
}
