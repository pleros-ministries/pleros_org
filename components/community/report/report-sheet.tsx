"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronLeftIcon, MinusIcon, PlusIcon, XIcon } from "lucide-react";

import styles from "./report-sheet.module.css";

export { styles as sheetStyles };

/** Matches the sheet exit in report-sheet.module.css. */
const EXIT_MS = 180;
/** Taller than a browser's own bars, shorter than any keyboard. */
const KEYBOARD_MIN = 120;

/**
 * Keeps a sheet in the part of the screen the on-screen keyboard leaves (user, 26 December 2026). Phones
 * draw the keyboard over fixed content and then push the page up to show the field, which moved the
 * whole sheet; fitted to what's visible, only the sheet's own body scrolls.
 */
function fitAboveKeyboard(shade: HTMLElement | null) {
  const view = window.visualViewport;
  if (!shade || !view) return;
  const fit = () => {
    // A pinch zoom also shrinks the visible part; only a keyboard changes this.
    const keyboard = Math.abs(view.scale - 1) < .01 && window.innerHeight - view.height > KEYBOARD_MIN;
    shade.style.top = keyboard ? `${view.offsetTop}px` : "";
    shade.style.bottom = keyboard ? "auto" : "";
    shade.style.height = keyboard ? `${view.height}px` : "";
  };
  fit();
  view.addEventListener("resize", fit);
  view.addEventListener("scroll", fit);
  return () => { view.removeEventListener("resize", fit); view.removeEventListener("scroll", fit); };
}

/**
 * One report pop-up (Pastor, 18 October: report on the same page, a pop-up
 * instead of a redirect). Escape, the shade and the close button all close it;
 * `close` is handed to the children so a save can close it too.
 */
export function ReportSheet({ title, subtitle, back, onBack, onClose, footer, children, steady }: {
  title: string; subtitle?: string;
  /** One height throughout, for sheets whose rows grow as you type. */
  steady?: boolean;
  /** A back link above the title, for the second step of a two-step sheet. */
  back?: string; onBack?: () => void;
  onClose: () => void;
  footer?: (close: () => void) => ReactNode;
  children: (close: () => void) => ReactNode;
}) {
  const titleId = useId();
  const sheet = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  useEffect(() => fitAboveKeyboard(shade.current), []);
  const [closing, setClosing] = useState(false);
  const close = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { onClose(); return; }
    setClosing(true);
    window.setTimeout(onClose, EXIT_MS);
  }, [onClose]);
  // Parents pass a fresh onClose on every render, so `close` changes too. The effect below
  // must run once, on open: re-running it moved focus from the field being typed in to the
  // sheet whenever the page behind re-rendered (user, 10 December 2026). Escape reads the latest.
  const closeRef = useRef(close);
  useEffect(() => { closeRef.current = close; }, [close]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    sheet.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      // A contact dialog opened from inside the sheet handles its own Escape.
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; opener?.focus?.(); };
  }, []);

  return <div ref={shade} className={styles.shade} data-closing={closing || undefined} role="presentation" onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div ref={sheet} className={styles.sheet} data-steady={steady || undefined} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
      <span className={styles.grab} aria-hidden="true" />
      <div className={styles.head}>
        <div className={styles.headCopy}>
          {back && onBack ? <button type="button" className={styles.back} onClick={onBack}><ChevronLeftIcon className="size-4" aria-hidden="true" />{back}</button> : null}
          <h2 id={titleId} data-dashboard-shell-title>{title}</h2>
          {subtitle ? <p className={styles.muted}>{subtitle}</p> : null}
        </div>
        <button type="button" className={styles.close} onClick={close} aria-label="Close"><XIcon className="size-4" aria-hidden="true" /></button>
      </div>
      <div className={styles.body}>{children(close)}</div>
      {footer ? <div className={styles.foot}>{footer(close)}</div> : null}
    </div>
  </div>;
}

export function Stepper({ value, onChange, min = 0, max, label, unit, detail }: {
  value: number; onChange: (value: number) => void; min?: number; max: number; label: string;
  /** Singular and plural words after the number, e.g. ["chapter", "chapters"]. */
  unit?: [string, string]; detail?: string;
}) {
  return <div className={styles.stepper} role="group" aria-label={label}>
    <button type="button" disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`One fewer: ${label}`}><MinusIcon className="size-4" aria-hidden="true" /></button>
    <span className={styles.stepValue} aria-live="polite"><b>{value}{unit ? ` ${unit[value === 1 ? 0 : 1]}` : ""}</b>{detail ? <span>{detail}</span> : null}</span>
    <button type="button" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`One more: ${label}`}><PlusIcon className="size-4" aria-hidden="true" /></button>
  </div>;
}

export function Segmented<T extends string>({ options, value, onChange, label }: {
  options: readonly { key: T; label: string }[]; value: T; onChange: (value: T) => void; label: string;
}) {
  return <div className={styles.seg} role="group" aria-label={label}>
    {options.map(option => <button key={option.key} type="button" aria-pressed={value === option.key} onClick={() => onChange(option.key)}>{option.label}</button>)}
  </div>;
}
