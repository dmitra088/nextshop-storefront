"use client";

import Form from "next/form";
import type { ReactNode } from "react";

type FacetFormProps = {
  /** Subcategory options; only offered on a category page whose children are types (e.g. Audio → Headphones). */
  types?: { value: string; label: string; count: number }[];
  selectedTypes: string[];
  min?: number;
  max?: number;
  rating?: number;
  /** Params that aren't facets (search term, sort, deals) and must survive a facet change. */
  preserve: [name: string, value: string][];
};

const RATINGS = [
  { value: "4", label: "4 stars & up" },
  { value: "3", label: "3 stars & up" },
  { value: "", label: "Any rating" },
];

// Unselected options read muted and the chosen ones ink, as in the design's rail.
const option = "flex min-h-8 items-center gap-[9px] text-[13.5px] text-muted has-checked:text-ink";

/**
 * Facets are a GET form, so every filtered view has a URL. With JavaScript, checkboxes and radios apply as soon as they
 * change; price applies on Enter or the Apply button.
 */
export default function FacetForm({ types = [], selectedTypes, min, max, rating, preserve }: FacetFormProps) {
  return (
    <Form
      action=""
      onChange={(event) => {
        // The change bubbles up from an input; React types the target as the form itself.
        const input = event.target as EventTarget;
        const isToggle = input instanceof HTMLInputElement && (input.type === "checkbox" || input.type === "radio");
        if (isToggle) event.currentTarget.requestSubmit();
      }}
      // The rail spaces its blocks 26px apart; the facet sections are rail blocks too.
      className="flex flex-col gap-[26px]"
    >
      {preserve.map(([name, value], i) => (
        <input key={`${name}-${i}`} type="hidden" name={name} value={value} />
      ))}

      {types.length > 0 && (
        <Section>
          <fieldset>
            <legend className="label-mono mb-[11px]">Type</legend>
            <div className="flex flex-col gap-[11px]">
              {types.map((type) => (
                <label key={type.value} className={option}>
                  <input
                    type="checkbox"
                    name="type"
                    value={type.value}
                    defaultChecked={selectedTypes.includes(type.value)}
                    className="accent-ink size-4"
                  />
                  {type.label} <span className="text-subtle">{type.count}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </Section>
      )}

      <Section>
        <fieldset>
          <legend className="label-mono mb-[11px]">Price</legend>
          <div className="flex gap-2">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Minimum price in dollars</span>
              <input
                type="number"
                name="min"
                min={0}
                placeholder="$ Min"
                defaultValue={min}
                className="input min-h-[38px] px-[11px] py-[9px] text-[13px]"
              />
            </label>
            <label className="min-w-0 flex-1">
              <span className="sr-only">Maximum price in dollars</span>
              <input
                type="number"
                name="max"
                min={0}
                placeholder="$ Max"
                defaultValue={max}
                className="input min-h-[38px] px-[11px] py-[9px] text-[13px]"
              />
            </label>
          </div>
          <button
            type="submit"
            className="btn btn-secondary btn-sm mt-2.5 min-h-[38px] w-full rounded-[5px] py-0 text-[13px]"
          >
            Apply
          </button>
        </fieldset>
      </Section>

      <Section>
        <fieldset>
          <legend className="label-mono mb-[11px]">Rating</legend>
          <div className="flex flex-col gap-[11px]">
            {RATINGS.map((choice) => (
              <label key={choice.label} className={option}>
                <input
                  type="radio"
                  name="rating"
                  value={choice.value}
                  defaultChecked={String(rating ?? "") === choice.value}
                  className="accent-ink size-4"
                />
                {choice.label}
              </label>
            ))}
          </div>
        </fieldset>
      </Section>
    </Form>
  );
}

function Section({ children }: { children: ReactNode }) {
  return <div className="border-line-1 border-t pt-[22px]">{children}</div>;
}
