"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

type FilterSheetProps = {
  /** Active facets (type, min, max, rating), shown on the trigger as "Filters · 2". */
  filterCount: number;
  /** "12 products": the close button reads "Show 12 products" and follows the facets as they change. */
  resultLabel: string;
  /** The rail: department navigation and the facet form. */
  children: ReactNode;
};

/**
 * Mobile only: the catalog rail as a full-screen sheet, opened from the "Filters" button beside Sort. Facets apply as
 * they change and the sheet stays open, so the count on its button follows along; following a rail link to another
 * listing closes it. On desktop the same rail sits in the left column instead.
 */
export default function FilterSheet({ filterCount, resultLabel, children }: FilterSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  const open = () => dialogRef.current?.showModal();
  const close = () => dialogRef.current?.close();

  // A rail link to another category or department lands on a new pathname: close the sheet behind it.
  useEffect(() => {
    dialogRef.current?.close();
  }, [pathname]);

  // The sheet is a mobile pattern; widening the window to the desktop layout closes it (the rail is visible there).
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 48rem)");
    const onChange = () => {
      if (desktop.matches) dialogRef.current?.close();
    };
    desktop.addEventListener("change", onChange);
    return () => desktop.removeEventListener("change", onChange);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        className="border-line-4 bg-card text-ink hover:border-ink min-h-10 cursor-pointer rounded-[5px] border px-[15px] text-[13.5px] font-semibold md:hidden"
      >
        Filters{filterCount ? ` · ${filterCount}` : ""}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="filters-title"
        className="bg-card text-ink m-0 h-dvh max-h-none w-full max-w-none p-0"
      >
        <div className="flex min-h-full flex-col gap-[26px] px-[22px] py-6">
          <div className="border-line-1 flex items-center gap-3 border-b pb-3.5">
            <h2 id="filters-title" className="text-[17px] font-semibold">
              Categories &amp; filters
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="Close filters"
              className="text-muted hover:text-ink ml-auto flex size-11 cursor-pointer items-center justify-center text-[20px]"
            >
              ✕
            </button>
          </div>
          {children}
          <button type="button" onClick={close} className="btn btn-primary w-full">
            Show {resultLabel}
          </button>
        </div>
      </dialog>
    </>
  );
}
