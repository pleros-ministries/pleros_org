"use client";

import { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type { CountryCode } from "libphonenumber-js/min";

import {
  normalizeSogpEnrollment,
  validateSogpEnrollment,
  type SogpEnrollmentErrors,
} from "@/lib/sogp/enrollment";
import type { SogpCountryOption } from "@/lib/sogp/countries";
import { useSignupWrites } from "../signup-writes";
import { trackSogpEvent } from "../sogp-analytics";
import {
  enrollmentErrorMessage,
  FILL_IN_MESSAGE,
  firstInvalidFocusId,
  initialEnrollmentValues,
  submitEnrollment,
  type EnrollmentErrorField,
  type EnrollmentFormValues,
  type EnrollmentResponse,
} from "./enrollment-form-model";

/** Holds the enrolment form's values, its visible errors and the submit. */
export function useSogpEnrollmentForm(defaultCountryCode: CountryCode) {
  const { send, go, sample } = useSignupWrites();
  const [values, setValues] = useState(() => ({ ...initialEnrollmentValues(defaultCountryCode), ...sample?.enrollment }));
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<SogpEnrollmentErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Validate through the same normalize/validate the server uses, so what the
  // visitor sees inline matches exactly what the API would reject.
  const clientErrors = useMemo(
    () => validateSogpEnrollment(normalizeSogpEnrollment(values)),
    [values],
  );

  const mutation = useMutation({
    mutationFn: (body: EnrollmentFormValues) => submitEnrollment(send, body),
    onSuccess(payload) {
      const next = payload.redirectTo ?? "/setup";
      if (go) return go(next);
      trackSogpEvent(
        payload.alreadyEnrolled ? "sogp_already_enrolled" : "sogp_email_verification_sent",
      );
      window.location.assign(next);
    },
    onError(error: EnrollmentResponse) {
      setServerErrors(error.errors ?? {});
      setSubmitAttempted(true);
      setFormError(enrollmentErrorMessage(error));
    },
  });

  function clearServerErrors(...fields: EnrollmentErrorField[]) {
    // A fresh edit supersedes whatever the server last said about that field.
    setServerErrors((current) => {
      if (!fields.some((field) => field in current)) return current;
      const next = { ...current };
      for (const field of fields) delete next[field];
      return next;
    });
  }

  function update<K extends keyof EnrollmentFormValues>(key: K, value: EnrollmentFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    clearServerErrors(key as EnrollmentErrorField);
  }

  function updatePhone(next: { phone: string; countryCode: CountryCode }) {
    setValues((current) => ({
      ...current,
      phone: next.phone,
      phoneCountryCode: next.countryCode,
    }));
    clearServerErrors("phone");
  }

  function updateCountry(country: SogpCountryOption) {
    setValues((current) => ({
      ...current,
      country: country.label,
      countryCode: country.code,
    }));
    clearServerErrors("country", "countryCode");
  }

  function updateReferralSource(referralSource: string) {
    setValues((current) => ({
      ...current,
      referralSource,
      referralSourceOther: referralSource === "other" ? current.referralSourceOther : "",
    }));
    clearServerErrors("referralSource", "referralSourceOther");
  }

  // Keep incomplete fields neutral until submit. Server-reported errors always
  // show, and a submit attempt reveals all current client-side errors.
  function errorFor(field: EnrollmentErrorField): string | undefined {
    if (serverErrors[field]) return serverErrors[field];
    if (submitAttempted) return clientErrors[field];
    return undefined;
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitAttempted(true);
    setServerErrors({});
    if (!sample) trackSogpEvent("sogp_enrolment_started");

    if (Object.keys(clientErrors).length > 0) {
      setFormError(FILL_IN_MESSAGE);
      const focusId = firstInvalidFocusId(clientErrors);
      if (focusId) document.getElementById(focusId)?.focus();
      return;
    }

    setFormError(null);
    mutation.mutate(values);
  }

  return {
    values,
    update,
    updatePhone,
    updateCountry,
    updateReferralSource,
    errorFor,
    formError,
    isPending: mutation.isPending,
    handleSubmit,
  };
}
