import { connection } from "next/server";
import { listProducts } from "@dmitra088/nextshop-web-kit/api/catalog";
import DepartmentTiles from "@dmitra088/nextshop-web-kit/ui/department-tiles";
import { ProductGrid } from "@dmitra088/nextshop-web-kit/ui/product-card";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";

// Now that the header, rail and footer carry navigation, the home page is free to merchandise. No breadcrumb: it is the root.

function SectionHeading({
  id,
  title,
  href,
  linkLabel,
}: {
  id: string;
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-4 flex items-baseline gap-4">
      {/* Arbitrary sizes keep the design's normal line-height; text-xl / text-sm would add Tailwind's leading. */}
      <h2 id={id} className="text-[20px] font-semibold tracking-[-0.01em]">
        {title}
      </h2>
      {href && (
        <ZoneLink href={href} className="text-accent hover:text-accent-strong ml-auto text-[14px] hover:underline">
          {linkLabel}
        </ZoneLink>
      )}
    </div>
  );
}

export default async function HomePage() {
  // Rendered per request, and never by next build: the build renders a page alongside its layout, so the shell's
  // request reads alone wouldn't stop this page calling catalog-service from the build machine.
  await connection();
  // Both rails come from catalog-service: the first four products on sale in id order, and the eight with the most
  // reviews ("reviews" is an API-only sort, never in the sort select).
  const [deals, popular] = await Promise.all([
    listProducts({ deals: true, pageSize: 4 }),
    listProducts({ sort: "reviews", pageSize: 8 }),
  ]);

  return (
    <div className="page flex flex-col gap-12 pt-6 pb-10">
      <section
        aria-labelledby="hero-title"
        className="stripes flex min-h-[220px] flex-col justify-end gap-4 rounded-lg p-6 md:min-h-[340px] md:p-10"
      >
        <p className="label-mono">Autumn edit</p>
        <h1
          id="hero-title"
          className="max-w-[18ch] text-[32px] leading-[1.05] font-semibold tracking-[-0.03em] text-pretty md:text-[52px]"
        >
          New season. Free 30-day returns on everything.
        </h1>
        <div className="flex flex-wrap gap-3">
          <ZoneLink href="/products?deals=1" className="btn btn-primary">
            Shop today&apos;s deals
          </ZoneLink>
          <ZoneLink href="/products?sort=newest" className="btn btn-secondary">
            New arrivals
          </ZoneLink>
        </div>
      </section>

      <section id="departments" aria-labelledby="departments-heading" className="scroll-mt-6">
        <SectionHeading id="departments-heading" title="Shop by department" />
        <DepartmentTiles />
      </section>

      <section aria-labelledby="deals-heading">
        <SectionHeading id="deals-heading" title="Today's deals" href="/products?deals=1" linkLabel="See all deals" />
        <ProductGrid products={deals.items} />
      </section>

      <section aria-labelledby="popular-heading">
        <SectionHeading
          id="popular-heading"
          title="Popular right now"
          href="/products?sort=rating"
          linkLabel="Top rated"
        />
        <ProductGrid products={popular.items} />
      </section>
    </div>
  );
}
