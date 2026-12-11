"use client";
import { useState, type CSSProperties } from "react";
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, ClapperboardIcon, CompassIcon, GiftIcon, HeadphonesIcon, LayersIcon, MountainIcon, ScrollTextIcon, type LucideIcon } from "lucide-react";

import rows from "@/components/dashboard/v3/home-rows.module.css";
import styles from "./library.module.css";

/**
 * Library (Pastor, 11 December 2026): "all of our resources in one place". The perfecting course first,
 * PPC 1 onwards, each showing how far you've got, counting what you heard on your SOGP path or on your own,
 * with a tick to mark what you've listened to. Then Advanced PPC, the old PPC 5 with a caveat. Then other
 * resources as cards. Sample data only; nothing saved.
 */
type Level = { key: string; name: string; subtitle: string; total?: number; tracks: string[]; heard: number[]; bg: string; fg: string; icon: LucideIcon };
const LEVELS: Level[] = [
  { key: "ppc1", name: "PPC 1", subtitle: "Foundations", bg: "#e9efff", fg: "#2f5be0", icon: CompassIcon,
    tracks: ["Gospel: The Word of Truth", "God’s Purpose: Why We Exist", "The New Creation: Who You Are in Christ", "Faith Stand: How to Grow in Christ", "Commitment: How to Fulfil Purpose"], heard: [0, 1, 2, 3, 4] },
  { key: "ppc2", name: "PPC 2", subtitle: "Doctrinal summaries", bg: "#efeaff", fg: "#6b4fd8", icon: ScrollTextIcon,
    tracks: ["Introduction to Doctrinal Summaries", "Bibliology", "God and His Eternal Purpose", "Biblical Origin and Ontology", "Sin and its Implication", "God’s Wisdom Towards Redemption", "Christology", "Redemption", "Church and its Mission", "Eschatology", "The New Creation"], heard: [0, 1, 2, 3] },
  { key: "ppc3", name: "PPC 3", subtitle: "Your Walk in Purpose", total: 34, bg: "#e2f3ea", fg: "#1f7a4d", icon: LayersIcon,
    tracks: ["Knowing God in Truth", "The Holy Spirit", "Baptism of the Holy Ghost", "Prayer", "…and 30 more"], heard: [] },
];

