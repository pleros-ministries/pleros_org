import {
  isSupportedCountry,
  isValidPhoneNumber,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/min";

export type SogpGender = "male" | "female";

/** "Male" or "Female", or nothing for people who enrolled before it was asked. */
export function genderLabel(gender: string | null | undefined) {
  return gender === "male" ? "Male" : gender === "female" ? "Female" : "";
}

export type SogpEnrollmentValues = {
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  phone: string;
  countryCode: string;
  country: string;
  region: string;
  birthYear: string;
  /** Empty until chosen. Absent on setup payloads saved before it was asked. */
  gender?: SogpGender | "";
  referralSource: string;
  referralSourceOther: string;
  whatsappConsent: boolean | null;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string;
  utmTerm: string;
  /** Referral code of the student who referred this enrolment, if any. */
  referredByCode: string;
  /** How the code arrived: a shared `?ref=` link, or typed in as a code. */
  referredVia: "link" | "code" | "";
};

export type SogpEnrollmentInput = Omit<
  Partial<SogpEnrollmentValues>,
  "whatsappConsent"
> & {
  phoneCountryCode?: string;
  whatsappConsent?: boolean | "" | "yes" | "no" | null;
  ref?: string | null;
  /** Code typed into the optional referral-code field. */
  referralCode?: string | null;
};
export type SogpEnrollmentErrors = Partial<
  Record<
    | "name"
    | "firstName"
    | "lastName"
    | "email"
    | "phone"
    | "countryCode"
    | "country"
    | "region"
    | "birthYear"
    | "gender"
    | "referralSource"
    | "referralSourceOther"
    | "whatsappConsent",
    string
  >
>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EARLIEST_BIRTH_YEAR = 1900;
/** SOGP is open to teenagers upwards, so anything younger reads as a typo. */
const MINIMUM_AGE = 10;

export type SogpReferralOption = { value: string; label: string };

export const SOGP_REFERRAL_OPTIONS: readonly SogpReferralOption[] = [
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "twitter", label: "Twitter" },
  { value: "telegram", label: "Telegram" },
  { value: "friend_or_family", label: "Friend or family member" },
  { value: "church_or_pastor", label: "Church, pastor or minister" },
  { value: "pleros_website", label: "Pleros website" },
  { value: "pleros_event", label: "Pleros programme or event" },
  { value: "search_engine", label: "Search engine" },
  { value: "other", label: "Other" },
];

const SOGP_REFERRAL_VALUES = new Set<string>(
  SOGP_REFERRAL_OPTIONS.map((option) => option.value),
);

export function getSogpBirthYearOptions(
  currentYear = new Date().getUTCFullYear(),
) {
  return Array.from(
    { length: currentYear - MINIMUM_AGE - EARLIEST_BIRTH_YEAR + 1 },
    (_, index) => String(currentYear - MINIMUM_AGE - index),
  );
}

function clean(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function normalizeWhatsappConsent(
  value: SogpEnrollmentInput["whatsappConsent"],
): boolean | null {
  if (value === true || value === "yes") return true;
  if (value === false || value === "no") return false;
  return null;
}

export function normalizeSogpEnrollment(
  input: SogpEnrollmentInput,
): SogpEnrollmentValues {
  const firstName = clean(input.firstName, 80);
  const lastName = clean(input.lastName, 80);
  const name = [firstName, lastName].filter(Boolean).join(" ");
  const rawPhone = clean(input.phone, 32);
  const rawPhoneCountry = clean(input.phoneCountryCode, 2).toUpperCase();
  const phoneCountryCode = isSupportedCountry(rawPhoneCountry)
    ? (rawPhoneCountry as CountryCode)
    : undefined;
  let phone = rawPhone;
  const parsedPhone = rawPhone
    ? parsePhoneNumberFromString(rawPhone, phoneCountryCode)
    : undefined;
  if (parsedPhone?.isValid()) {
    phone = parsedPhone.number;
  }

  return {
    firstName,
    lastName,
    name,
    email: clean(input.email, 320).toLowerCase(),
    phone,
    countryCode: clean(input.countryCode, 2).toUpperCase(),
    country: clean(input.country, 100),
    region: clean(input.region, 120),
    birthYear: clean(input.birthYear, 4).replace(/\D/g, ""),
    gender: input.gender === "male" || input.gender === "female" ? input.gender : "",
    referralSource: clean(input.referralSource, 80),
    referralSourceOther: clean(input.referralSourceOther, 120),
    whatsappConsent: normalizeWhatsappConsent(input.whatsappConsent),
    utmSource: clean(input.utmSource, 200),
    utmMedium: clean(input.utmMedium, 200),
    utmCampaign: clean(input.utmCampaign, 200),
    utmContent: clean(input.utmContent, 200),
    utmTerm: clean(input.utmTerm, 200),
    // Case-sensitive; never validated so a stale/bad code can't block enrolment.
    // A `?ref=` link wins over a typed code.
    referredByCode: clean(input.ref, 32) || clean(input.referralCode, 32),
    referredVia: clean(input.ref, 32) ? "link" : clean(input.referralCode, 32) ? "code" : "",
  };
}

export function validateSogpEnrollment(
  input: SogpEnrollmentValues,
): SogpEnrollmentErrors {
  const errors: SogpEnrollmentErrors = {};

  if (!input.firstName) errors.firstName = "Enter your first name.";
  if (!input.lastName) errors.lastName = "Enter your surname.";
  if (!EMAIL_PATTERN.test(input.email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!input.phone || !isValidPhoneNumber(input.phone)) {
    errors.phone = "Enter a valid phone number.";
  }
  if (!input.countryCode) errors.countryCode = "Country is required.";
  if (!input.country) errors.country = "Country is required.";
  if (!input.region) {
    errors.region = "State, province or region of residence is required.";
  }
  const birthYear = Number(input.birthYear);
  const latestBirthYear = new Date().getUTCFullYear() - MINIMUM_AGE;
  if (!input.birthYear) {
    errors.birthYear = "Year of birth is required.";
  } else if (
    !Number.isInteger(birthYear) ||
    birthYear < EARLIEST_BIRTH_YEAR ||
    birthYear > latestBirthYear
  ) {
    errors.birthYear = `Enter a year between ${EARLIEST_BIRTH_YEAR} and ${latestBirthYear}.`;
  }
  if (!input.gender) errors.gender = "Select male or female.";
  if (!SOGP_REFERRAL_VALUES.has(input.referralSource)) {
    errors.referralSource = "Select how you heard about us.";
  }
  if (input.referralSource === "other" && !input.referralSourceOther) {
    errors.referralSourceOther = "Tell us how you heard about us.";
  }
  if (input.whatsappConsent === null) {
    errors.whatsappConsent = "Select whether you want WhatsApp updates.";
  }

  return errors;
}

export function formatSogpReferralSource(input: Pick<
  SogpEnrollmentValues,
  "referralSource" | "referralSourceOther"
>) {
  return input.referralSource === "other"
    ? `other: ${input.referralSourceOther}`
    : input.referralSource;
}
