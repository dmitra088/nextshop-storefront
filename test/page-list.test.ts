import { describe, expect, it } from "vitest";
import { pageList } from "../lib/page-list";

describe("pageList", () => {
  it("lists every page when there are only a few", () => {
    expect(pageList(1, 1)).toEqual([1]);
    expect(pageList(1, 3)).toEqual([1, 2, 3]);
    expect(pageList(2, 4)).toEqual([1, 2, 3, 4]);
  });

  it("keeps the first three pages near the start", () => {
    expect(pageList(1, 6)).toEqual([1, 2, 3, "gap", 6]);
    expect(pageList(2, 6)).toEqual([1, 2, 3, "gap", 6]);
  });

  it("collapses both sides around a middle page", () => {
    expect(pageList(5, 10)).toEqual([1, "gap", 4, 5, 6, "gap", 10]);
  });

  it("shows the neighbours of the last page", () => {
    expect(pageList(10, 10)).toEqual([1, "gap", 9, 10]);
    expect(pageList(4, 6)).toEqual([1, "gap", 3, 4, 5, 6]);
  });
});
