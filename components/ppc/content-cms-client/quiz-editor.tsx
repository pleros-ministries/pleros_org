"use client";

import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  PencilLine,
  Plus,
  Trash2,
} from "lucide-react";

import { InlineError } from "./parts";
import type { QuizEditorState } from "./use-quiz-editor";
import type { QuestionType, QuizQuestion } from "./types";

const OPTIONS_PLACEHOLDER = "One option per line or comma-separated";
const ICON_BUTTON_CLASS =
  "flex h-6 items-center gap-1 rounded-sm border border-zinc-200 px-1.5 text-[10px] text-zinc-500 hover:bg-zinc-50";

/** The chosen lesson's quiz: its questions in order and a form to add one. */
export function QuizEditor({
  quiz,
  questions,
  isPending,
}: {
  quiz: QuizEditorState;
  questions: QuizQuestion[];
  isPending: boolean;
}) {
  return (
    <div className="rounded-sm border border-zinc-200 bg-white p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            Quiz questions
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {questions.length} question
            {questions.length === 1 ? "" : "s"} configured
          </p>
        </div>
        <span className="text-[10px] text-zinc-400">
          Use commas or new lines for options
        </span>
      </div>

      {quiz.feedback ? (
        <div className="mb-3 flex items-center gap-1.5 rounded-sm border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-[11px] text-zinc-600">
          <CheckCircle2 className="size-3.5 text-zinc-500" />
          {quiz.feedback}
        </div>
      ) : null}

      <div className="mb-3 grid gap-1">
        {questions.length ? (
          questions.map((q, index) => (
            <div key={q.id} className="rounded-sm border border-zinc-100 px-2 py-2">
              {quiz.editForm.id === q.id ? (
                <EditQuestionForm quiz={quiz} question={q} isPending={isPending} />
              ) : (
                <QuestionRow
                  quiz={quiz}
                  question={q}
                  index={index}
                  isLast={index === questions.length - 1}
                  isPending={isPending}
                />
              )}
            </div>
          ))
        ) : (
          <div className="rounded-sm border border-dashed border-zinc-200 px-3 py-6 text-center text-xs text-zinc-400">
            No quiz questions yet
          </div>
        )}
      </div>

      <AddQuestionForm quiz={quiz} isPending={isPending} />
    </div>
  );
}

