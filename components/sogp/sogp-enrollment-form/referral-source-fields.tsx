import { SOGP_REFERRAL_OPTIONS } from "@/lib/sogp/enrollment";
import { FieldError, NativeSelect, TextField } from "./field-parts";

export function ReferralSourceFields({
  source,
  otherSource,
  sourceError,
  otherSourceError,
  onSourceChange,
  onOtherSourceChange,
}: {
  source: string;
  otherSource: string;
  sourceError?: string;
  otherSourceError?: string;
  onSourceChange: (value: string) => void;
  onOtherSourceChange: (value: string) => void;
}) {
  return (
    <div className="grid gap-2">
      <NativeSelect
        id="referralSource"
        label="How did you hear about us?"
        errorId="referral-source-error"
        error={sourceError}
        value={source}
        onChange={onSourceChange}
        placeholder="Select an option"
        options={SOGP_REFERRAL_OPTIONS}
      />
      <FieldError id="referral-source-error" error={sourceError} />
      {source === "other" ? (
        <TextField
          className="grid gap-2 pt-1"
          id="referralSourceOther"
          label="Tell us how you heard about us"
          errorId="referral-source-other-error"
          error={otherSourceError}
          autoComplete="off"
          maxLength={120}
          value={otherSource}
          onChange={onOtherSourceChange}
          placeholder="Enter the source"
        />
      ) : null}
    </div>
  );
}
