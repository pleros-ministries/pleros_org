export type StaffUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
};

export type StaffInvite = {
  id: number;
  email: string;
  role: string;
  invitedByName: string | null;
  status: "pending" | "accepted" | "revoked" | "expired";
  expiresAt: string;
  createdAt: string;
};

export type StaffManagementClientProps = {
  staffUsers: StaffUser[];
  invites: StaffInvite[];
};

export type StaffCandidate = {
  id: string;
  name: string;
  email: string;
  role: string;
  emailVerified: boolean;
};

export type StaffRole = "admin" | "instructor";

export type Feedback = {
  tone: "default" | "error";
  message: string;
  inviteUrl?: string;
};

// A fixed time zone keeps the server and client render identical.
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "Africa/Lagos",
});

export function formatDate(value: string) {
  return dateFormat.format(new Date(value));
}

export function inviteStatusVariant(status: StaffInvite["status"]) {
  if (status === "accepted") {
    return "success" as const;
  }

  if (status === "pending") {
    return "warning" as const;
  }

  return "default" as const;
}

/** The error's own message, or the fallback when it isn't an Error. */
export function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function inviteSentFeedback(invite: {
  email: string;
  emailSent?: boolean;
  inviteUrl?: string;
}): Feedback {
  return {
    tone: "default",
    message: invite.emailSent
      ? `Invite sent to ${invite.email}.`
      : `Invite created for ${invite.email}. Email delivery is not configured, so use the setup link below.`,
    inviteUrl: invite.emailSent ? undefined : invite.inviteUrl,
  };
}

export function accessGrantedMessage(emailVerified: boolean | undefined) {
  return emailVerified
    ? `Access granted. They can log in now — an email was sent.`
    : `Access granted, but this account hasn't verified its email yet — it won't take effect until they do.`;
}
