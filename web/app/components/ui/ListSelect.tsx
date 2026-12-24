import { type CSSProperties, type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { CheckIcon } from "../header/icons.tsx";

export interface ListSelectOption {
  value: string;
  label: string;
}

export interface ListSelectProps {
  id: string;
  /** The control's accessible name. */
  label: string;
  options: readonly ListSelectOption[];
  value: string;
  onChange: (value: string) => void;
}

/** Between the button and its list, and between the list and the window's edge. */
const GAP = 4;
const EDGE = 12;
/** The list opens upwards when there is less room than this below, and more above. */
const MIN_ROOM = 200;
const MAX_HEIGHT = 320;
/** Letters typed closer together than this make one search. */
const TYPING_MS = 600;

/** Where the list goes: under the button, or over it when there is no room. */
function placed(button: HTMLElement): CSSProperties {
  const box = button.getBoundingClientRect();
  const below = window.innerHeight - box.bottom - GAP - EDGE;
  const above = box.top - GAP - EDGE;
  const up = below < MIN_ROOM && above > below;
  return {
    left: box.left,
    width: box.width,
    maxHeight: Math.min(MAX_HEIGHT, up ? above : below),
    ...(up ? { bottom: window.innerHeight - box.top + GAP } : { top: box.bottom + GAP }),
  };
}

/**
 * A drop-down whose open list is in the app's look too: a browser draws the
 * list of a <select> itself. The keys are those of a <select>. The list is a
 * popover, so a dialog's edge does not cut it off; the focus stays on the
 * button.
 */
export function ListSelect({ id, label, options, value, onChange }: ListSelectProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [place, setPlace] = useState<CSSProperties>({});
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const listId = useId();
  const chosen = Math.max(
    options.findIndex((option) => option.value === value),
    0,
  );

  useLayoutEffect(() => {
    if (!open || !button.current) return;
    setPlace(placed(button.current));
    list.current?.showPopover();
    const close = () => setOpen(false);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("resize", close);
      list.current?.hidePopover();
    };
  }, [open]);

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function show(at = chosen): void {
    setActive(at);
    setOpen(true);
  }

  function pick(index: number): void {
    setOpen(false);
    const option = options[index];
    if (option && option.value !== value) onChange(option.value);
  }

  /** The option the typed letters start; the same letter again steps through its options. */
  function search(letter: string): void {
    const now = Date.now();
    const text = (now - typed.current.at < TYPING_MS ? typed.current.text : "") + letter.toLowerCase();
    typed.current = { text, at: now };
    const repeated = [...text].every((char) => char === text[0]);
    const wanted = repeated ? text[0] : text;
    const from = open ? active : chosen;
    const order = options.map((_, step) => (from + step + (repeated ? 1 : 0)) % options.length);
    const found = order.find((index) => options[index].label.toLowerCase().startsWith(wanted));
    show(found ?? from);
  }

  function handleKeyDown(event: KeyboardEvent): void {
    const { key } = event;
    if (event.ctrlKey || event.metaKey) return;
    const last = options.length - 1;
    if (key === "ArrowDown" || key === "ArrowUp") {
      if (open) setActive(Math.min(Math.max(active + (key === "ArrowDown" ? 1 : -1), 0), last));
      else show();
    } else if (key === "Home" || key === "End") show(key === "Home" ? 0 : last);
    else if (key === "Enter" || key === " ") {
      if (open) pick(active);
      else show();
    } else if (key === "Escape" && open) setOpen(false);
    else if (key.length === 1) search(key);
    else return;
    // Neither a click on the button nor, on Escape, the dialog around it closing.
    event.preventDefault();
  }

  return (
    <>
      <button
        ref={button}
        id={id}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-sm border border-line bg-panel px-3 py-2 text-left text-body text-ink hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-expanded:border-accent"
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={handleKeyDown}
        onBlur={() => setOpen(false)}
      >
        <span className="truncate">{options[chosen]?.label}</span>
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 flex-none fill-muted">
          <path d="M12.78 5.22a.749.749 0 0 1 0 1.06l-4.25 4.25a.749.749 0 0 1-1.06 0L3.22 6.28a.749.749 0 1 1 1.06-1.06L8 8.939l3.72-3.719a.749.749 0 0 1 1.06 0Z" />
        </svg>
      </button>
      <div
        ref={list}
        id={listId}
        role="listbox"
        aria-label={label}
        popover="manual"
        style={place}
        className="fixed inset-auto m-0 overflow-y-auto rounded-md border border-line bg-panel p-0 py-1 text-ink shadow-toast"
        // The focus stays on the button, whose blur closes the list.
        onMouseDown={(event) => event.preventDefault()}
      >
        {options.map((option, index) => (
          // biome-ignore lint/a11y/useKeyWithClickEvents: the button holds the focus and takes the keys
          <div
            key={option.value}
            id={`${listId}-${index}`}
            role="option"
            tabIndex={-1}
            aria-selected={index === chosen}
            className={`flex cursor-pointer items-center gap-2 px-3 py-1.5 text-body ${index === active ? "bg-line" : ""}`}
            onMouseMove={() => setActive(index)}
            onClick={() => pick(index)}
          >
            <CheckIcon className={index === chosen ? "" : "invisible"} />
            <span className="min-w-0 wrap-break-word">{option.label}</span>
          </div>
        ))}
      </div>
    </>
  );
}
