// The web app sends email only: push and reminders wait for the mobile app (user, 14 December 2026).
type NotificationEnvironment = Partial<
  Pick<NodeJS.ProcessEnv, "RESEND_API_KEY" | "EMAIL_FROM" | "NEXT_PUBLIC_APP_URL" | "BETTER_AUTH_URL">
>;

type NotificationState = "ready" | "warning" | "blocked";

type NotificationChannelStatus = {
  id: "email";
  label: string;
  state: NotificationState;
  detail: string;
  missing: string[];
};

type NotificationEventStatus = {
  id: "staff_assignments" | "student_lifecycle";
  label: string;
  state: NotificationState;
  detail: string;
};

function hasValue(value: string | undefined) {
  return Boolean(value?.trim());
}

function getEmailStatus(env: NotificationEnvironment): NotificationChannelStatus {
  if (!hasValue(env.RESEND_API_KEY)) {
    return {
      id: "email",
      label: "Email",
      state: "blocked",
      detail: "Transactional email is blocked until Resend is configured.",
      missing: ["RESEND_API_KEY"],
    };
  }
  return {
    id: "email",
    label: "Email",
    state: "ready",
    detail: `Transactional email is enabled from ${env.EMAIL_FROM?.trim() || "Pleros <noreply@pleros.org>"}.`,
    missing: [],
  };
}

function countByState(rows: Array<{ state: NotificationState }>, state: NotificationState) {
  return rows.filter((row) => row.state === state).length;
}

function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function getPpcNotificationStatus(env: NotificationEnvironment) {
  const channels = [getEmailStatus(env)];
  const emailReady = channels[0].state === "ready";
  const events: NotificationEventStatus[] = [
    {
      id: "staff_assignments",
      label: "Review and Q&A assignment alerts",
      state: emailReady ? "ready" : "blocked",
      detail: emailReady ? "Assignments can notify staff by email." : "Assignment alerts need email configuration.",
    },
    {
      id: "student_lifecycle",
      label: "Student lifecycle emails",
      state: emailReady ? "ready" : "blocked",
      detail: emailReady
        ? "Submission review and graduation emails can be sent."
        : "Student lifecycle notifications need Resend email configuration.",
    },
  ];
  const rows = [...channels, ...events];
  const ready = countByState(rows, "ready");
  const warning = countByState(rows, "warning");
  const blocked = countByState(rows, "blocked");
  return {
    summary: {
      ready,
      warning,
      blocked,
      headline: `${pluralize(ready, "ready", "ready")} · ${pluralize(warning, "warning")} · ${pluralize(blocked, "blocked", "blocked")}`,
    },
    channels,
    events,
  };
}
