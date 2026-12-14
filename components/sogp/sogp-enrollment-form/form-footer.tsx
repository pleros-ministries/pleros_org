import { ArrowRight, LoaderCircle } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

/** The form's message, the Continue setup button, the log-in link and the privacy line. */
export function EnrollmentFormFooter({
  formError,
  isPending,
}: {
  formError: string | null;
  isPending: boolean;
}) {
  return (
    <>
      {formError ? (
        <div role="alert" className="rounded-[var(--radius-sm)] border border-red-200 bg-red-50 px-4 py-2.5 font-(family-name:--font-be-vietnam-pro) [font-size:0.75rem] leading-[1.5] text-red-800">{formError}</div>
      ) : null}
      <Button type="submit" size="lg" disabled={isPending} className="mt-3 min-h-12 w-full rounded-full bg-[var(--color-brand-blue)] [font-size:0.875rem] text-white">
        {isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
        {isPending ? "Sending verification code" : "Continue setup"}
        {!isPending ? <ArrowRight className="size-4" /> : null}
      </Button>
      <Link
        href="/login?returnTo=/dashboard/sogp"
        className="text-center [font-size:0.8125rem] font-medium text-[var(--color-brand-blue)]"
      >
        Already enrolled? Log in
      </Link>
      <p className="font-(family-name:--font-be-vietnam-pro) [font-size:0.75rem] leading-[1.5] text-[var(--color-text-muted)]">
        Your information is kept private and used only to support your SOGP experience. We will not sell your personal information.
      </p>
    </>
  );
}
