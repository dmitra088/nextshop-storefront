import type { Metadata } from "next";
import { products, productsUnder } from "@dmitra088/nextshop-web-kit/commerce/catalog";
import {
  parseCatalogQuery,
  runCatalogQuery,
  searchCatalog,
  toSearchParams,
  type SearchParams,
} from "@dmitra088/nextshop-web-kit/commerce/catalog-query";
import { categoryHref, departments } from "@dmitra088/nextshop-web-kit/commerce/taxonomy";
import Breadcrumbs from "@dmitra088/nextshop-web-kit/ui/breadcrumbs";
import DepartmentTiles from "@dmitra088/nextshop-web-kit/ui/department-tiles";
import CatalogView from "@/components/catalog/catalog-view";
import FacetForm from "@/components/catalog/facet-form";
import { DepartmentList } from "@/components/catalog/rail";

type SearchPageProps = { searchParams: Promise<SearchParams> };

export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const { q } = parseCatalogQuery(await searchParams);
  return { title: q ? `Search: ${q}` : "Search" };
}

const allDepartments = departments.map((department) => ({
  label: department.name,
  href: categoryHref(department.slug),
  count: productsUnder([department.slug]).length,
}));

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const query = parseCatalogQuery(await searchParams);

  if (!query.q) {
    return (
      <div className="page pt-6 pb-10">
        <Breadcrumbs current="Search" />
        <div className="flex flex-col gap-2">
          <h1 className="text-[28px] font-semibold tracking-[-0.02em]">Search NextShop</h1>
          <p className="text-muted mb-6 max-w-[56ch] text-sm leading-[1.6]">
            Use the search bar to find products by name, brand or category — or start from a department.
          </p>
          <DepartmentTiles />
        </div>
      </div>
    );
  }

  const result = runCatalogQuery(products, query);

  // The reduced rail: each department with matches promotes the query to that department's category page.
  const matches = searchCatalog(query.q);
  const refine = departments
    .map((department) => ({
      label: department.name,
      href: `${categoryHref(department.slug)}?q=${encodeURIComponent(query.q)}`,
      count: matches.filter((product) => product.path[0] === department.slug).length,
    }))
    .filter((item) => item.count > 0);
  const facetPreserve = [
    ...toSearchParams({ ...query, types: [], min: undefined, max: undefined, rating: undefined, page: 1 }).entries(),
  ];

  return (
    <CatalogView
      pathname="/search"
      query={query}
      result={result}
      title={`Results for “${query.q}”`}
      breadcrumbs={{ current: "Search" }}
      queryIsFilter={false}
      rail={
        <>
          {refine.length > 0 ? (
            <DepartmentList title="Refine within" items={refine} />
          ) : (
            // No results still shows the rail: browsing is the fallback for a failed query.
            <DepartmentList title="Browse departments" items={allDepartments} />
          )}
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
        title: `Nothing matched “${query.q}”.`,
        body: "Check the spelling, try a more general term, or browse a department — the rail stays put so browsing is always the fallback for a failed query.",
      }}
    />
  );
}
