import type { Metadata } from "next";
import { catalogQueryParams, getDepartmentCounts, listProducts } from "@dmitra088/nextshop-web-kit/api/catalog";
import {
  parseCatalogQuery,
  toSearchParams,
  type SearchParams,
} from "@dmitra088/nextshop-web-kit/commerce/catalog-query";
import CatalogView from "@/components/catalog/catalog-view";
import FacetForm from "@/components/catalog/facet-form";
import { departmentItems, DepartmentList } from "@/components/catalog/rail";

type ProductsPageProps = { searchParams: Promise<SearchParams> };

const titleFor = (deals: boolean) => (deals ? "Today's deals" : "All products");

export async function generateMetadata({ searchParams }: ProductsPageProps): Promise<Metadata> {
  return { title: titleFor(parseCatalogQuery(await searchParams).deals) };
}

/** The unfiltered catalog — the target of "shop all", "today's deals" and "new arrivals". */
export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const query = parseCatalogQuery(await searchParams);
  // catalogQueryParams maps the URL (dollar min and max, hand-edited values) to a request catalog-service accepts.
  const [result, counts] = await Promise.all([listProducts(catalogQueryParams(query)), getDepartmentCounts()]);
  const title = titleFor(query.deals);
  const facetPreserve = [
    ...toSearchParams({ ...query, types: [], min: undefined, max: undefined, rating: undefined, page: 1 }).entries(),
  ];

  return (
    <CatalogView
      pathname="/products"
      query={query}
      result={result}
      title={title}
      breadcrumbs={{ current: title }}
      rail={
        <>
          <DepartmentList title="Departments" items={departmentItems(counts)} />
          <FacetForm
            key={toSearchParams(query).toString()}
            selectedTypes={[]}
            min={query.min}
            max={query.max}
            rating={query.rating}
            preserve={facetPreserve}
          />
        </>
      }
      empty={{
        title: "No products match these filters.",
        body: "Loosen the price range or clear a facet. Browsing is always available: every department is one click away.",
      }}
    />
  );
}
