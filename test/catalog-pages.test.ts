import { isValidElement, type ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DepartmentCounts, ProductListParams, ProductPage } from "@dmitra088/nextshop-web-kit/api/catalog";
import type { CatalogQuery } from "@dmitra088/nextshop-web-kit/commerce/catalog-query";
import type { Product } from "@dmitra088/nextshop-web-kit/commerce/product";
import { resolveTaxonomy } from "@dmitra088/nextshop-web-kit/commerce/taxonomy";
import { ProductGrid } from "@dmitra088/nextshop-web-kit/ui/product-card";
import CategoryPage from "@/app/(shop)/category/[...slug]/page";
import HomePage from "@/app/(shop)/page";
import ProductsPage from "@/app/(shop)/products/page";
import BuyBox from "@/app/(shop)/products/[productId]/buy-box";
import ProductDetailPage, { generateMetadata as productMetadata } from "@/app/(shop)/products/[productId]/page";
import SearchPage from "@/app/(shop)/search/page";
import CatalogView from "@/components/catalog/catalog-view";
import FacetForm from "@/components/catalog/facet-form";
import { CategoryNav, DepartmentList } from "@/components/catalog/rail";

// The catalog pages' calls to catalog-service, checked against integration.md's Storefront section. web-kit's catalog
// client is server-only and does the calling, so its functions are stubbed and nothing here makes a request. countOf
// and catalogQueryParams make no call either; their stubs keep only what the pages rely on. The demo wishlist and the
// Server Actions read cookies and the session, and connection() needs a request, so they're stubbed too. Each page is
// called as a function and its output inspected as elements, without rendering.

const catalog = vi.hoisted(() => ({
  listProducts: vi.fn<(params?: ProductListParams) => Promise<ProductPage>>(),
  getDepartmentCounts: vi.fn<() => Promise<DepartmentCounts>>(),
  refineSearch: vi.fn<(q: string) => Promise<{ slug: string; count: number }[]>>(),
  getProduct: vi.fn<(id: string) => Promise<Product | undefined>>(),
  catalogQueryParams: vi.fn((query: CatalogQuery, path?: string[]): ProductListParams => ({ q: query.q, path })),
  countOf: (counts: DepartmentCounts, ...slugs: string[]) => counts[slugs.join("/")] ?? 0,
}));
const wishlist = vi.hoisted(() => ({ getWishlistIds: vi.fn<() => Promise<string[]>>() }));
const server = vi.hoisted(() => ({ connection: vi.fn(async () => {}) }));

vi.mock("@dmitra088/nextshop-web-kit/api/catalog", () => catalog);
vi.mock("@dmitra088/nextshop-web-kit/server/wishlist", () => wishlist);
vi.mock("@/lib/actions", () => ({ addToCart: vi.fn(), toggleWishlist: vi.fn() }));
vi.mock("next/server", () => server);

type AnyElement = ReactElement<Record<string, unknown>>;

/** Every element in a component's output, depth first, through all of its props, without rendering components. */
function elementsIn(node: unknown): AnyElement[] {
  if (Array.isArray(node)) return node.flatMap(elementsIn);
  if (!isValidElement<Record<string, unknown>>(node)) return [];
  return [node, ...Object.values(node.props).flatMap(elementsIn)];
}

/** The elements of one component in a tree. */
const findAll = <P>(node: unknown, component: (props: P) => unknown) =>
  elementsIn(node).filter((element) => element.type === component) as unknown as ReactElement<P>[];

/** The text a tree spells out in its children (what its components would render isn't included). */
function textOf(node: unknown): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (!isValidElement<{ children?: unknown }>(node)) return "";
  return textOf(node.props.children);
}

const taxonomyOf = (slugs: string[]) => {
  const taxonomy = resolveTaxonomy(slugs);
  if (!taxonomy) throw new Error(`no taxonomy node at ${slugs.join("/")}`);
  return taxonomy;
};

const NOT_FOUND = "NEXT_HTTP_ERROR_FALLBACK;404";