export function LibraryMockup() {
  const [heard, setHeard] = useState<Record<string, number[]>>(() => Object.fromEntries(LEVELS.map(level => [level.key, level.heard])));
  const [open, setOpen] = useState<Record<string, boolean>>({ ppc2: true });
  const flip = (key: string) => setOpen(all => ({ ...all, [key]: !all[key] }));
  const tick = (level: string, index: number) => setHeard(all => ({ ...all, [level]: all[level]!.includes(index) ? all[level]!.filter(i => i !== index) : [...all[level]!, index] }));
  const size = (level: Level) => level.total ?? level.tracks.length;
  const all = LEVELS.reduce((sum, level) => sum + size(level), 0), done = LEVELS.reduce((sum, level) => sum + heard[level.key]!.length, 0);

  return <div className={styles.page}>
    <h1 className={styles.title}>Library</h1>
    <p className={styles.lead}>All our resources in one place</p>

    <section className={styles.section} aria-labelledby="ppc-heading">
      <div className={styles.head}><h2 id="ppc-heading">The perfecting course</h2><p>{done} of {all} listened</p></div>
      <ol className={rows.list} style={{ marginTop: 0 }}>
        {LEVELS.map(level => {
          const count = heard[level.key]!.length, total = size(level), finished = count === total, isOpen = Boolean(open[level.key]);
          const Icon = level.icon;
          return <li key={level.key} className={rows.row} data-done={finished ? "" : undefined}>
            <div className={rows.main}>
              <span className={rows.tile} style={{ background: level.bg, color: level.fg } as CSSProperties} aria-hidden="true"><Icon strokeWidth={2} /></span>
              <button type="button" className={rows.words} onClick={() => flip(level.key)}>
                <b>{level.name} · {level.subtitle}</b>
                <span>{finished ? "All listened" : count ? `${count} of ${total} listened` : `${total} teachings`}</span>
                <span className={rows.steps} style={{ "--share": `${(count / total) * 100}%` } as CSSProperties}><i />{count}/{total}</span>
              </button>
              <button type="button" className={rows.control} data-kind="more" aria-expanded={isOpen} aria-label={isOpen ? `Hide ${level.name}` : `Show ${level.name}`} onClick={() => flip(level.key)}><i><ChevronDownIcon strokeWidth={2.4} /></i></button>
            </div>
            <div className={rows.fold} data-open={isOpen ? "" : undefined}><div><ul className={rows.subs}>
              {level.tracks.map((track, index) => {
                const on = heard[level.key]!.includes(index), more = track.startsWith("…");
                return <li key={track} className={styles.track} data-done={on ? "" : undefined}>
                  <b>{more ? "" : index + 1}</b><span>{track}{!more && on ? <small>{index < 3 ? "Heard on your SOGP path" : "Marked by you"}</small> : null}</span>
                  {more ? null : <button type="button" className={rows.control} data-kind={on ? "done" : "check"} aria-label={on ? `${track}: listened` : `Mark ${track} as listened`} onClick={() => tick(level.key, index)}><i>{on ? <CheckIcon strokeWidth={3} /> : null}</i></button>}
                </li>;
              })}
            </ul></div></div>
          </li>;
        })}
        {/* Advanced PPC is the old PPC 5, with the caveat that it will be renewed (Pastor, 11 December 2026). */}
        <li className={rows.row}>
          <div className={rows.main}>
            <span className={rows.tile} style={{ background: "#fde8f1", color: "#c23a7a" } as CSSProperties} aria-hidden="true"><MountainIcon strokeWidth={2} /></span>
            <a href="#" className={rows.words}>
              <b>Advanced PPC · PPC 5</b>
              <span>The earlier PPC 5 teachings, for those who’ve finished PPC 1 to 3</span>
              <span className={styles.caveat}>The original recordings, to be renewed</span>
            </a>
            <a href="#" className={rows.control} data-kind="go" aria-label="Open Advanced PPC"><i><ChevronRightIcon strokeWidth={2.4} /></i></a>
          </div>
        </li>
      </ol>
    </section>

    <section className={styles.section} aria-labelledby="more-heading">
      <div className={styles.head}><h2 id="more-heading">More resources</h2></div>
      <div className={styles.cards}>
        <a href="#" className={styles.card} data-wide="" style={{ "--bg": "#e1f1ff", "--fg": "#1877c9" } as CSSProperties}>
          <span className={styles.cardArt} aria-hidden="true"><HeadphonesIcon strokeWidth={1.8} /></span>
          <span className={styles.cardBody}><b>Pleros Podcast</b><span>Daily devotional teaching to listen to anywhere</span><em>Episode 19 of 30 in your plan</em></span>
        </a>
        <a href="#" className={styles.card} style={{ "--bg": "#fff1d6", "--fg": "#b86f00" } as CSSProperties}>
          <span className={styles.cardArt} aria-hidden="true"><ClapperboardIcon strokeWidth={1.8} /></span>
          <span className={styles.cardBody}><b>Foundational videos</b><span>Short videos on the foundations of the faith</span></span>
        </a>
        {/* The Welcome Pack ("well compact" in the recording; user, 11 December 2026): /dashboard/welcomepack. */}
        <a href="#" className={styles.card} style={{ "--bg": "#efeaff", "--fg": "#6b4fd8" } as CSSProperties}>
          <span className={styles.cardArt} aria-hidden="true"><GiftIcon strokeWidth={1.8} /></span>
          <span className={styles.cardBody}><b>Welcome Pack</b><span>The orientation video, the audiobook and your gifts</span></span>
        </a>
      </div>
    </section>

    <p className={styles.note}>Mockup: a level opens to its teachings, each with a tick to mark it listened; what you heard on your SOGP path is already ticked. Advanced PPC and the cards open their pages.</p>
  </div>;
}
