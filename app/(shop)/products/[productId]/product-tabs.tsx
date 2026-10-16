"use client";

import { useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "specifications", label: "Specifications" },
  { id: "reviews", label: "Reviews" },
  { id: "shipping", label: "Shipping & returns" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};
const readHash = () => window.location.hash.slice(1);

/**
 * Tab content renders in place. Deep links use hash anchors — /products/1#reviews — so a review link from search lands
 * on this route rather than a sibling page. Each tab button carries its hash id, so the browser scrolls to it.
 */
export default function ProductTabs({
  labels = {},
  panels,
}: {
  labels?: Partial<Record<TabId, string>>;
  panels: Record<TabId, ReactNode>;
}) {
  const hash = useSyncExternalStore(subscribe, readHash, () => "");
  const active: TabId = TABS.find((tab) => tab.id === hash)?.id ?? "overview";

  const select = (id: TabId) => {
    // replaceState doesn't scroll or add history entries; notify subscribers ourselves.
    history.replaceState(history.state, "", `#${id}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = TABS[(index + step + TABS.length) % TABS.length].id;
    select(next);
    document.getElementById(next)?.focus();
  };

  return (
    <div className="mt-[38px]">
      <div
        role="tablist"
        aria-label="Product information"
        className="border-line-2 flex gap-8 overflow-x-auto border-b text-[14px]"
      >
        {TABS.map((tab, index) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              id={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${tab.id}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(tab.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={`flex-none scroll-mt-6 border-b-2 pb-3 whitespace-nowrap ${
                selected ? "border-ink font-semibold" : "text-muted hover:text-ink border-transparent"
              }`}
            >
              {labels[tab.id] ?? tab.label}
            </button>
          );
        })}
      </div>
      {TABS.map((tab) => (
        <div
          key={tab.id}
          id={`${tab.id}-panel`}
          role="tabpanel"
          aria-labelledby={tab.id}
          hidden={tab.id !== active}
          className="pt-5"
        >
          {panels[tab.id]}
        </div>
      ))}
    </div>
  );
}
