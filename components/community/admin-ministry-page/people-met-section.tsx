import type { StaffOutreachContact } from "@/lib/db/queries/outreach-contacts";

import type { ContactViewer } from "../report/contact-detail";
import { OutreachContactBrowser } from "../report/outreach-contact-browser";
import { SectionHeading } from "./table-parts";

/**
 * The people met in the range (or by the open member). Their details are for
 * admins only on this page; the export with everyone stays admin-only too.
 */
export function PeopleMetSection({
  contacts,
  contactLimitReached,
  memberName,
  today,
  viewer,
}: {
  contacts: StaffOutreachContact[];
  contactLimitReached: boolean;
  memberName: string | null;
  today: string;
  viewer: ContactViewer;
}) {
  return (
    <section className="grid gap-2">
      <SectionHeading note={memberName ? ` · by ${memberName}` : undefined}>
        People met in ministry
      </SectionHeading>
      {contactLimitReached ? (
        <p className="rounded-sm border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">
          This range has more people than can be listed at once, so only the
          most recent are shown. Narrow the range, or export it to get
          everyone.
        </p>
      ) : null}
      <div className="max-h-[36rem] overflow-auto rounded-sm border border-zinc-200 bg-white">
        <OutreachContactBrowser
          contacts={contacts}
          today={today}
          viewer={viewer}
          staff
          defaultStatus="pending"
          emptyText="No one has been recorded in this range."
        />
      </div>
    </section>
  );
}
