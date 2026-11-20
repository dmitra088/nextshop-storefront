import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getProduct } from "@dmitra088/nextshop-web-kit/api/catalog";
import {
  addDays,
  formatCount,
  formatPrice,
  formatWeekdayDate,
  stars,
} from "@dmitra088/nextshop-web-kit/commerce/format";
import { discountPercent, productTaxonomy, shortName } from "@dmitra088/nextshop-web-kit/commerce/product";
import { getWishlistIds } from "@dmitra088/nextshop-web-kit/server/wishlist";
import Breadcrumbs from "@dmitra088/nextshop-web-kit/ui/breadcrumbs";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import BuyBox from "./buy-box";
import ProductTabs from "./product-tabs";

type ProductPageProps = { params: Promise<{ productId: string }> };

/** Stock from 1 up to this shows "Only N left", the same range as the cart's low_stock (api.md). */
const LOW_STOCK_MAX = 5;

/**
 * The page and its metadata read the product once per request. catalogFetch's timeout signal opts the fetch out of
 * Next's request memoization, so React's cache shares the call instead. An unknown, draft or malformed id is
 * undefined; a malformed one never reaches catalog-service.
 */
const productById = cache(getProduct);

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const product = await productById((await params).productId);
  return { title: product ? shortName(product) : "Product not found" };
}

