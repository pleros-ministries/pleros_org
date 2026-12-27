import { redirect } from "next/navigation";

import { FinishJoiningRow } from "@/components/sogp/finish-joining-row";
import { LearningBoundary } from "@/components/sogp/learning/learning-boundary";
import { LearningHub } from "@/components/sogp/learning/learning-hub";
import { getLearningHubData } from "@/lib/dashboard/learning-hub";
import { getWelcomePackLeadByEmail } from "@/lib/db/queries/welcome-pack-leads";
import { getOwnLearningView } from "@/lib/db/queries/sogp-learning-view";
import { SogpJoinCohortBanner } from "@/components/sogp/sogp-join-cohort-banner";
import { getAppSession } from "@/lib/app-session";
import {
  getOpenSogpCohort,
  getSogpEnrollmentsWithCohortByUserId,
} from "@/lib/db/queries/sogp";
import { canOfferJoinAnotherCohort } from "@/lib/sogp/status";
import { traditionalDateHref } from "@/lib/sogp/learning-view";
import { resolveWelcomeDisplayName } from "@/lib/welcome-display-name";
import { getPendingGroupInvite } from "@/lib/sogp/pending-group-invite";

// Reads the session on every request (Cache Components).
export const instant = false;

export default async function SogpDashboardPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const session = await getAppSession();
  if (!session) redirect("/login?returnTo=/dashboard/sogp");
  const dated = traditionalDateHref((await searchParams).date);
  if (dated) redirect(dated);

  // Independent reads run together; guard order below preserves redirect priority.
  // The hub starts the moment the learning state arrives, alongside the enrolment reads,
  // and reuses that state (a second state read would queue behind the same learner lock).
  const learningRead = getOwnLearningView(session.user.id);
  const hubRead = learningRead.then(view => view ? getLearningHubData(session.user.id, view.state).catch(() => null) : null);
  const [rows, openCohort, learning, hub, groupInvite, lead] = await Promise.all([
    getSogpEnrollmentsWithCohortByUserId(session.user.id),
    getOpenSogpCohort(),
    learningRead,
    hubRead,
    getPendingGroupInvite(session.user.id),
    // The welcome uses the same name as You Home’s; without it, it just says Welcome.
    getWelcomePackLeadByEmail(session.user.email).catch(() => null),
  ]);
  if (rows.length === 0) redirect("/sogp/enrol");

  const canJoinAnotherCohort = canOfferJoinAnotherCohort(rows, openCohort?.id ?? null);
  if (!learning) redirect("/sogp/enrol");
  // A failed hub read falls back to the previous view.

  const name = resolveWelcomeDisplayName({ email: session.user.email, leadName: lead?.name, sessionName: session.user.name }) ?? undefined;
  const notices = (
    <>
      {canJoinAnotherCohort && openCohort ? (
        <SogpJoinCohortBanner
          cohort={{
            id: openCohort.id,
            title: openCohort.title,
            startsAt: openCohort.startsAt.toISOString(),
          }}
        />
      ) : null}
      {groupInvite ? <FinishJoiningRow invite={groupInvite} className="mt-4" /> : null}
    </>
  );
  return hub
    ? <LearningHub hub={hub} followUp={learning.followUp} name={name}>{notices}</LearningHub>
    : <>{notices}<LearningBoundary initialData={learning} /></>;
}
