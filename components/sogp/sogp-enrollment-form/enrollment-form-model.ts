import type { CountryCode } from "libphonenumber-js/min";

import {
  getSogpBirthYearOptions,
  type SogpEnrollmentErrors,
} from "@/lib/sogp/enrollment";
import { getSogpCountryOrDefault } from "@/lib/sogp/countries";

export type EnrollmentResponse = {
  redirectTo?: string;
  alreadyEnrolled?: boolean;
  errors?: SogpEnrollmentErrors;
  error?: string;
};

export type EnrollmentFormValues = {
  firstName: string;
  lastName: string;
  email: string;
  region: string;
  birthYear: string;
  gender: "" | "male" | "female";
  referralSource: string;
  referralSourceOther: string;
  referralCode: string;
  whatsappConsent: "" | "yes" | "no";
  phone: string;
  phoneCountryCode: CountryCode;
  country: string;
  countryCode: string;
};

export type EnrollmentErrorField = keyof SogpEnrollmentErrors;

// Fields validated inline, in the order they appear so we can focus the first
// one that still needs attention on a blocked submit.
export const FIELD_ORDER = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "country",
  "countryCode",
  "region",
  "birthYear",
  "gender",
  "referralSource",
  "referralSourceOther",
  "whatsappConsent",
] as const;

type FieldName = (typeof FIELD_ORDER)[number];

const FOCUS_TARGET: Partial<Record<FieldName, string>> = {
  firstName: "firstName",
  lastName: "lastName",
  email: "email",
  phone: "phone",
  country: "country",
  countryCode: "country",
  region: "region",
  birthYear: "birthYear",
  gender: "genderMale",
  referralSource: "referralSource",
  referralSourceOther: "referralSourceOther",
  whatsappConsent: "whatsappConsentYes",
};

export const BIRTH_YEAR_OPTIONS = getSogpBirthYearOptions();

export const FILL_IN_MESSAGE =
  "Please fill in the highlighted fields before completing your enrolment.";

export const GENERIC_ERROR_MESSAGE = "We could not start account setup. Try again.";

export function initialEnrollmentValues(defaultCountryCode: CountryCode): EnrollmentFormValues {
  const initialCountry = getSogpCountryOrDefault(defaultCountryCode);
  return {
    firstName: "",
    lastName: "",
    email: "",
    region: "",
    birthYear: "",
    gender: "",
    referralSource: "",
    referralSourceOther: "",
    referralCode: "",
    whatsappConsent: "",
    phone: "",
    phoneCountryCode: defaultCountryCode,
    country: initialCountry.label,
    countryCode: initialCountry.code,
  };
}

/** The id of the control to focus for the first field still in error. */
export function firstInvalidFocusId(errors: SogpEnrollmentErrors): string | undefined {
  const firstInvalid = FIELD_ORDER.find((field) => errors[field]);
  return firstInvalid ? FOCUS_TARGET[firstInvalid] : undefined;
}

/** The form-level message for a failed request. */
export function enrollmentErrorMessage(error: EnrollmentResponse): string {
  const fieldErrors = error.errors ?? {};
  return (
    error.error ??
    (Object.keys(fieldErrors).length > 0 ? FILL_IN_MESSAGE : GENERIC_ERROR_MESSAGE)
  );
}

export async function submitEnrollment(body: Record<string, unknown>) {
  const params = new URLSearchParams(window.location.search);
  const response = await fetch("/api/sogp/enrol/start", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...body,
      utmSource: params.get("utm_source"),
      utmMedium: params.get("utm_medium"),
      utmCampaign: params.get("utm_campaign"),
      utmContent: params.get("utm_content"),
      utmTerm: params.get("utm_term"),
      ref: params.get("ref"),
    }),
  });
  const payload = (await response.json()) as EnrollmentResponse;
  if (!response.ok) throw payload;
  return payload;
}
