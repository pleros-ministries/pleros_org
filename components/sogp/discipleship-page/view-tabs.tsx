"use client";

import type { ReactNode } from "react";

import styles from "../discipleship-v3.module.css";
import { nextViewForKey, type PageView } from "./shared";

/** The page's heading with its two views as tabs: the groups you lead and your own discipler. */
export function ViewTabs({
  view,
  onChange,
  ledGroupCount,
  waiting,
}: {
  view: PageView;
  onChange: (view: PageView) => void;
  ledGroupCount: number;
  waiting: number;
}) {
  const views: Array<{ key: PageView; label: string; badge: ReactNode }> = [
    {
      key: "leading",
      label: "People you disciple",
      badge: (
        <span className="rounded-full bg-zinc-100 px-1.5 py-0.5 text-[0.7rem] text-(--color-text-muted)">
          {ledGroupCount}
        </span>
      ),
    },
    {
      key: "member",
      label: "Your own discipler",
      badge:
        waiting > 0 ? (
          <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[0.7rem] text-amber-700">
            {waiting}
            <span className="sr-only"> check-in{waiting === 1 ? "" : "s"} waiting</span>
          </span>
        ) : null,
    },
  ];

  return (
    <header className={styles.heading}>
      <h1>SOGP discipleship</h1>
      <div
        role="tablist"
        aria-label="Discipleship groups"
        className={styles.tabs}
      >
        {views.map((item) => {
          const selected = view === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              id={`discipleship-tab-${item.key}`}
              aria-controls="discipleship-panel"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(item.key)}
              onKeyDown={(event) => {
                const target = nextViewForKey(event.key, view);
                if (!target) return;
                event.preventDefault();
                onChange(target);
                event.currentTarget.parentElement
                  ?.querySelector<HTMLButtonElement>(`#discipleship-tab-${target}`)
                  ?.focus();
              }}
            >
              {item.label}
              {item.badge}
            </button>
          );
        })}
      </div>
      <p className={styles.viewExplainer}>
        {view === "leading"
          ? "Your leader group is where people assigned to you appear. You lead this group; it is not the group tracking your own learning."
          : "This is the group you belong to as a learner. Your discipler sees your progress here."}
      </p>
    </header>
  );
}