function EditQuestionForm({
  quiz,
  question,
  isPending,
}: {
  quiz: QuizEditorState;
  question: QuizQuestion;
  isPending: boolean;
}) {
  const form = quiz.editForm;

  return (
    <div className="grid gap-1.5">
      <InlineError message={form.error} />
      <input
        aria-label="Question text"
        type="text"
        value={form.text}
        onChange={(event) => form.setText(event.target.value)}
        className="h-7 w-full rounded-sm border border-zinc-200 px-2 text-xs outline-none"
      />
      {question.questionType === "multiple_choice" ? (
        <textarea
          aria-label="Answer options"
          value={form.options}
          onChange={(event) => form.setOptions(event.target.value)}
          rows={3}
          placeholder={OPTIONS_PLACEHOLDER}
          className="w-full rounded-sm border border-zinc-200 px-2 py-1.5 text-xs outline-none placeholder:text-zinc-300"
        />
      ) : null}
      <input
        aria-label="Correct answer"
        type="text"
        value={form.answer}
        onChange={(event) => form.setAnswer(event.target.value)}
        placeholder="Correct answer"
        className="h-7 w-full rounded-sm border border-zinc-200 px-2 text-xs outline-none placeholder:text-zinc-300"
      />
      <div className="flex gap-1.5">
        <button
          onClick={quiz.saveEdit}
          disabled={isPending}
          className="h-6 rounded bg-[var(--color-brand-blue)] px-2 text-[10px] font-medium text-white disabled:opacity-50"
        >
          Save
        </button>
        <button
          onClick={quiz.cancelEdit}
          className="h-6 rounded-sm border border-zinc-200 px-2 text-[10px] text-zinc-600"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function QuestionRow({
  quiz,
  question,
  index,
  isLast,
  isPending,
}: {
  quiz: QuizEditorState;
  question: QuizQuestion;
  index: number;
  isLast: boolean;
  isPending: boolean;
}) {
  return (
    <div className="flex items-start gap-2">
      <div className="rounded-sm border border-zinc-200 bg-zinc-50 px-1.5 py-1 text-[10px] text-zinc-500">
        Q{index + 1}
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-1.5">
          <span className="rounded bg-zinc-100 px-1 text-[9px] text-zinc-500">
            {question.questionType === "multiple_choice" ? "MC" : "Text"}
          </span>
        </div>
        <p className="mt-1 text-xs text-zinc-700">{question.questionText}</p>
        {question.options ? (
          <p className="mt-1 whitespace-pre-wrap text-[10px] text-zinc-400">
            Options: {question.options.join(", ")}
          </p>
        ) : null}
        {question.correctAnswer ? (
          <p className="mt-1 text-[10px] text-emerald-600">
            Answer: {question.correctAnswer}
          </p>
        ) : null}
      </div>
      <div className="flex gap-1">
        <button
          onClick={() => quiz.reorder(question.id, "up")}
          disabled={isPending || index === 0}
          className={`${ICON_BUTTON_CLASS} disabled:opacity-50`}
          title="Move up"
        >
          <ArrowUp className="size-2.5" />
        </button>
        <button
          onClick={() => quiz.reorder(question.id, "down")}
          disabled={isPending || isLast}
          className={`${ICON_BUTTON_CLASS} disabled:opacity-50`}
          title="Move down"
        >
          <ArrowDown className="size-2.5" />
        </button>
        <button
          aria-label="Edit question"
          onClick={() => quiz.startEdit(question.id)}
          className={ICON_BUTTON_CLASS}
        >
          <PencilLine className="size-2.5" />
        </button>
        <button
          aria-label="Delete question"
          onClick={() => quiz.remove(question.id)}
          disabled={isPending}
          className="flex h-6 items-center gap-1 rounded-sm border border-red-200 px-1.5 text-[10px] text-red-500 hover:bg-red-50 disabled:opacity-50"
        >
          <Trash2 className="size-2.5" />
        </button>
      </div>
    </div>
  );
}

function AddQuestionForm({
  quiz,
  isPending,
}: {
  quiz: QuizEditorState;
  isPending: boolean;
}) {
  const form = quiz.addForm;

  return (
    <div className="rounded-sm border border-dashed border-zinc-200 p-3">
      <p className="mb-1.5 flex items-center gap-1 text-[10px] font-medium text-zinc-400">
        <Plus className="size-3" />
        Add question
      </p>
      <InlineError message={form.error} spacing="mb-2" />
      <div className="grid gap-1.5">
        <div className="relative">
          <select
            data-select-chevron="external"
            aria-label="Question type"
            value={form.type}
            onChange={(event) => form.setType(event.target.value as QuestionType)}
            className="h-7 w-full appearance-none rounded-sm border border-zinc-200 pl-2 pr-6 text-xs outline-none"
          >
            <option value="multiple_choice">Multiple choice</option>
            <option value="short_text">Short text</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 size-3 -translate-y-1/2 text-zinc-400" />
        </div>
        <input
          aria-label="Question text"
          type="text"
          value={form.text}
          onChange={(event) => form.setText(event.target.value)}
          placeholder="Question text"
          className="h-7 w-full rounded-sm border border-zinc-200 px-2 text-xs outline-none placeholder:text-zinc-300"
        />
        {form.type === "multiple_choice" ? (
          <textarea
            aria-label="Answer options"
            value={form.options}
            onChange={(event) => form.setOptions(event.target.value)}
            rows={3}
            placeholder={OPTIONS_PLACEHOLDER}
            className="w-full rounded-sm border border-zinc-200 px-2 py-1.5 text-xs outline-none placeholder:text-zinc-300"
          />
        ) : null}
        <input
          aria-label="Correct answer"
          type="text"
          value={form.answer}
          onChange={(event) => form.setAnswer(event.target.value)}
          placeholder="Correct answer"
          className="h-7 w-full rounded-sm border border-zinc-200 px-2 text-xs outline-none placeholder:text-zinc-300"
        />
        <button
          onClick={quiz.add}
          disabled={isPending || !form.text.trim()}
          className="flex h-7 w-fit items-center gap-1.5 rounded-sm bg-[var(--color-brand-blue)] px-3 text-xs font-medium text-white hover:bg-[var(--color-brand-blue-hover)] disabled:opacity-50"
        >
          <Plus className="size-3" />
          Add question
        </button>
      </div>
    </div>
  );
}
