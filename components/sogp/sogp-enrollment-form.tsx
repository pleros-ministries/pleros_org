"use client";

import { useSearchParams } from "next/navigation";
import type { CountryCode } from "libphonenumber-js/min";

import { BirthYearField } from "./sogp-enrollment-form/birth-year-field";
import { TextField } from "./sogp-enrollment-form/field-parts";
import { EnrollmentFormFooter } from "./sogp-enrollment-form/form-footer";
import { GenderField } from "./sogp-enrollment-form/gender-field";
import { CountryField, PhoneNumberField } from "./sogp-enrollment-form/location-fields";
import { ReferralCodeField } from "./sogp-enrollment-form/referral-code-field";
import { ReferralSourceFields } from "./sogp-enrollment-form/referral-source-fields";
import { RegionField } from "./sogp-enrollment-form/region-field";
import { useSogpEnrollmentForm } from "./sogp-enrollment-form/use-sogp-enrollment-form";
import { WhatsappConsentField } from "./sogp-enrollment-form/whatsapp-consent-field";

/**
 * The public SOGP enrolment form. Fields stay neutral until submit; an
 * incomplete submit shows every error and focuses the first one.
 */
export function SogpEnrollmentForm({
  defaultCountryCode,
}: {
  defaultCountryCode: CountryCode;
}) {
  // A shared referral link already carries its code; only direct visitors type one.
  const arrivedWithLink = Boolean(useSearchParams().get("ref"));
  const form = useSogpEnrollmentForm(defaultCountryCode);
  const { values, update, errorFor } = form;

  return (
    <form className="grid gap-5" noValidate onSubmit={form.handleSubmit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="firstName"
          label="First name"
          errorId="first-name-error"
          error={errorFor("firstName")}
          autoComplete="given-name"
          value={values.firstName}
          onChange={(value) => update("firstName", value)}
        />
        <TextField
          id="lastName"
          label="Surname/Last name"
          errorId="last-name-error"
          error={errorFor("lastName")}
          autoComplete="family-name"
          value={values.lastName}
          onChange={(value) => update("lastName", value)}
        />
      </div>
      <TextField
        id="email"
        label="Email address"
        errorId="email-error"
        error={errorFor("email")}
        type="email"
        autoComplete="email"
        value={values.email}
        onChange={(value) => update("email", value)}
      />
      <PhoneNumberField
        defaultCountryCode={defaultCountryCode}
        error={errorFor("phone")}
        onChange={form.updatePhone}
      />
      <CountryField
        defaultCountryCode={defaultCountryCode}
        error={errorFor("country") ?? errorFor("countryCode")}
        onChange={form.updateCountry}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <RegionField
          countryCode={values.countryCode}
          value={values.region}
          error={errorFor("region")}
          onChange={(value) => update("region", value)}
        />
        <BirthYearField
          value={values.birthYear}
          error={errorFor("birthYear")}
          onChange={(value) => update("birthYear", value)}
        />
      </div>
      <GenderField
        value={values.gender}
        error={errorFor("gender")}
        onChange={(value) => update("gender", value)}
      />
      <ReferralSourceFields
        source={values.referralSource}
        otherSource={values.referralSourceOther}
        sourceError={errorFor("referralSource")}
        otherSourceError={errorFor("referralSourceOther")}
        onSourceChange={form.updateReferralSource}
        onOtherSourceChange={(value) => update("referralSourceOther", value)}
      />
      {arrivedWithLink ? null : (
        <ReferralCodeField
          value={values.referralCode}
          onChange={(value) => update("referralCode", value)}
        />
      )}
      <WhatsappConsentField
        value={values.whatsappConsent}
        error={errorFor("whatsappConsent")}
        onChange={(value) => update("whatsappConsent", value)}
      />
      <EnrollmentFormFooter formError={form.formError} isPending={form.isPending} />
    </form>
  );
}
