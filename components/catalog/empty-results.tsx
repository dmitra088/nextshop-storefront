import DepartmentTiles from "@dmitra088/nextshop-web-kit/ui/department-tiles";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";

/**
 * A listing with nothing to show: what happened, how to widen it, and every department as the fallback. Browsing is
 * always one click away, so a failed query or an over-filtered page never dead-ends.
 */
export default function EmptyResults({
  title,
  body,
  clearHref,
}: {
  title: string;
  body: string;
  /** "Clear all filters", when there's a facet to clear. */
  clearHref?: string;
}) {
  return (
    <div className="flex flex-col gap-[22px]">
      <div className="border-line-2 flex flex-col items-start gap-2.5 rounded-[7px] border px-[26px] py-8">
        <p className="text-[16px] font-semibold">{title}</p>
        <p className="text-muted max-w-[52ch] text-sm leading-[1.6]">{body}</p>
        {clearHref && (
          <ZoneLink href={clearHref} className="btn btn-secondary mt-1.5">
            Clear all filters
          </ZoneLink>
        )}
      </div>
      <DepartmentTiles />
    </div>
  );
}
