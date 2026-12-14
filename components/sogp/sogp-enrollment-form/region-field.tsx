import { Input } from "@/components/ui/input";
import { NIGERIA_STATE_LABELS } from "@/lib/community/units";
import { INVALID_INPUT_CLASS } from "./field-classes";
import { FieldError, FieldLabel, NativeSelect } from "./field-parts";

const LABEL = "State/Province/Region of residence";
const NIGERIA_STATE_OPTIONS = NIGERIA_STATE_LABELS.map((state) => ({ value: state, label: state }));

/** Nigeria picks its state from a list; everywhere else types its region. */
export function RegionField({
  countryCode,
  value,
  error,
  onChange,
}: {
  countryCode: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid gap-2">
      {countryCode === "NG" ? (
        <NativeSelect
          id="region"
          label={LABEL}
          errorId="region-error"
          error={error}
          autoComplete="address-level1"
          value={value}
          onChange={onChange}
          placeholder="Select state"
          options={NIGERIA_STATE_OPTIONS}
        />
      ) : (
        <>
          <FieldLabel htmlFor="region" required>{LABEL}</FieldLabel>
          <Input
            id="region"
            name="region"
            autoComplete="address-level1"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            required
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "region-error" : undefined}
            className={INVALID_INPUT_CLASS}
          />
        </>
      )}
      <FieldError id="region-error" error={error} />
    </div>
  );
}
