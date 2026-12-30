import { WelcomePackJoinPage } from "@/components/dashboard/welcome-pack-pages";
import { FinishJoiningRow } from "@/components/sogp/finish-joining-row";
import { getPendingGroupInvite } from "@/lib/sogp/pending-group-invite";
import { requireWelcomePackAccess } from "@/lib/welcome-pack-dashboard-access";
import { getOrientationSurveyStatus } from "@/lib/db/queries/sogp-journey";

export default async function DashboardWelcomePackJoinPage() {
  const { userId } = await requireWelcomePackAccess();
  const [surveyStatus, groupInvite] = await Promise.all([
    getOrientationSurveyStatus(userId),
    getPendingGroupInvite(userId),
  ]);

  return (
    <WelcomePackJoinPage
      surveyCompleted={surveyStatus.completed}
      notice={groupInvite ? <FinishJoiningRow invite={groupInvite} /> : null}
      embedded
    />
  );
}
