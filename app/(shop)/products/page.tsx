import type { Metadata } from "next";
import { products, productsUnder } from "@dmitra088/nextshop-web-kit/commerce/catalog";
import {
  parseCatalogQuery,
  runCatalogQuery,
  toSearchParams,
  type SearchParams,
} from "@dmitra088/nextshop-web-kit/commerce/catalog-query";
import { categoryHref, departments } from "@dmitra088/nextshop-web-kit/commerce/taxonomy";
import CatalogView from "@/components/catalog/catalog-view";
import FacetForm from "@/components/catalog/facet-form";
import { DepartmentList } from "@/components/catalog/rail";

type ProductsPageProps = { searchParams: Promise<SearchParams> };

const titleFor = (deals: boolean) => (deals ? "Today's deals" : "All products");

export async function generateMetadata({ searchParams }: ProductsPageProps): Promise<Metadata> {
  return { title: titleFor(parseCatalogQuery(await searchParams).deals) };
}

const departmentItems = departments.map((department) => ({
  label: department.name,
  href: categoryHref(department.slug),
  count: productsUnder([department.slug]).length,
}));

/** The unfiltered catalog — the target of "shop all", "today's deals" and "new arrivals". */
export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const query = parseCatalogQuery(await searchParams);
  const result = runCatalogQuery(products, query);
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
          <DepartmentList title="Departments" items={departmentItems} />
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
