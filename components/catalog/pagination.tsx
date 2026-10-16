import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import { pageList } from "@/lib/page-list";

const box = "inline-flex min-h-[38px] items-center justify-center rounded border border-line-3 px-[13px] py-2";

export default function Pagination({
  page,
  pageCount,
  hrefFor,
}: {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
}) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label="Pagination" className="mt-[34px]">
      <ul className="flex flex-wrap items-center justify-center gap-2 text-[13.5px]">
        <li>
          {page > 1 ? (
            <ZoneLink href={hrefFor(page - 1)} className={`${box} hover:border-ink`}>
              Prev
            </ZoneLink>
          ) : (
            <span aria-disabled="true" className={`${box} text-faint`}>
              Prev
            </span>
          )}
        </li>
        {pageList(page, pageCount).map((entry, i) =>
          entry === "gap" ? (
            // Sized like a page box (as in the design), so the row wraps where the design's does.
            <li
              key={`gap-${i}`}
              aria-hidden="true"
              className="text-faint flex min-h-[38px] min-w-10 items-center justify-center px-[13px] py-2"
            >
              …
            </li>
          ) : (
            <li key={entry}>
              <ZoneLink
                href={hrefFor(entry)}
                aria-current={entry === page ? "page" : undefined}
                aria-label={`Page ${entry}`}
                className={
                  entry === page
                    ? "bg-ink text-on-ink inline-flex min-h-[38px] min-w-10 items-center justify-center rounded px-[13px] py-2 font-semibold"
                    : `${box} hover:border-ink min-w-10`
                }
              >
                {entry}
              </ZoneLink>
            </li>
          )
        )}
        <li>
          {page < pageCount ? (
            <ZoneLink href={hrefFor(page + 1)} className={`${box} hover:border-ink`}>
              Next
            </ZoneLink>
          ) : (
            <span aria-disabled="true" className={`${box} text-faint`}>
              Next
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}
