"use client";

import { useState } from "react";

import {
  createNewLevel,
  removeLevelAction,
  updateLevelContent,
} from "@/app/ppc/_actions/content-actions";
import {
  getNextLevelSortOrder,
  removeLevelFromOrder,
  renumberLevelsForTarget,
} from "@/lib/ppc-content-cms";

import { pickNeighbour } from "./helpers";
import type { ContentCms } from "./use-content-cms";
import type { Level } from "./types";

function useCreateLevelForm() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  return { title, setTitle, description, setDescription, error, setError };
}

/** Choosing, creating, saving and deleting levels. */
export function useLevelActions(cms: ContentCms) {
  const {
    activeLevel,
    levelForm,
    levelRecords,
    run,
    setActiveLevelId,
    setIsCreateLessonOpen,
    setIsCreateLevelOpen,
    setLevelRecords,
    workspaceFeedback,
  } = cms;
  const createForm = useCreateLevelForm();

  const openFirstLesson = (level: Level) => {
    const firstLesson = level.lessons[0];
    if (firstLesson) {
      cms.selectLesson(firstLesson);
    } else {
      cms.clearSelectedLesson();
    }
  };

  const selectLevel = (level: Level) => {
    setActiveLevelId(level.id);
    openFirstLesson(level);
    setIsCreateLessonOpen(level.lessons.length === 0);
    cms.lessonFeedback.clear();
    workspaceFeedback.clear();
  };

  const toggleCreateLevel = () => {
    setIsCreateLevelOpen((current) => !current);
    createForm.setError(null);
  };

  const createLevel = () => {
    if (!createForm.title.trim()) {
      createForm.setError("Level title is required.");
      return;
    }

    run(async () => {
      const createdLevel = await createNewLevel({
        title: createForm.title.trim(),
        description: createForm.description.trim() || null,
      });

      if (createdLevel.error !== null) {
        createForm.setError(createdLevel.error);
        return;
      }

      const nextLevel: Level = {
        id: createdLevel.id,
        title: createdLevel.title,
        description: createdLevel.description,
        sortOrder: createdLevel.sortOrder,
        lessons: [],
        publishedCount: 0,
        draftCount: 0,
        totalLessons: 0,
      };

      setLevelRecords((prev) =>
        [...prev, nextLevel].sort((left, right) => left.sortOrder - right.sortOrder),
      );
      setActiveLevelId(nextLevel.id);
      cms.clearSelectedLesson();
      setIsCreateLevelOpen(false);
      setIsCreateLessonOpen(true);
      createForm.setTitle("");
      createForm.setDescription("");
      createForm.setError(null);
      workspaceFeedback.show("New level created.");
    });
  };

  const saveLevel = () => {
    if (!activeLevel) return;

    const parsedSortOrder = Number.parseInt(levelForm.sortOrder, 10);
    if (!levelForm.title.trim()) {
      workspaceFeedback.show("Level title is required.", "error");
      return;
    }

    if (!Number.isInteger(parsedSortOrder) || parsedSortOrder < 1) {
      workspaceFeedback.show(
        "Level order must be a whole number greater than zero.",
        "error",
      );
      return;
    }

    run(async () => {
      const savedLevel = await updateLevelContent(activeLevel.id, {
        title: levelForm.title.trim(),
        description: levelForm.description.trim() || null,
        sortOrder: parsedSortOrder,
      });

      if (savedLevel.error !== null) {
        workspaceFeedback.show(savedLevel.error, "error");
        return;
      }

      const reorderedLevels =
        parsedSortOrder !== activeLevel.sortOrder
          ? renumberLevelsForTarget(levelRecords, activeLevel.id, parsedSortOrder)
          : null;

      setLevelRecords((prev) =>
        (reorderedLevels ?? prev).map((level) =>
          level.id === savedLevel.id
            ? {
                ...level,
                title: savedLevel.title,
                description: savedLevel.description,
                sortOrder: savedLevel.sortOrder,
              }
            : level,
        ),
      );
      setActiveLevelId(savedLevel.id);
      workspaceFeedback.show("Level details saved.");
    });
  };

  const deleteLevel = () => {
    const deletionState = levelForm.deletionState;
    if (!activeLevel || !deletionState) return;

    if (!deletionState.canDelete) {
      workspaceFeedback.show(deletionState.detail, "error");
      return;
    }

    run(async () => {
      const result = await removeLevelAction(activeLevel.id);

      if (result.error) {
        workspaceFeedback.show(result.error, "error");
        return;
      }

      const currentIndex = levelRecords.findIndex(
        (level) => level.id === activeLevel.id,
      );
      const remainingLevels = removeLevelFromOrder(levelRecords, activeLevel.id);
      const nextLevel = pickNeighbour(remainingLevels, currentIndex);

      setLevelRecords(remainingLevels);
      levelForm.setDeleteConfirmId(null);

      if (nextLevel) {
        setActiveLevelId(nextLevel.id);
        openFirstLesson(nextLevel);
        setIsCreateLessonOpen(!nextLevel.lessons[0]);
        workspaceFeedback.show(`Deleted ${activeLevel.title}.`);
        return;
      }

      setActiveLevelId(null);
      cms.clearSelectedLesson();
      setIsCreateLevelOpen(true);
      setIsCreateLessonOpen(false);
      workspaceFeedback.show(
        "Deleted the last level. Create a new level to keep authoring.",
      );
    });
  };

  return {
    createForm,
    nextLevelSortOrder: getNextLevelSortOrder(levelRecords),
    selectLevel,
    toggleCreateLevel,
    createLevel,
    saveLevel,
    deleteLevel,
  };
}

export type LevelActions = ReturnType<typeof useLevelActions>;
