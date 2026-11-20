import type { ComponentProps, ReactNode } from "react";
import type { ProductPage } from "@dmitra088/nextshop-web-kit/api/catalog";
import { hrefWith, SORTS, toSearchParams, type CatalogQuery } from "@dmitra088/nextshop-web-kit/commerce/catalog-query";
import { formatCount } from "@dmitra088/nextshop-web-kit/commerce/format";
import Breadcrumbs from "@dmitra088/nextshop-web-kit/ui/breadcrumbs";
import { ProductGrid } from "@dmitra088/nextshop-web-kit/ui/product-card";
import ActiveFilters, { clearFiltersHref, hasActiveFilters } from "./active-filters";
import EmptyResults from "./empty-results";
import FilterSheet from "./filter-sheet";
import Pagination from "./pagination";
import SortSelect from "./sort-select";

type CatalogViewProps = {
  pathname: string;
  query: CatalogQuery;
  /** One page from catalog-service. Its `page` is clamped by the service, so a page past the end shows the last. */
  result: ProductPage;
  title: string;
  breadcrumbs: ComponentProps<typeof Breadcrumbs>;
  /** Left-column content: department navigation and facets. On mobile it opens as the filter sheet. */
  rail: ReactNode;
  typeLabels?: Record<string, string>;
  queryIsFilter?: boolean;
  /** What to say when nothing matches. */
  empty: { title: string; body: string };
};

const sortOptions = Object.entries(SORTS) as [string, string][];

/** The shared listing template behind category pages, /products and /search: rail, breadcrumb, facets, grid. */
export default function CatalogView({
  pathname,
  query,
  result,
  title,
  breadcrumbs,
  rail,
  typeLabels,
  queryIsFilter = true,
  empty,
}: CatalogViewProps) {
  // Sorting keeps every other facet; it only resets paging.
  const sortPreserve = [...toSearchParams({ ...query, sort: "relevance", page: 1 }).entries()];
  const resultLabel = `${formatCount(result.total)} ${result.total === 1 ? "product" : "products"}`;
  const filterCount = query.types.length + (query.min ? 1 : 0) + (query.max ? 1 : 0) + (query.rating ? 1 : 0);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] items-start">
      <aside
        aria-label="Browse and filter"
        className="border-line-1 hidden w-[248px] flex-none self-stretch border-r px-[22px] py-6 md:block"
      >
        <div className="flex flex-col gap-[26px]">{rail}</div>
      </aside>

      <div className="min-w-0 flex-1 px-4 pt-6 pb-10 md:px-8">
        <Breadcrumbs {...breadcrumbs} />

        <div className="mb-5 flex flex-wrap items-end gap-4">
          <h1 className="text-[29px] font-semibold tracking-[-0.02em] text-pretty">{title}</h1>
          <span className="text-subtle pb-1 text-[14px]">{resultLabel}</span>
          <span aria-hidden="true" className="flex-1" />
          <FilterSheet filterCount={filterCount} resultLabel={resultLabel}>
            {rail}
          </FilterSheet>
          <SortSelect value={query.sort} options={sortOptions} preserve={sortPreserve} />
        </div>

        <ActiveFilters pathname={pathname} query={query} typeLabels={typeLabels} queryIsFilter={queryIsFilter} />

        {result.items.length > 0 ? (
          <>
            <ProductGrid products={result.items} />
            <Pagination
              page={result.page}
              pageCount={result.pageCount}
              hrefFor={(page) => hrefWith(pathname, query, { page })}
            />
          </>
        ) : (
          <EmptyResults
            title={empty.title}
            body={empty.body}
            clearHref={
              hasActiveFilters(query, queryIsFilter) ? clearFiltersHref(pathname, query, queryIsFilter) : undefined
            }
          />
        )}
      </div>
    </div>
  );
}
