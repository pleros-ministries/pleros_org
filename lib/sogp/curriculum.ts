export type SogpCurriculumLevel = 1 | 2 | 3 | 4;

export type SogpCurriculumTrack = {
  sourceLevelId: 1 | 2 | 3;
  sourceLessonNumber: number;
  title: string;
  curriculumLevel: SogpCurriculumLevel;
  curriculumOrder: number;
  levelPosition: number;
  isRequired: true;
};

export type SogpCurriculumLevelDefinition = {
  level: SogpCurriculumLevel;
  title: string;
  description: string;
  tracks: SogpCurriculumTrack[];
};

const levelDefinitions = [
  {
    level: 1,
    title: "Gospel foundations and the Spirit",
    description: "Foundational truth, discipline, and the baptism of the Holy Ghost.",
    sources: [
      [1, 1, "Gospel: The Word of Truth"],
      [1, 2, "God’s Purpose: Why We Exist"],
      [1, 3, "The New Creation: Who You Are in Christ"],
      [1, 4, "Faith Stand: How to Grow in Christ"],
      [3, 2, "Discipline – The Drive of the Spirit"],
      [3, 1, "Baptism of the Holy Ghost"],
    ],
  },
  {
    // Levels are separate Doctrinal paths (user, 2 December 2026): the old Level 3 joined Level 2,
    // the old Level 4 became Level 3, and Level 4 waits for its tracks.
    level: 2,
    title: "Doctrinal summaries",
    description: "A clear doctrinal foundation, from Scripture and God’s purpose through Christ, the Church and the new creation.",
    sources: [
      [2, 1, "Introduction to Doctrinal Summaries"],
      [2, 2, "Bibliology"],
      [2, 3, "God and His Eternal Purpose"],
      [2, 4, "Biblical Origin and Ontology"],
      [2, 5, "Sin and Its Implication"],
      [2, 6, "God’s Wisdom Towards Redemption"],
      [2, 7, "Christology"],
      [2, 8, "Redemption"],
      [2, 9, "Church and Its Mission"],
      [2, 10, "Eschatology"],
      [2, 11, "The New Creation"],
      [3, 3, "The Walk of Faith"],
    ],
  },
  {
    level: 3,
    title: "Practical walk and assignment",
    description: "Prayer, authority, healing, assignment, and supernatural life.",
    sources: [
      [3, 4, "The Life of Prayer"],
      [3, 5, "Believer’s Authority"],
      [3, 6, "Healing in the Newness of Life"],
      [3, 7, "Natural Assignment in the Newness of Life"],
      [3, 8, "Spiritual Assignment in the Newness of Life"],
      [3, 9, "Supernatural in the Newness of Life"],
    ],
  },
  {
    level: 4,
    title: "Coming soon",
    description: "Level 4 is being prepared.",
    sources: [],
  },
] as const;

// Levels hold different numbers of tracks (Level 2 has twelve, Level 4 none yet), so a
// track's place counts on from the levels before it.
const levelStarts = levelDefinitions.map((_, index) =>
  levelDefinitions.slice(0, index).reduce((sum, definition) => sum + definition.sources.length, 0),
);

export const SOGP_LEVELS: SogpCurriculumLevelDefinition[] =
  levelDefinitions.map((definition, levelIndex) => ({
    level: definition.level,
    title: definition.title,
    description: definition.description,
    tracks: definition.sources.map(
      ([sourceLevelId, sourceLessonNumber, title], index) => ({
        sourceLevelId,
        sourceLessonNumber,
        title,
        curriculumLevel: definition.level,
        curriculumOrder: levelStarts[levelIndex]! + index + 1,
        levelPosition: index + 1,
        isRequired: true,
      }),
    ),
  }));

export const SOGP_TRACKS = SOGP_LEVELS.flatMap((level) => level.tracks);

export function getSogpLevel(level: SogpCurriculumLevel) {
  const definition = SOGP_LEVELS.find((item) => item.level === level);
  if (!definition) throw new Error(`Unknown SOGP level ${level}.`);
  return definition;
}

export function validateSogpCurriculum(tracks: SogpCurriculumTrack[]) {
  const issues: string[] = [];
  if (tracks.length !== 24) {
    issues.push("SOGP curriculum must contain exactly 24 tracks.");
  }
  if (
    new Set(
      tracks.map(
        (track) => `${track.sourceLevelId}.${track.sourceLessonNumber}`,
      ),
    ).size !== tracks.length
  ) {
    issues.push("SOGP curriculum source coordinates must be unique.");
  }
  if (
    new Set(tracks.map((track) => track.curriculumOrder)).size !== tracks.length
  ) {
    issues.push("SOGP curriculum positions must be unique.");
  }
  return issues;
}
