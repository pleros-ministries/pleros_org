export const privacyPageHero = {
  eyebrow: "Legal",
  title: "Privacy policy",
  description:
    "How FCC Automation handles information from your Google account.",
  effectiveDate: "28 December 2026",
} as const;

export type PrivacySection = {
  id: string;
  title: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
  links?: readonly { href: string; label: string }[];
};

export const privacyPageSections: readonly PrivacySection[] = [
  {
    id: "who-we-are",
    title: "Who we are",
    paragraphs: [
      "FCC Automation is an internal tool used by the team at Fullness of Christ Church Ibadan to manage church events, communications and media. This policy explains how the tool handles information when it connects to Google services.",
    ],
  },
  {
    id: "information-we-access",
    title: "Information we access",
    paragraphs: [
      "When you authorise FCC Automation with your Google account, Google asks for permission to:",
    ],
    bullets: [
      "Google Calendar — view and edit calendars and events, so the tool can create and update church events.",
      "YouTube — manage your YouTube account and upload videos, including setting titles, descriptions, thumbnails and privacy.",
      "Google Drive, Google Docs and Google Sheets — view, create and edit files, documents and spreadsheets, so the tool can store and organise church material.",
      "Basic account information that identifies the Google account granting access.",
    ],
  },
  {
    id: "how-we-use-information",
    title: "How we use information",
    paragraphs: [
      "We use this access only to carry out the actions requested by the authorised church team: creating calendar events, uploading and updating YouTube videos, and managing Drive files, Docs and Sheets.",
      "We do not use Google user data for advertising, profiling or any unrelated purpose.",
    ],
  },
  {
    id: "storage-and-security",
    title: "Storage and security",
    paragraphs: [
      "OAuth client credentials, access tokens and refresh tokens are stored locally on a controlled computer in a restricted folder readable only by the account owner. They are never published or shared.",
      "You can revoke the tool's access at any time from your Google Account permissions page.",
    ],
    links: [
      {
        href: "https://myaccount.google.com/permissions",
        label: "Manage Google Account permissions",
      },
    ],
  },
  {
    id: "sharing",
    title: "Sharing",
    paragraphs: [
      "We do not sell, rent or trade Google user data. Information is sent to Google APIs only to carry out the actions you request, and it is not shared with third parties for advertising or unrelated purposes.",
    ],
  },
  {
    id: "limited-use",
    title: "Limited Use",
    paragraphs: [
      "FCC Automation's use and transfer to any other app of information received from Google APIs will adhere to the Google API Services User Data Policy, including the Limited Use requirements.",
    ],
    links: [
      {
        href: "https://developers.google.com/terms/api-services-user-data-policy",
        label: "Google API Services User Data Policy",
      },
    ],
  },
  {
    id: "retention-and-deletion",
    title: "Retention and deletion",
    paragraphs: [
      "Access tokens expire automatically, while refresh tokens are kept until access is revoked or the tool is retired. Content created in your Google account, such as calendar events, videos or files, remains in your account until you delete it.",
      "To ask for deletion of any data held outside your Google account, email fccibadan@gmail.com.",
    ],
  },
  {
    id: "contact",
    title: "Contact",
    paragraphs: [
      "If you have questions about this policy or how your information is handled, email fccibadan@gmail.com.",
    ],
  },
] as const;
