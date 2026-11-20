"use client";

import { useActionState, useState } from "react";
import type { Colour } from "@dmitra088/nextshop-web-kit/commerce/product";
import { HeartIcon } from "@dmitra088/nextshop-web-kit/ui/icons";
import Toast from "@dmitra088/nextshop-web-kit/ui/toast";
import { addToCart, toggleWishlist, type AddToCartState, type WishlistState } from "@/lib/actions";

/** Mirrors MAX_QTY in commerce/cart, kept local so the client bundle doesn't pull in the catalog. */
const MAX_QTY = 10;

type BuyBoxProps = {
  productId: string;
  priceLabel: string;
  colours: Colour[];
  saved: boolean;
  /** Active but with no stock: both Add to cart buttons are disabled and say so. Saving still works. */
  soldOut: boolean;
};

type ToastInfo = { at: number; text: string; ctaLabel: string; ctaHref: string };

/** The newest confirmation from either action. Older ones stay keyed as they were, so they don't show again. */
function latestToast(cart: AddToCartState, wish: WishlistState): ToastInfo | null {
  const toasts: ToastInfo[] = [];
  if (cart?.status === "added") {
    toasts.push({ at: cart.at, text: `${cart.name} added to cart`, ctaLabel: "View cart", ctaHref: "/cart" });
  }
  if (wish && wish.status !== "error") {
    toasts.push({
      at: wish.at,
      text: wish.status === "saved" ? "Saved to wishlist" : "Removed from wishlist",
      ctaLabel: "View wishlist",
      ctaHref: "/account/wishlist",
    });
  }
  return toasts.sort((a, b) => b.at - a.at)[0] ?? null;
}

/** An error is shown only while it's the newest outcome; a later success clears it. */
function latestError(cart: AddToCartState, wish: WishlistState) {
  const newest = [cart, wish].filter((state) => state !== null).sort((a, b) => b.at - a.at)[0];
  return newest?.status === "error" ? newest.message : "";
}

/**
 * Add to cart and save stay on the page: the header's cart count (or wishlist count) updates and pops, and a toast
 * offers the way on. On mobile the sticky buy bar replaces the tab bar; its buttons submit the forms above through the
 * form attribute. Saving needs an account, so a signed-out shopper is sent to sign in and back.
 */
export default function BuyBox({ productId, priceLabel, colours, saved, soldOut }: BuyBoxProps) {
  const [cart, addAction, adding] = useActionState<AddToCartState, FormData>(addToCart, null);
  const [wish, wishAction, saving] = useActionState<WishlistState, FormData>(toggleWishlist, null);
  const [colour, setColour] = useState(colours[0]?.name);
  const [qty, setQty] = useState(1);

  const toast = latestToast(cart, wish);
  const error = latestError(cart, wish);

  return (
    <>
      <form
        id="buy-form"
        action={addAction}
        // The quantity is already in the submitted form data; the stepper starts over for the next add.
        onSubmit={() => setQty(1)}
        className="flex flex-col gap-[18px]"
      >
        <input type="hidden" name="productId" value={productId} />
        <input type="hidden" name="qty" value={qty} />

        {colours.length > 0 && (
          <fieldset>
            {/* As in the design: the prefix in capitals, the colour name as written. */}
            <legend className="label-mono mb-[9px] normal-case">COLOUR — {colour}</legend>
            <div className="flex flex-wrap gap-[9px]">
              {colours.map((option) => (
                <label key={option.name} className="cursor-pointer">
                  <input
                    type="radio"
                    name="colour"
                    value={option.name}
                    checked={colour === option.name}
                    onChange={() => setColour(option.name)}
                    className="peer sr-only"
                  />
                  {/* A 40% ink edge keeps very dark and very light swatches visible (3:1+) on the card in both themes. */}
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: option.hex }}
                    className="border-ink/40 peer-checked:outline-ink peer-focus-visible:ring-accent block size-[34px] rounded-[5px] border peer-checked:outline-2 peer-checked:outline-offset-2 peer-focus-visible:ring-2"
                  />
                  <span className="sr-only">{option.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div className="flex flex-wrap gap-2.5">
          {/* Content-box sizing, as in the design: 48px inside the border, so the stepper stands 2px taller. */}
          <div
            role="group"
            aria-label="Quantity"
            className="border-line-3 box-content flex h-12 items-center rounded-[5px] border"
          >
            <button
              type="button"
              onClick={() => setQty((n) => Math.max(1, n - 1))}
              disabled={qty <= 1}
              aria-label="Decrease quantity"
              className="text-muted disabled:text-faint h-full cursor-pointer px-[15px] text-[17px] disabled:cursor-default"
            >
              −
            </button>
            <span aria-live="polite" className="box-content min-w-5 px-1 text-center text-[14px] font-semibold">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty((n) => Math.min(MAX_QTY, n + 1))}
              disabled={qty >= MAX_QTY}
              aria-label="Increase quantity"
              className="text-muted disabled:text-faint h-full cursor-pointer px-[15px] text-[17px] disabled:cursor-default"
            >
              +
            </button>
          </div>
          <button
            type="submit"
            disabled={adding || soldOut}
            className="btn btn-primary min-w-[170px] flex-1 disabled:opacity-70"
          >
            {soldOut ? "Out of stock" : adding ? "Adding…" : "Add to cart"}
          </button>
        </div>
      </form>

      {/* Present but visually hidden while empty, so screen readers announce an error when one arrives. */}
      <p role="status" className={error ? "text-deal -mt-2 text-[13px] leading-normal" : "sr-only"}>
        {error}
      </p>

      {/* Desktop only; on mobile the buy bar's heart submits this form. */}
      <form id="wishlist-form" action={wishAction} className="hidden md:block">
        <input type="hidden" name="productId" value={productId} />
        <button
          type="submit"
          disabled={saving}
          aria-pressed={saved}
          className="btn btn-secondary w-full gap-2.5 disabled:opacity-70"
        >
          <HeartIcon className={saved ? "size-[19px] fill-current" : "size-[19px]"} />
          {saved ? "Saved to wishlist ✓" : "Save to wishlist"}
        </button>
      </form>

      <div className="border-line-2 bg-card fixed inset-x-0 bottom-0 z-[45] flex items-center gap-2.5 border-t px-4 pt-3 pb-5 shadow-[0_-4px_18px_rgba(0,0,0,0.08)] md:hidden">
        <button
          type="submit"
          form="wishlist-form"
          disabled={saving}
          aria-pressed={saved}
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
          className="border-line-3 bg-card text-ink flex h-12 w-[52px] flex-none cursor-pointer items-center justify-center rounded-md border disabled:opacity-70"
        >
          <HeartIcon className={saved ? "size-[21px] fill-current" : "size-[21px]"} />
        </button>
        <button
          type="submit"
          form="buy-form"
          disabled={adding || soldOut}
          className="btn btn-primary h-12 flex-1 disabled:opacity-70"
        >
          {soldOut ? "Out of stock" : adding ? "Adding…" : `Add to cart · ${priceLabel}`}
        </button>
      </div>

      {toast && (
        <Toast key={toast.at} text={toast.text} ctaLabel={toast.ctaLabel} ctaHref={toast.ctaHref} aboveBuyBar />
      )}
    </>
  );
}
