import type { SogpGender } from "@/lib/sogp/enrollment";

import { TwoChoiceField } from "./two-choice-field";

const OPTIONS = [
  { value: "male", id: "genderMale", label: "Male" },
  { value: "female", id: "genderFemale", label: "Female" },
] as const;

export function GenderField(props: {
  value: "" | SogpGender;
  error?: string;
  onChange: (value: SogpGender) => void;
}) {
  return (
    <TwoChoiceField
      name="gender"
      question="Gender"
      options={OPTIONS}
      errorId="gender-error"
      {...props}
    />
  );
}