// Products as web-kit's mapper returns them for api.md's examples: dollars, reviews, no empty colour list.
const monitor: Product = {
  id: "1",
  name: "Studio Over-Ear Monitor, matte black",
  brand: "Aurelis Audio",
  price: 248,
  compareAt: 299,
  rating: 4.4,
  reviews: 1284,
  path: ["electronics", "audio", "headphones"],
  colours: [
    { name: "Matte black", hex: "#171717" },
    { name: "Sand", hex: "#c9c5bd" },
  ],
  status: "active",
  stock: 40,
};
const cable: Product = {
  id: "15",
  name: "Braided USB-C Cable, 2 m",
  brand: "Lumen",
  price: 18,
  rating: 4.6,
  reviews: 5120,
  path: ["electronics", "computers", "accessories"],
  status: "active",
  stock: 120,
};

const pageOf = (items: Product[], extra: Partial<ProductPage> = {}): ProductPage => ({
  items,
  total: items.length,
  page: 1,
  pageCount: 1,
  facets: { types: {} },
  ...extra,
});

const searchParams = (params: Record<string, string | string[]> = {}) => Promise.resolve(params);

beforeEach(() => {
  vi.resetAllMocks();
  wishlist.getWishlistIds.mockResolvedValue([]);
});

describe("home page", () => {
  it("waits for a request, then shows four deals and the eight most reviewed products", async () => {
    const deals = pageOf([monitor]);
    const popular = pageOf([cable, monitor]);
    catalog.listProducts.mockResolvedValueOnce(deals).mockResolvedValueOnce(popular);

    const grids = findAll(await HomePage(), ProductGrid);

    expect(catalog.listProducts.mock.calls).toEqual([
      [{ deals: true, pageSize: 4 }],
      [{ sort: "reviews", pageSize: 8 }],
    ]);
    expect(grids.map((grid) => grid.props.products)).toEqual([deals.items, popular.items]);
    expect(server.connection.mock.invocationCallOrder[0]).toBeLessThan(
      catalog.listProducts.mock.invocationCallOrder[0]
    );
  });

  it("makes no call when there's no request to wait for, as in next build", async () => {
    server.connection.mockRejectedValueOnce(new Error("prerendering stops here"));
    await expect(HomePage()).rejects.toThrow("prerendering stops here");
    expect(catalog.listProducts).not.toHaveBeenCalled();
  });
});

describe("/products", () => {
  it("lists the URL's page with every department's count in the rail", async () => {
    const result = pageOf([monitor, cable], { total: 30, page: 2, pageCount: 3 });
    catalog.listProducts.mockResolvedValue(result);
    catalog.getDepartmentCounts.mockResolvedValue({ electronics: 26, home: 5, "electronics/audio": 14 });

    const view = await ProductsPage({ searchParams: searchParams({ deals: "1", min: "10", page: "2" }) });

    expect(catalog.catalogQueryParams).toHaveBeenCalledWith(expect.objectContaining({ deals: true, min: 10, page: 2 }));
    expect(catalog.listProducts).toHaveBeenCalledWith(catalog.catalogQueryParams.mock.results[0].value);
    expect(view.type).toBe(CatalogView);
    expect(view.props.result).toBe(result);
    expect(view.props.title).toBe("Today's deals");
    const [list] = findAll(view.props.rail, DepartmentList);
    expect(list.props.items).toHaveLength(12);
    expect(list.props.items.slice(0, 3)).toEqual([
      { label: "Electronics", href: "/category/electronics", count: 26 },
      { label: "Home", href: "/category/home", count: 5 },
      { label: "Apparel", href: "/category/apparel", count: 0 },
    ]);
  });
});

