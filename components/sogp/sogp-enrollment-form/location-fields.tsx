import type { CountryCode } from "libphonenumber-js/min";

import type { SogpCountryOption } from "@/lib/sogp/countries";
import { CountryCombobox } from "../country-combobox";
import { PhoneField } from "../phone-field";
import { useSignupWrites } from "../signup-writes";
import { FieldError, FieldLabel } from "./field-parts";

export function PhoneNumberField({
  defaultCountryCode,
  error,
  onChange,
}: {
  defaultCountryCode: CountryCode;
  error?: string;
  onChange: (value: { phone: string; countryCode: CountryCode }) => void;
}) {
  const { sample } = useSignupWrites();
  return (
    <div className="grid gap-2">
      <FieldLabel htmlFor="phone" required>Phone number</FieldLabel>
      <PhoneField
        defaultCountryCode={defaultCountryCode}
        defaultNumber={sample?.phone}
        invalid={Boolean(error)}
        describedBy={error ? "phone-help phone-error" : "phone-help"}
        onChange={onChange}
      />
      <p id="phone-help" className="font-(family-name:--font-be-vietnam-pro) [font-size:0.75rem] leading-[1.45] text-[var(--color-text-muted)]">Use the number linked to your WhatsApp account.</p>
      <FieldError id="phone-error" error={error} />
    </div>
  );
}

export function CountryField({
  defaultCountryCode,
  error,
  onChange,
}: {
  defaultCountryCode: CountryCode;
  error?: string;
  onChange: (country: SogpCountryOption) => void;
}) {
  return (
    <div className="grid gap-2">
      <FieldLabel htmlFor="country" required>Country of residence</FieldLabel>
      <CountryCombobox
        defaultCountryCode={defaultCountryCode}
        invalid={Boolean(error)}
        describedBy={error ? "country-error" : undefined}
        onCountryChange={onChange}
      />
      <FieldError id="country-error" error={error} />
    </div>
  );
}