/** Zone 2 · Decide. A terminus, not a branch: sub-content stays on this route as tabs with hash anchors. */
export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { productId } = await params;
  const product = await productById(productId);
  if (!product) notFound();

  const { trail } = productTaxonomy(product);
  // The product's own category, the last breadcrumb.
  const shelf = trail[trail.length - 1];
  // An archived product still opens, so links from old orders and wishlists keep working, but it can't be bought.
  const buyable = product.status === "active";
  // Stock can be up to 30 s old here (catalogFetch's cache); placing the order is what checks it.
  const lowStock = buyable && product.stock >= 1 && product.stock <= LOW_STOCK_MAX;
  // The wishlist is still the demo cookie. Saving is part of the buy box, so an unbuyable product doesn't read it.
  const saved = buyable && (await getWishlistIds()).includes(product.id);
  const deliveryDate = formatWeekdayDate(addDays(new Date(), 7).toISOString());

  return (
    <div className="page pt-6 pb-10">
      {/* Breadcrumbs follow taxonomy, not history: the same trail whether the shopper came from search or browse. */}
      <Breadcrumbs parents={trail} current={shortName(product)} />

      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_340px] lg:grid-cols-[88px_minmax(0,1fr)_400px] lg:gap-[26px]">
        <ul aria-hidden="true" className="hidden flex-col gap-2.5 lg:flex">
          {[0, 1, 2, 3].map((i) => (
            <li
              key={i}
              className={`stripes aspect-square rounded ${i === 0 ? "border-ink border-[1.5px]" : "border-line-2 border"}`}
            />
          ))}
        </ul>
        <div aria-hidden="true" className="stripes aspect-square min-w-0 rounded-md" />

        <div className="flex min-w-0 flex-col gap-[18px]">
          <div>
            <p className="text-subtle mb-1.5 text-[12.5px]">{product.brand}</p>
            <h1 className="mb-2 text-[22px] leading-[1.2] font-semibold tracking-[-0.02em] text-pretty md:text-[26px]">
              {product.name}
            </h1>
            <p className="text-muted text-[13px]">
              <span aria-hidden="true">{stars(product.rating)}</span>
              <span className="sr-only">Rated</span> {product.rating} ·{" "}
              <ZoneLink href="#reviews" className="text-accent hover:text-accent-strong underline">
                {formatCount(product.reviews)} reviews
              </ZoneLink>
            </p>
          </div>

          <div className="border-line-2 flex flex-wrap items-baseline gap-3 border-b pb-[18px]">
            <span className="text-[30px] font-semibold tracking-[-0.02em]">{formatPrice(product.price)}</span>
            {product.compareAt && (
              <>
                <s className="text-subtle text-[14px]">
                  <span className="sr-only">Was </span>
                  {formatPrice(product.compareAt)}
                </s>
                <span className="bg-deal-soft text-deal rounded-[3px] px-2 py-[5px] text-[12px] font-semibold">
                  SAVE {discountPercent(product)}%
                </span>
              </>
            )}
            {lowStock && <p className="text-deal basis-full text-[13px] font-semibold">Only {product.stock} left</p>}
          </div>

          {buyable ? (
            <BuyBox
              productId={product.id}
              priceLabel={formatPrice(product.price)}
              colours={product.colours ?? []}
              saved={saved}
              soldOut={product.stock === 0}
            />
          ) : (
            // No Add to cart and no Save. The rest of the page stays, so the shopper can still read about it.
            <div className="border-line-2 flex flex-col gap-1.5 rounded-[5px] border p-4">
              <p className="text-[15px] font-semibold">No longer available</p>
              <p className="text-muted text-[13px] leading-normal">
                This product can&apos;t be ordered any more. Find something similar in{" "}
                <ZoneLink href={shelf.href} className="text-accent hover:text-accent-strong underline">
                  {shelf.label}
                </ZoneLink>
                .
              </p>
            </div>
          )}

          <div className="border-line-2 text-muted flex flex-col gap-[9px] rounded-[5px] border p-4 text-[13px] leading-normal">
            <p>
              <strong className="text-ink font-semibold">Free delivery</strong> {deliveryDate}
            </p>
            <p>
              <strong className="text-ink font-semibold">Free returns</strong> within 30 days
            </p>
            <p>
              <strong className="text-ink font-semibold">Sold by</strong> {product.brand} · 98% positive
            </p>
          </div>
        </div>
      </div>

      <ProductTabs
        labels={{ reviews: `Reviews · ${formatCount(product.reviews)}` }}
        panels={{
          overview: (
            <p className="text-muted max-w-[78ch] text-[14.5px] leading-[1.7]">
              {product.name} from {product.brand}. Part of our {trail.map((node) => node.label).join(" › ")} range,
              rated {product.rating} out of 5 by {formatCount(product.reviews)} shoppers. Every order ships free and can
              be returned within 30 days.
            </p>
          ),
          specifications: (
            <dl className="grid max-w-xl grid-cols-[160px_minmax(0,1fr)] gap-x-6 gap-y-3 text-[14px]">
              <dt className="text-subtle">Brand</dt>
              <dd>{product.brand}</dd>
              <dt className="text-subtle">Category</dt>
              <dd>{trail.map((node) => node.label).join(" / ")}</dd>
              {product.colours && (
                <>
                  <dt className="text-subtle">Colours</dt>
                  <dd>{product.colours.map((colour) => colour.name).join(", ")}</dd>
                </>
              )}
              <dt className="text-subtle">Item number</dt>
              <dd className="font-mono">NS-{product.id.padStart(5, "0")}</dd>
            </dl>
          ),
          reviews: (
            <div className="flex items-center gap-5">
              <span className="text-[40px] font-semibold tracking-[-0.02em]">{product.rating.toFixed(1)}</span>
              <div className="text-muted text-[14px]">
                <p aria-hidden="true" className="text-ink text-[16px]">
                  {stars(product.rating)}
                </p>
                <p>Based on {formatCount(product.reviews)} reviews from verified buyers.</p>
              </div>
            </div>
          ),
          shipping: (
            <p className="text-muted max-w-[78ch] text-[14.5px] leading-[1.7]">
              Free standard delivery on every order, usually within 5–7 days. Changed your mind? Returns are free within
              30 days — start one from{" "}
              <ZoneLink href="/account/orders" className="text-accent underline">
                Your orders
              </ZoneLink>
              .
            </p>
          ),
        }}
      />
    </div>
  );
}
