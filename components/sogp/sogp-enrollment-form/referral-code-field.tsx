import { Input } from "@/components/ui/input";
import { FieldLabel } from "./field-parts";

/** Optional: only direct visitors type a code; a shared link already carries one. */
export function ReferralCodeField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid gap-2">
      <FieldLabel htmlFor="referralCode">Referral code</FieldLabel>
      <Input
        id="referralCode"
        name="referralCode"
        autoComplete="off"
        autoCapitalize="characters"
        maxLength={32}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby="referral-code-help"
        placeholder="Optional"
      />
      <p id="referral-code-help" className="font-(family-name:--font-be-vietnam-pro) [font-size:0.75rem] text-[var(--color-text-muted)]">
        If someone gave you their code, they’ll follow up with you.
      </p>
    </div>
  );
}
