export type Lesson = {
  id: number;
  lessonNumber: number;
  title: string;
  status: string;
  audioUrl: string | null;
  audioUploadKey: string | null;
  audioFileName: string | null;
  audioFileSize: number | null;
  audioUploadedAt: string | null;
  notesContent: string | null;
  responsePrompt: string | null;
  responseMarkingGuide: string | null;
};

export type Level = {
  id: number;
  title: string;
  description: string | null;
  sortOrder: number;
  lessons: Lesson[];
  publishedCount: number;
  draftCount: number;
  totalLessons: number;
};

export type QuizQuestion = {
  id: number;
  lessonId: number;
  questionType: string;
  questionText: string;
  options: string[] | null;
  correctAnswer: string | null;
  sortOrder: number;
};

export type QuestionsByLesson = Record<number, QuizQuestion[]>;

export type ContentCmsClientProps = {
  levels: Level[];
  initialQuestions: QuestionsByLesson;
};

export type QuestionType = "multiple_choice" | "short_text";

export type LessonStatus = "draft" | "published";

export type AudioUploadTarget = "create" | "edit";

export type UploadedLessonAudioAsset = {
  url: string;
  uploadKey: string;
  fileName: string;
  fileSize: number | null;
  uploadedAt: string | null;
};

export type AudioUploadState = {
  target: AudioUploadTarget | null;
  fileName: string | null;
  progress: number;
  error: string | null;
  success: string | null;
};

export type FeedbackTone = "default" | "error";

/** Runs a server action in a transition, then refreshes the route. */
export type RunAction = (task: () => Promise<void>) => void;
