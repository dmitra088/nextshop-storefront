"use client";

import Form from "next/form";

type SortSelectProps = {
  value: string;
  options: [value: string, label: string][];
  /** The other active facets, carried through so sorting doesn't reset them. */
  preserve: [name: string, value: string][];
};

export default function SortSelect({ value, options, preserve }: SortSelectProps) {
  return (
    <Form action="" className="text-muted flex items-center gap-2.5 text-[13.5px]">
      {preserve.map(([name, preserved], i) => (
        <input key={`${name}-${i}`} type="hidden" name={name} value={preserved} />
      ))}
      <label htmlFor="sort">Sort</label>
      <select
        key={value}
        id="sort"
        name="sort"
        defaultValue={value}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="border-field text-ink bg-card min-h-10 rounded border px-3 py-2 font-medium"
      >
        {options.map(([option, label]) => (
          <option key={option} value={option}>
            {label}
          </option>
        ))}
      </select>
      {/* Without JavaScript there's no change handler, so keep a way to submit. */}
      <button type="submit" className="sr-only">
        Apply sort
      </button>
    </Form>
  );
}
