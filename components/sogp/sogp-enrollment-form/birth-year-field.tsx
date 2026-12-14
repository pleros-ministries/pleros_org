import { BIRTH_YEAR_OPTIONS } from "./enrollment-form-model";
import { FieldError, NativeSelect } from "./field-parts";

const OPTIONS = BIRTH_YEAR_OPTIONS.map((year) => ({ value: year, label: year }));

export function BirthYearField({
  value,
  error,
  onChange,
}: {
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid gap-2">
      <NativeSelect
        id="birthYear"
        label="Year of birth"
        errorId="birth-year-error"
        error={error}
        autoComplete="bday-year"
        value={value}
        onChange={onChange}
        placeholder="Select year"
        options={OPTIONS}
      />
      <FieldError id="birth-year-error" error={error} />
    </div>
  );
}
