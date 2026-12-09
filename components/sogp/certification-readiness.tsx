import Link from "next/link";
import { CheckIcon, ChevronRightIcon } from "lucide-react";
import type { CertificationFacts } from "@/lib/db/queries/sogp-certification-facts";
import { ClaimCertificateButton } from "./claim-certificate-button";
import rows from "@/components/dashboard/v3/home-tasks.module.css";
import styles from "./learning-tools.module.css";

/**
 * The certificate is only about the PPC levels (Pastor, 6 December 2026): every
 * teaching of Levels 1 to 3 with its assessment, then group reviews and Prayer
 * Watch. Podcast learners are told plainly and shown the Doctrinal path.
 */
export function CertificationReadiness({ data }: { data: CertificationFacts; name?: string }) {
  const doctrinalHref = data.podcast ? "/dashboard/sogp/path" : data.resumeHref;
  return <section className={styles.page}>
    <div className={rows.heading}>
      <h1 className={rows.title}>Your PPC certificate</h1>
      <p className={rows.lead}>For completing the PPC teachings, Levels {data.levels.map(level => level.level).join(", ").replace(/, (\d+)$/, " and $1")} · {data.learningDone} of {data.learningTotal} done</p>
    </div>

    {data.podcast ? <section className={rows.section}>
      <ol className={rows.list}>
        <li className={rows.task}>
          <span className={rows.copy}><b>Podcasts don’t count towards it</b><span>The certificate is for the PPC levels. Take them on the Doctrinal path, a teaching a day</span></span>
          <Link href="/dashboard/sogp/path" prefetch={false} className={rows.action} data-primary="">See the path</Link>
        </li>
      </ol>
    </section> : null}

    <section className={rows.section} aria-labelledby="readiness-covers">
      <div className={rows.sectionHead}><h2 id="readiness-covers">What it covers</h2></div>
      <ol className={rows.list}>
        {data.levels.map(level => {
          const complete = level.done === level.total;
          return <li key={level.level} className={rows.task} data-done={complete ? "" : undefined}>
            <span className={rows.num} aria-hidden="true">{complete ? <CheckIcon className="size-3" strokeWidth={3} /> : level.level}</span>
            <span className={rows.copy}><b>PPC Level {level.level} · {level.title}</b>
              <span className={complete ? rows.ok : undefined}>{complete ? `All ${level.total} teachings and assessments done` : `${level.done} of ${level.total} teachings · with their assessments`}</span></span>
            {complete ? null : <Link href={doctrinalHref} prefetch={false} className={rows.action} aria-label={`${level.done ? "Continue" : "Start"}: PPC Level ${level.level}`}>{level.done ? "Continue" : "Start"}<ChevronRightIcon aria-hidden="true" /></Link>}
          </li>;
        })}
      </ol>
    </section>

    <section className={rows.section} aria-labelledby="readiness-also">
      <div className={rows.sectionHead}><h2 id="readiness-also">Also needed</h2></div>
      <ol className={rows.list}>
        <li className={rows.task} data-done={data.reviews.reviewPass ? "" : undefined}>
          <span className={rows.copy}><b>Group reviews</b>
            <span className={data.reviews.reviewPass ? rows.ok : data.reviews.outstanding ? rows.need : undefined}>{data.reviews.reviewPass ? "All settled" : `${data.reviews.attended} attended${data.reviews.outstandingMakeups ? ` · ${data.reviews.outstandingMakeups} make-up${data.reviews.outstandingMakeups === 1 ? "" : "s"} pending` : ""}${data.reviews.owed ? ` · ${data.reviews.owed - data.reviews.outstanding} of ${data.reviews.owed} settled` : ""}`}</span></span>
          <Link href="/dashboard/sogp/reviews" prefetch={false} className={rows.action} aria-label="View: Group reviews">View<ChevronRightIcon aria-hidden="true" /></Link>
        </li>
        <li className={rows.task} data-done={data.prayer.pass ? "" : undefined}>
          <span className={rows.copy}><b>Morning Prayer Watch</b>
            <span className={data.prayer.pass ? rows.ok : rows.need}>{data.prayer.pass ? "Met" : `${data.prayer.percent}% of cohort mornings · ${data.prayer.required}% needed`}</span></span>
        </li>
      </ol>
    </section>

    <section className={rows.section} aria-labelledby="readiness-certificate">
      <div className={rows.sectionHead}><h2 id="readiness-certificate">Certificate</h2></div>
      <ol className={rows.list}>
        <li className={rows.task} data-done={data.certificateAvailable || data.meetsRequirements ? "" : undefined}>
          <span className={rows.copy}><b>{data.certificateAvailable ? "Your certificate is ready" : data.meetsRequirements ? "Requirements met" : "Not yet"}</b>
            <span>{data.certificateAvailable ? "View and share it" : data.meetsRequirements ? "Claim your certificate below" : "Finish the PPC levels, settle every group review and reach the Prayer Watch requirement"}</span></span>
          {data.certificateAvailable ? <Link href="/dashboard/sogp/certificate" prefetch={false} className={rows.action} aria-label="View your certificate">View<ChevronRightIcon aria-hidden="true" /></Link> : null}
        </li>
      </ol>
      {data.meetsRequirements && !data.certificateAvailable ? <div style={{ marginTop: 12 }}><ClaimCertificateButton /></div> : null}
      <p className={rows.note}>The certificate is only about the PPC levels. Podcast listening and the Library are for your growth and don’t count towards it.</p>
    </section>
  </section>;
}
