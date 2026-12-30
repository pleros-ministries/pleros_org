import type { SignupSample } from "@/components/sogp/signup-writes";

/** Sign-up, screen by screen, in the order someone new meets them. */
export const SIGNUP_STEPS = [
  { key: "website", title: "The website" },
  { key: "details", title: "Your details" },
  { key: "code", title: "Email code" },
  { key: "password", title: "Password" },
  { key: "questions", title: "Welcome questions" },
  { key: "app", title: "Get the app" },
] as const;

export type SignupStep = (typeof SIGNUP_STEPS)[number]["key"];

export const stepHref = (step: SignupStep) => `/demo/sign-up?step=${step}`;
export const stepOf = (value: string | undefined): SignupStep => SIGNUP_STEPS.find((step) => step.key === value)?.key ?? "website";

/** Where the real screens lead, kept inside the demo. Null means it isn't part of sign-up. */
export function demoSignupHref(href: string): string | null {
  const path = href.split("#")[0]!;
  if (path === "/" || path === "/sogp") return stepHref("website");
  if (path === "/setup?step=password") return stepHref("password");
  switch (path.split("?")[0]) {
    case "/sogp/enrol": return stepHref("details");
    case "/setup": return stepHref("code");
    case "/dashboard/welcomepack/join": return stepHref("questions");
    case "/dashboard/welcomepack/setup": return stepHref("app");
    case "/dashboard/sogp": return "/demo/sogp";
    default: return null;
  }
}

/** The answers each sign-up route gives when all is well. */
const REPLIES: Record<string, Record<string, unknown>> = {
  "/api/sogp/enrol/start": { redirectTo: "/setup" },
  "/api/sogp/enrol/verify": { nextStep: "password" },
  "/api/sogp/enrol/resend": { ok: true },
  "/api/sogp/enrol/complete": { redirectTo: "/dashboard/welcomepack/join" },
  "/api/sogp/orientation-survey": { ok: true },
};

export async function demoSend(path: string): Promise<Response> {
  const reply = REPLIES[path];
  return reply ? Response.json(reply) : Response.json({ error: "Not part of the demo." }, { status: 404 });
}

export const SAMPLE_EMAIL = "sam@example.com";

/** Sam, the tour's sample learner. */
export const SIGNUP_SAMPLE: SignupSample = {
  enrollment: {
    firstName: "Sam", lastName: "Okoro", email: SAMPLE_EMAIL, phone: "+2348021234567",
    region: "Lagos", birthYear: "1998", gender: "male", referralSource: "friend_or_family", whatsappConsent: "yes",
  },
  phone: "08021234567",
  code: "123456",
  password: "sample-password",
  reasons: ["faith_answers", "gods_purpose", "spiritual_growth_freedom"],
  question: "Nil",
};
