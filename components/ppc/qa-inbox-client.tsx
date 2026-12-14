"use client";

import { PhoneBack, usePhoneDetail } from "@/components/ppc/phone-detail";
import type { QaInboxClientProps } from "@/components/ppc/qa-inbox/qa-inbox-model";
import {
  QaInboxNoSelection,
  QaInboxThreadDetail,
} from "@/components/ppc/qa-inbox/qa-inbox-thread-detail";
import { QaInboxThreadList } from "@/components/ppc/qa-inbox/qa-inbox-thread-list";
import { QaInboxFilters, QaInboxTabs } from "@/components/ppc/qa-inbox/qa-inbox-toolbar";
import { useQaInbox } from "@/components/ppc/qa-inbox/use-qa-inbox";

/** The PPC staff Q&A inbox: filters, the thread list and the selected thread. */
export function QaInboxClient({
  threads,
  currentStaffId,
  currentStaffRole,
  staffOptions,
}: QaInboxClientProps) {
  const inbox = useQaInbox({ threads, currentStaffId, staffOptions });
  const { filters, selection, selectedThread } = inbox;
  const phone = usePhoneDetail();

  return (
    <div className="grid gap-3">
      <QaInboxTabs
        activeTab={filters.activeTab}
        counts={filters.counts}
        onSelect={filters.setActiveTab}
      />

      <QaInboxFilters
        searchQuery={filters.searchQuery}
        onSearchChange={filters.setSearchQuery}
        levelFilter={filters.levelFilter}
        levelOptions={filters.levelOptions}
        onLevelChange={filters.setLevelFilter}
        assignmentScope={filters.assignmentScope}
        onAssignmentScopeChange={filters.setAssignmentScope}
      />

      <div className="grid gap-3 lg:grid-cols-[minmax(240px,1fr)_2fr]">
        <div className={["grid content-start gap-2", phone.listClass].filter(Boolean).join(" ")}>
          <QaInboxThreadList
            threads={filters.filtered}
            selectedId={selection.selectedId}
            onSelect={(id) => {
              selection.selectThread(id);
              phone.show();
            }}
            assigneeLabel={inbox.assigneeLabel}
          />
        </div>

        <div className={`rounded-sm border border-zinc-200 bg-white p-3 ${phone.detailClass}`}>
          <PhoneBack label="Back to the inbox" onBack={phone.back} />
          {selectedThread == null ? (
            <QaInboxNoSelection />
          ) : (
            <QaInboxThreadDetail
              thread={selectedThread}
              currentStaffId={currentStaffId}
              currentStaffRole={currentStaffRole}
              staffOptions={staffOptions}
              assigneeLabel={inbox.assigneeLabel}
              assignmentValue={inbox.assignmentValue}
              onAssignmentValueChange={inbox.setAssignmentValue}
              feedback={selection.feedback}
              loadingMessages={inbox.loadingMessages}
              messages={inbox.messages}
              replyText={selection.replyText}
              onReplyTextChange={selection.setReplyText}
              actions={inbox.actions}
            />
          )}
        </div>
      </div>
    </div>
  );
}
