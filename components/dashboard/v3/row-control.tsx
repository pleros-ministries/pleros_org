"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, PlayIcon, PlusIcon, Share2Icon } from "lucide-react";

import { playHref } from "@/lib/sogp/play-href";

import rows from "./home-rows.module.css";

export type ControlKind = "check" | "done" | "play" | "plus" | "more" | "go" | "share";
const GLYPH: Record<ControlKind, ReactNode> = { check: null, done: <CheckIcon strokeWidth={3} />, play: <PlayIcon />, plus: <PlusIcon strokeWidth={2.4} />, more: <ChevronDownIcon strokeWidth={2.4} />, go: <ChevronRightIcon strokeWidth={2.4} />, share: <Share2Icon strokeWidth={2.2} /> };

/**
 * The one round control on the right of a row, on You Home and Learning: a button, or a link when it goes to a
 * page. Play opens the teaching and starts it there (user, 27 December 2026: one tap).
 */
export function Control({ kind, label, onClick, href, expanded, disabled, tour }: { kind: ControlKind; label: string; onClick?: () => void; href?: string; expanded?: boolean; disabled?: boolean; tour?: string }) {
  const glyph = <i>{GLYPH[kind]}</i>;
  if (href) return <Link href={kind === "play" ? playHref(href) : href} prefetch={false} className={rows.control} data-kind={kind} aria-label={label} data-tour={tour}>{glyph}</Link>;
  return <button type="button" className={rows.control} data-kind={kind} aria-label={label} aria-expanded={expanded} disabled={disabled} onClick={onClick} data-tour={tour}>{glyph}</button>;
}
