import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { productsUnder } from "@dmitra088/nextshop-web-kit/commerce/catalog";
import {
  parseCatalogQuery,
  runCatalogQuery,
  toSearchParams,
  type SearchParams,
} from "@dmitra088/nextshop-web-kit/commerce/catalog-query";
import { categoryHref, resolveTaxonomy } from "@dmitra088/nextshop-web-kit/commerce/taxonomy";
import CatalogView from "@/components/catalog/catalog-view";
import FacetForm from "@/components/catalog/facet-form";
import { CategoryNav } from "@/components/catalog/rail";

type CategoryPageProps = {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<SearchParams>;
};

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const taxonomy = resolveTaxonomy((await params).slug);
  return { title: taxonomy?.trail.at(-1)?.label ?? "Category not found" };
}

/** One template for department, category and subcategory pages; the facets adapt to depth. */
export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;
  const taxonomy = resolveTaxonomy(slug);
  if (!taxonomy) notFound();

  const query = parseCatalogQuery(await searchParams);
  const pathname = categoryHref(...slug);
  const result = runCatalogQuery(productsUnder(slug), query);

  // A category whose children are product types (Audio → Headphones, Speakers…) offers them as a Type facet.
  const { category, subcategory, trail } = taxonomy;
  const types = category && !subcategory ? (category.subcategories ?? []) : [];
  const typeOptions = types.map((type) => ({
    value: type.slug,
    label: type.name,
    count: result.base.filter((product) => product.path[2] === type.slug).length,
  }));
  const current = trail[trail.length - 1];
  const facetPreserve = [
    ...toSearchParams({ ...query, types: [], min: undefined, max: undefined, rating: undefined, page: 1 }).entries(),
  ];

  return (
    <CatalogView
      pathname={pathname}
      query={query}
      result={result}
      title={current.label}
      breadcrumbs={{ parents: trail.slice(0, -1), current: current.label }}
      typeLabels={Object.fromEntries(types.map((type) => [type.slug, type.name]))}
      rail={
        <>
          <CategoryNav taxonomy={taxonomy} />
          <FacetForm
            key={toSearchParams(query).toString()}
            types={typeOptions}
            selectedTypes={query.types}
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
