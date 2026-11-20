import { countOf, type DepartmentCounts } from "@dmitra088/nextshop-web-kit/api/catalog";
import { formatCount } from "@dmitra088/nextshop-web-kit/commerce/format";
import { categoryHref, departments, type ResolvedTaxonomy } from "@dmitra088/nextshop-web-kit/commerce/taxonomy";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import ZoneNavLink from "@dmitra088/nextshop-web-kit/ui/zone-nav-link";

// The rail's labels, order and links come from web-kit's static taxonomy; only the counts come from catalog-service
// (getDepartmentCounts), so a node the service doesn't list still shows, with 0.

const railLink = "text-[13.5px]";
const railActive = "font-semibold text-ink";
const railInactive = "text-muted hover:text-ink hover:underline";

const Count = ({ n }: { n: number }) => <span className="text-subtle font-normal">{formatCount(n)}</span>;

/**
 * The department rail's navigation block on a category page. It exposes level 1 and 2 together, so the third click from
 * the header is always the product itself.
 */
export function CategoryNav({ taxonomy, counts }: { taxonomy: ResolvedTaxonomy; counts: DepartmentCounts }) {
  const { department, category } = taxonomy;

  return (
    <nav aria-label={`${department.name} categories`} className="flex flex-col gap-[9px]">
      <p className="label-mono">Department</p>
      <ZoneLink href="/#departments" className="text-muted hover:text-ink text-[13.5px] hover:underline">
        ← All departments
      </ZoneLink>
      <ZoneNavLink
        href={categoryHref(department.slug)}
        exact
        className="text-[14px] font-semibold"
        activeClassName="text-ink"
        inactiveClassName="text-ink hover:underline"
      >
        {department.name}
      </ZoneNavLink>
      <ul className="border-line-2 flex flex-col gap-2 border-l pl-3">
        {department.categories.map((c) => (
          <li key={c.slug} className="flex flex-col gap-2">
            <ZoneNavLink
              href={categoryHref(department.slug, c.slug)}
              className={railLink}
              activeClassName={railActive}
              inactiveClassName={railInactive}
            >
              {c.name} <Count n={countOf(counts, department.slug, c.slug)} />
            </ZoneNavLink>
            {/* Drill one level deeper under the active category. */}
            {c.slug === category?.slug && c.subcategories && (
              <ul className="border-line-2 flex flex-col gap-2 border-l pl-3">
                {c.subcategories.map((s) => (
                  <li key={s.slug}>
                    <ZoneNavLink
                      href={categoryHref(department.slug, c.slug, s.slug)}
                      className={railLink}
                      activeClassName={railActive}
                      inactiveClassName={railInactive}
                    >
                      {s.name} <Count n={countOf(counts, department.slug, c.slug, s.slug)} />
                    </ZoneNavLink>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Every department with its active-product count, for DepartmentList: the rail on /products and /search's fallback. */
export const departmentItems = (counts: DepartmentCounts) =>
  departments.map((department) => ({
    label: department.name,
    href: categoryHref(department.slug),
    count: countOf(counts, department.slug),
  }));

/** A flat list of departments with counts — the rail on /products, and the reduced rail on /search. */
export function DepartmentList({
  title,
  items,
}: {
  title: string;
  items: { label: string; href: string; count: number }[];
}) {
  return (
    <nav aria-label={title} className="flex flex-col gap-[9px]">
      <p className="label-mono">{title}</p>
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.href}>
            <ZoneLink href={item.href} className={`${railLink} ${railInactive}`}>
              {item.label} <Count n={item.count} />
            </ZoneLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
