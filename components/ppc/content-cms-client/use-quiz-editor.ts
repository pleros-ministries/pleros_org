"use client";

import { useState, type Dispatch, type SetStateAction } from "react";

import {
  addQuizQuestion,
  editQuizQuestion,
  removeQuizQuestion,
  reorderQuizQuestion,
} from "@/app/ppc/_actions/content-actions";
import {
  moveQuestionInOrder,
  validateQuizQuestionDraft,
} from "@/lib/ppc-content-cms";

import type {
  QuestionType,
  QuestionsByLesson,
  QuizQuestion,
  RunAction,
} from "./types";

function useAddQuestionForm() {
  const [type, setType] = useState<QuestionType>("multiple_choice");
  const [text, setText] = useState("");
  const [options, setOptions] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);

  return {
    type,
    setType,
    text,
    setText,
    options,
    setOptions,
    answer,
    setAnswer,
    error,
    setError,
  };
}

function useEditQuestionForm() {
  const [id, setId] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [options, setOptions] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);

  return {
    id,
    setId,
    text,
    setText,
    options,
    setOptions,
    answer,
    setAnswer,
    error,
    setError,
  };
}

type QuizEditorInput = {
  lessonId: number | null;
  lessonQuestions: QuizQuestion[];
  setQuestions: Dispatch<SetStateAction<QuestionsByLesson>>;
  run: RunAction;
};

/** Adding, editing, removing and ordering the chosen lesson's quiz questions. */
export function useQuizEditor({
  lessonId,
  lessonQuestions,
  setQuestions,
  run,
}: QuizEditorInput) {
  const addForm = useAddQuestionForm();
  const editForm = useEditQuestionForm();
  const [feedback, setFeedback] = useState<string | null>(null);

  const updateLessonQuestions = (
    targetLessonId: number,
    update: (current: QuizQuestion[]) => QuizQuestion[],
  ) =>
    setQuestions((prev) => ({
      ...prev,
      [targetLessonId]: update(prev[targetLessonId] ?? []),
    }));

  const add = () => {
    if (!addForm.text.trim() || lessonId == null) return;
    const validation = validateQuizQuestionDraft({
      questionType: addForm.type,
      questionText: addForm.text,
      optionsText: addForm.options,
      correctAnswer: addForm.answer,
    });
    if ("error" in validation) {
      addForm.setError(validation.error);
      return;
    }

    run(async () => {
      const q = await addQuizQuestion({
        lessonId,
        questionType: addForm.type,
        questionText: addForm.text.trim(),
        options: validation.options,
        correctAnswer: addForm.answer.trim() || null,
        sortOrder: lessonQuestions.length + 1,
      });
      if (q) {
        updateLessonQuestions(lessonId, (current) => [
          ...current,
          q as unknown as QuizQuestion,
        ]);
      }
      addForm.setText("");
      addForm.setOptions("");
      addForm.setAnswer("");
      addForm.setError(null);
      setFeedback("Question added.");
    });
  };

  const startEdit = (questionId: number) => {
    const q = lessonQuestions.find((question) => question.id === questionId);
    if (!q) return;
    editForm.setId(questionId);
    editForm.setText(q.questionText);
    editForm.setOptions(q.options?.join("\n") ?? "");
    editForm.setAnswer(q.correctAnswer ?? "");
    editForm.setError(null);
  };

  const cancelEdit = () => {
    editForm.setId(null);
    editForm.setError(null);
  };

  const saveEdit = () => {
    const editingId = editForm.id;
    if (editingId == null || lessonId == null) return;
    const editingQuestion = lessonQuestions.find(
      (question) => question.id === editingId,
    );
    if (!editingQuestion) return;

    const validation = validateQuizQuestionDraft({
      questionType: editingQuestion.questionType as QuestionType,
      questionText: editForm.text,
      optionsText: editForm.options,
      correctAnswer: editForm.answer,
    });
    if ("error" in validation) {
      editForm.setError(validation.error);
      return;
    }

    run(async () => {
      await editQuizQuestion(editingId, {
        questionText: editForm.text.trim() || undefined,
        options: validation.options,
        correctAnswer: editForm.answer.trim() || null,
      });
      updateLessonQuestions(lessonId, (current) =>
        current.map((q) =>
          q.id === editingId
            ? {
                ...q,
                questionText: editForm.text.trim() || q.questionText,
                options: validation.options,
                correctAnswer: editForm.answer.trim() || null,
              }
            : q,
        ),
      );
      cancelEdit();
      setFeedback("Question updated.");
    });
  };

  const remove = (questionId: number) => {
    if (lessonId == null) return;
    run(async () => {
      await removeQuizQuestion(questionId);
      updateLessonQuestions(lessonId, (current) =>
        current.filter((q) => q.id !== questionId),
      );
      setFeedback("Question removed.");
    });
  };

  const reorder = (questionId: number, direction: "up" | "down") => {
    if (lessonId == null) return;

    const reorderedQuestions = moveQuestionInOrder(
      lessonQuestions,
      questionId,
      direction,
    );
    if (reorderedQuestions === lessonQuestions) return;

    run(async () => {
      await reorderQuizQuestion(lessonId, questionId, direction);
      updateLessonQuestions(lessonId, () => reorderedQuestions);
      setFeedback("Question order updated.");
    });
  };

  return {
    addForm,
    editForm,
    feedback,
    add,
    startEdit,
    cancelEdit,
    saveEdit,
    remove,
    reorder,
    /** Forget the open edit and any messages when another lesson is chosen. */
    resetForLesson: () => {
      cancelEdit();
      setFeedback(null);
      addForm.setError(null);
    },
  };
}

export type QuizEditorState = ReturnType<typeof useQuizEditor>;
