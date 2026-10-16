import { hrefWith, type CatalogQuery } from "@dmitra088/nextshop-web-kit/commerce/catalog-query";
import { formatPrice } from "@dmitra088/nextshop-web-kit/commerce/format";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";

function priceLabel({ min, max }: CatalogQuery) {
  if (min && max) return `${formatPrice(min)} – ${formatPrice(max)}`;
  return min ? `From ${formatPrice(min)}` : `Up to ${formatPrice(max ?? 0)}`;
}

/** Whether any facet is narrowing the listing (the search term counts only where it's a filter, not the page). */
export function hasActiveFilters(query: CatalogQuery, queryIsFilter: boolean) {
  return Boolean(
    (queryIsFilter && query.q) || query.types.length || query.min || query.max || query.rating || query.deals
  );
}

/** The listing with every facet removed. On /search the term stays: it is the page, not a filter. */
export function clearFiltersHref(pathname: string, query: CatalogQuery, queryIsFilter: boolean) {
  return hrefWith(pathname, query, {
    q: queryIsFilter ? "" : query.q,
    types: [],
    min: undefined,
    max: undefined,
    rating: undefined,
    deals: false,
  });
}

/** One removable chip per active facet. Facets refine in place, so removing one keeps the others. */
export default function ActiveFilters({
  pathname,
  query,
  typeLabels = {},
  queryIsFilter,
}: {
  pathname: string;
  query: CatalogQuery;
  typeLabels?: Record<string, string>;
  /** On category pages a search term narrows the page, so it gets a chip. On /search it *is* the page. */
  queryIsFilter: boolean;
}) {
  const chips: { key: string; label: string; href: string }[] = [];
  if (queryIsFilter && query.q)
    chips.push({ key: "q", label: `“${query.q}”`, href: hrefWith(pathname, query, { q: "" }) });
  for (const type of query.types) {
    const types = query.types.filter((t) => t !== type);
    chips.push({ key: `type-${type}`, label: typeLabels[type] ?? type, href: hrefWith(pathname, query, { types }) });
  }
  if (query.min || query.max) {
    chips.push({
      key: "price",
      label: priceLabel(query),
      href: hrefWith(pathname, query, { min: undefined, max: undefined }),
    });
  }
  if (query.rating) {
    const label = `${query.rating} stars & up`;
    chips.push({ key: "rating", label, href: hrefWith(pathname, query, { rating: undefined }) });
  }
  if (query.deals) chips.push({ key: "deals", label: "Deals", href: hrefWith(pathname, query, { deals: false }) });

  if (!chips.length) return null;

  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <ZoneLink
          key={chip.key}
          href={chip.href}
          className="bg-accent-soft text-accent-strong flex items-center gap-2 rounded-full px-3 py-[7px] text-[12.5px] hover:underline"
        >
          {chip.label}
          <span aria-hidden="true" className="text-accent-dim">
            ✕
          </span>
          <span className="sr-only">(remove filter)</span>
        </ZoneLink>
      ))}
      <ZoneLink
        href={clearFiltersHref(pathname, query, queryIsFilter)}
        className="text-subtle hover:text-ink px-1 py-[7px] text-[12.5px] hover:underline"
      >
        Clear all
      </ZoneLink>
    </div>
  );
}