describe("/category/[...slug]", () => {
  it("answers 404 for a path the taxonomy doesn't have, without a call", async () => {
    for (const slug of [["electronics", "nope"], ["nope"], ["electronics", "audio", "headphones", "extra"]]) {
      await expect(CategoryPage({ params: Promise.resolve({ slug }), searchParams: searchParams() })).rejects.toThrow(
        NOT_FOUND
      );
    }
    expect(catalog.listProducts).not.toHaveBeenCalled();
    expect(catalog.getDepartmentCounts).not.toHaveBeenCalled();
  });

  it("scopes the list to the category and offers every type of it, with 0 where the API counts none", async () => {
    const result = pageOf([monitor], { facets: { types: { headphones: 8, amplifiers: 1 } } });
    const counts = { electronics: 26, "electronics/audio": 14 };
    catalog.listProducts.mockResolvedValue(result);
    catalog.getDepartmentCounts.mockResolvedValue(counts);

    const view = await CategoryPage({
      params: Promise.resolve({ slug: ["electronics", "audio"] }),
      searchParams: searchParams({ q: "headphone", type: "headphones" }),
    });

    expect(catalog.catalogQueryParams).toHaveBeenCalledWith(
      expect.objectContaining({ q: "headphone", types: ["headphones"] }),
      ["electronics", "audio"]
    );
    expect(catalog.listProducts).toHaveBeenCalledWith({ q: "headphone", path: ["electronics", "audio"] });
    expect(view.props.result).toBe(result);
    expect(view.props.title).toBe("Audio");
    const [facets] = findAll(view.props.rail, FacetForm);
    expect(facets.props.types).toEqual([
      { value: "headphones", label: "Headphones", count: 8 },
      { value: "speakers", label: "Speakers", count: 0 },
      { value: "turntables", label: "Turntables", count: 0 },
      { value: "amplifiers", label: "Amplifiers", count: 1 },
    ]);
    const [nav] = findAll(view.props.rail, CategoryNav);
    expect(nav.props.counts).toBe(counts);
  });

  it("offers no Type facet on a department or a subcategory page", async () => {
    catalog.listProducts.mockResolvedValue(pageOf([monitor], { facets: { types: { headphones: 8 } } }));
    catalog.getDepartmentCounts.mockResolvedValue({});

    for (const slug of [["electronics"], ["electronics", "audio", "headphones"]]) {
      const view = await CategoryPage({ params: Promise.resolve({ slug }), searchParams: searchParams() });
      const [facets] = findAll(view.props.rail, FacetForm);
      expect(facets.props.types).toEqual([]);
    }
  });
});

describe("CategoryNav", () => {
  it("counts each category, and the open category's types, from the API's counts, 0 where it lists none", () => {
    const nav = CategoryNav({
      taxonomy: taxonomyOf(["electronics", "audio"]),
      counts: { electronics: 26, "electronics/audio": 14, "electronics/audio/headphones": 8, "electronics/cameras": 2 },
    });

    const shown = elementsIn(nav).flatMap((element) => (typeof element.props.n === "number" ? [element.props.n] : []));
    // Audio, then its four types (it's open), then computers, phones, cameras, wearables and gaming.
    expect(shown).toEqual([14, 8, 0, 0, 0, 0, 0, 2, 0, 0]);
  });
});

describe("/search", () => {
  it("shows the landing without a term, and makes no call", async () => {
    const landing = await SearchPage({ searchParams: searchParams({ q: "   " }) });

    expect(textOf(landing)).toContain("Search NextShop");
    expect(catalog.listProducts).not.toHaveBeenCalled();
    expect(catalog.refineSearch).not.toHaveBeenCalled();
    expect(catalog.getDepartmentCounts).not.toHaveBeenCalled();
  });

  it("refines within the departments that match, in taxonomy order, carrying the term", async () => {
    const result = pageOf([monitor]);
    catalog.listProducts.mockResolvedValue(result);
    catalog.refineSearch.mockResolvedValue([
      { slug: "home", count: 1 },
      { slug: "electronics", count: 9 },
      { slug: "toys", count: 0 },
      { slug: "not-a-department", count: 3 },
    ]);

    const view = await SearchPage({ searchParams: searchParams({ q: "head phone", sort: "price-asc" }) });

    expect(catalog.catalogQueryParams).toHaveBeenCalledWith(
      expect.objectContaining({ q: "head phone", sort: "price-asc" })
    );
    expect(catalog.listProducts).toHaveBeenCalledWith({ q: "head phone", path: undefined });
    expect(catalog.refineSearch).toHaveBeenCalledWith("head phone");
    expect(catalog.getDepartmentCounts).not.toHaveBeenCalled();
    expect(view.props.result).toBe(result);
    const [list] = findAll(view.props.rail, DepartmentList);
    expect(list.props.title).toBe("Refine within");
    expect(list.props.items).toEqual([
      { label: "Electronics", href: "/category/electronics?q=head%20phone", count: 9 },
      { label: "Home", href: "/category/home?q=head%20phone", count: 1 },
    ]);
  });

  it("falls back to every department, with the department counts, when nothing matches", async () => {
    catalog.listProducts.mockResolvedValue(pageOf([]));
    catalog.refineSearch.mockResolvedValue([]);
    catalog.getDepartmentCounts.mockResolvedValue({ electronics: 26, office: 3 });

    const view = await SearchPage({ searchParams: searchParams({ q: "zzz" }) });

    const [list] = findAll(view.props.rail, DepartmentList);
    expect(list.props.title).toBe("Browse departments");
    expect(list.props.items).toHaveLength(12);
    expect(list.props.items[0]).toEqual({ label: "Electronics", href: "/category/electronics", count: 26 });
    expect(list.props.items[11]).toEqual({ label: "Office", href: "/category/office", count: 3 });
  });
});

