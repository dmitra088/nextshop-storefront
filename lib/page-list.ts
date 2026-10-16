export type PageEntry = number | "gap";

/** First, last, and the pages either side of the current one, with gaps collapsed to "…". */
export function pageList(page: number, pageCount: number): PageEntry[] {
  const wanted = new Set([1, pageCount, page - 1, page, page + 1, ...(page <= 2 ? [2, 3] : [])]);
  const pages = [...wanted].filter((n) => n >= 1 && n <= pageCount).sort((a, b) => a - b);
  return pages.flatMap((n, i): PageEntry[] => (i > 0 && n - pages[i - 1] > 1 ? ["gap", n] : [n]));
}
