import { TwoChoiceField } from "./two-choice-field";

const OPTIONS = [
  { value: "yes", id: "whatsappConsentYes", label: "Yes" },
  { value: "no", id: "whatsappConsentNo", label: "No" },
] as const;

export function WhatsappConsentField(props: {
  value: "" | "yes" | "no";
  error?: string;
  onChange: (value: "yes" | "no") => void;
}) {
  return (
    <TwoChoiceField
      name="whatsappConsent"
      question="Would you like to receive SOGP updates via WhatsApp?"
      options={OPTIONS}
      errorId="whatsapp-consent-error"
      {...props}
    />
  );
}
