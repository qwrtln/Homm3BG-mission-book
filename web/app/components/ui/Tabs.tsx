import { type KeyboardEvent, useRef } from "react";

export interface TabsProps<Id extends string> {
  /** Names the tabs for assistive technology. */
  label: string;
  tabs: readonly { id: Id; label: string }[];
  value: Id;
  onChange: (id: Id) => void;
  /** The id of the element that shows the chosen tab, a role="tabpanel". */
  panel: string;
}

/** A row of tabs, the chosen one underlined. One Tab stop: the arrow keys, Home and End move the choice. */
export function Tabs<Id extends string>({ label, tabs, value, onChange, panel }: TabsProps<Id>) {
  const row = useRef<HTMLDivElement>(null);

  function handleKeyDown(event: KeyboardEvent): void {
    const at = tabs.findIndex(({ id }) => id === value);
    const last = tabs.length - 1;
    const next = { ArrowRight: at === last ? 0 : at + 1, ArrowLeft: at === 0 ? last : at - 1, Home: 0, End: last }[
      event.key
    ];
    if (next === undefined) return;
    event.preventDefault();
    onChange(tabs[next].id);
    row.current?.querySelectorAll("button")[next]?.focus();
  }

  return (
    <div ref={row} role="tablist" aria-label={label} className="flex border-b border-line">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          id={`${panel}-tab-${tab.id}`}
          aria-selected={tab.id === value}
          aria-controls={panel}
          tabIndex={tab.id === value ? 0 : -1}
          className="-mb-px cursor-pointer border-0 border-b-2 border-solid border-transparent bg-transparent px-3 py-1.5 text-ui text-ink hover:text-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent aria-selected:border-accent aria-selected:font-semibold"
          onClick={() => onChange(tab.id)}
          onKeyDown={handleKeyDown}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
