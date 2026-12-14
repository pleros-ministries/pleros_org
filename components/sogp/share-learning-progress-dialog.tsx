"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { beVietnamPro, sen } from "@/lib/fonts";

import { RecordLearningProgressVideo } from "./record-learning-progress-video";
import { ErrorAlert, ShareModeToggle } from "./share-learning-progress-dialog/parts";
import { ReflectionForm } from "./share-learning-progress-dialog/reflection-form";
import { dialogDescription } from "./share-learning-progress-dialog/share";
import { ShareReady } from "./share-learning-progress-dialog/share-ready";
import { useShareLearningProgress } from "./share-learning-progress-dialog/use-share-learning-progress";

export function ShareLearningProgressDialog({
  open,
  onOpenChange,
  track,
  dayNumber,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  track: "sogp" | "pre_sogp";
  dayNumber?: number;
}) {
  const state = useShareLearningProgress({ track, dayNumber });
  const { share, mode, error } = state;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) state.reset();
      }}
    >
      {/* The dialog opens outside the dashboard shell, so it carries the dashboard's faces itself (user,
          11 December 2026): Sen for the title, Be Vietnam Pro for the rest, weight 500 at most. */}
      <DialogContent className="max-h-[85vh] gap-3 overflow-y-auto text-[14px] leading-[22px] tracking-[-0.006em]" style={beVietnamPro.style}>
        <DialogHeader>
          <DialogTitle className="text-[20px] font-medium leading-[26px] tracking-[-0.02em]" style={sen.style}>Share what you learnt</DialogTitle>
          <DialogDescription className="text-[13.5px] leading-[21px]">
            {dialogDescription(share, mode)}
          </DialogDescription>
        </DialogHeader>

        {share ? (
          <ShareReady
            share={share}
            previewUrl={state.previewUrl}
            loadingImage={state.loadingImage}
            error={error}
            canShare={state.canShare}
            downloadName={state.downloadName}
            message={state.message}
            onShare={state.handleShare}
            onReset={state.reset}
          />
        ) : (
          <div className="grid gap-3">
            <ShareModeToggle mode={mode} onChange={state.setMode} />
            {mode === "video" ? (
              <>
                <ErrorAlert message={error} />
                <RecordLearningProgressVideo
                  key={state.recordAttempt}
                  track={track}
                  dayNumber={dayNumber}
                  onRecorded={state.handleVideoRecorded}
                />
              </>
            ) : (
              <ReflectionForm
                template={state.template}
                onTemplateChange={state.setTemplate}
                quote={state.quote}
                onQuoteChange={state.setQuote}
                validationError={state.validationError}
                error={error}
                canSubmit={state.canSubmit}
                generating={state.generating}
                onGenerate={state.generateCard}
              />
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