describe("product page", () => {
  const params = (productId: string) => ({ params: Promise.resolve({ productId }) });

  it("answers 404 for a product the catalog doesn't show: unknown, draft or malformed", async () => {
    catalog.getProduct.mockResolvedValue(undefined);

    await expect(ProductDetailPage(params("73"))).rejects.toThrow(NOT_FOUND);
    expect(await productMetadata(params("73"))).toEqual({ title: "Product not found" });
    expect(catalog.getProduct).toHaveBeenCalledWith("73");
  });

  it("lets an outage reach the error boundary instead of answering 404", async () => {
    const outage = Object.assign(new Error("catalog-service is unreachable"), { name: "ServiceUnavailableError" });
    catalog.getProduct.mockRejectedValue(outage);

    await expect(ProductDetailPage(params("1"))).rejects.toBe(outage);
  });

  it("titles the page with the short name from the same read", async () => {
    catalog.getProduct.mockResolvedValue(monitor);
    expect(await productMetadata(params("1"))).toEqual({ title: "Studio Over-Ear Monitor" });
    expect(catalog.getProduct).toHaveBeenCalledWith("1");
  });

  it("offers an active product in stock to buy, with the saved state from the wishlist", async () => {
    catalog.getProduct.mockResolvedValue(monitor);
    wishlist.getWishlistIds.mockResolvedValue(["15", "1"]);

    const page = await ProductDetailPage(params("1"));

    const [buyBox] = findAll(page, BuyBox);
    expect(buyBox.props).toEqual({
      productId: "1",
      priceLabel: "$248.00",
      colours: monitor.colours,
      saved: true,
      soldOut: false,
    });
    expect(textOf(page)).not.toMatch(/Only \d+ left|No longer available/);
  });

  it("says how many are left from 1 to 5", async () => {
    for (const [stock, notice] of [
      [1, "Only 1 left"],
      [5, "Only 5 left"],
    ] as const) {
      catalog.getProduct.mockResolvedValue({ ...monitor, stock });
      const page = await ProductDetailPage(params("1"));
      expect(textOf(page)).toContain(notice);
      expect(findAll(page, BuyBox)[0].props.soldOut).toBe(false);
    }

    catalog.getProduct.mockResolvedValue({ ...monitor, stock: 6 });
    expect(textOf(await ProductDetailPage(params("1")))).not.toContain("left");
  });

  it("disables Add to cart at stock 0 but still lets the shopper save it", async () => {
    catalog.getProduct.mockResolvedValue({ ...monitor, stock: 0 });

    const page = await ProductDetailPage(params("1"));

    const [buyBox] = findAll(page, BuyBox);
    expect(buyBox.props.soldOut).toBe(true);
    expect(textOf(page)).not.toContain("left");
  });

  it("replaces the buy box with a notice for an archived product, and shows the rest", async () => {
    catalog.getProduct.mockResolvedValue({ ...monitor, status: "archived", stock: 3 });

    const page = await ProductDetailPage(params("1"));

    expect(findAll(page, BuyBox)).toEqual([]);
    const text = textOf(page);
    expect(text).toContain("No longer available");
    expect(text).toContain("Studio Over-Ear Monitor, matte black");
    expect(text).toContain("$248.00");
    expect(text).not.toContain("Only 3 left");
    expect(wishlist.getWishlistIds).not.toHaveBeenCalled();
  });
});
