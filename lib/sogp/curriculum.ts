export type SogpCurriculumLevel = 1 | 2 | 3;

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

// The Doctrinal path's levels are PPC's Levels 1 to 3 (Pastor, 2 December 2026): every
// teaching of each level, in order, a day each. A track's source is its PPC lesson
// (level, number); Level 3 follows the 34 recordings (user, 3 December 2026).
const levelDefinitions = [
  {
    level: 1,
    title: "Foundations",
    description: "Life in the Gospel and the fulfilment of God’s purpose.",
    sources: [
      [1, 1, "Gospel: The Word of Truth"],
      [1, 2, "God’s Purpose: Why We Exist"],
      [1, 3, "The New Creation: Who You Are in Christ"],
      [1, 4, "Faith Stand: How to Grow in Christ"],
      [1, 5, "Commitment: How to Fulfil Purpose"],
    ],
  },
  {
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
    ],
  },
  {
    level: 3,
    title: "Foundational teachings",
    description: "Foundational teachings for the walk in God’s purpose: prayer, authority, assignment, the Church and the last days.",
    sources: [
      [3, 1, "Knowing God in Truth"],
      [3, 2, "The Process of Bible Interpretation"],
      [3, 3, "Reality of Redemption"],
      [3, 4, "Roadmap of Purpose"],
      [3, 5, "Baptism of the Holy Ghost"],
      [3, 6, "Discipleship – The Path for Growth"],
      [3, 7, "Your Place in the Local Church"],
      [3, 8, "The Walk of Faith"],
      [3, 9, "The Life of Prayer"],
      [3, 10, "True Worship"],
      [3, 11, "The Newness of Life"],
      [3, 12, "The Forgiveness of Sins"],
      [3, 13, "The Truth on Morality"],
      [3, 14, "The Righteousness of God in Christ"],
      [3, 15, "The Love Nature"],
      [3, 16, "Spiritual Warfare"],
      [3, 17, "Believer’s Authority"],
      [3, 18, "Healing in the Newness of Life"],
      [3, 19, "Supernatural in the Newness of Life"],
      [3, 20, "Leading in the Newness of Life"],
      [3, 21, "Relationship in the Newness of Life"],
      [3, 22, "Natural Assignment in the Newness of Life"],
      [3, 23, "Spiritual Assignment in the Newness of Life"],
      [3, 24, "The Hidden Man"],
      [3, 25, "Discipline – The Drive of the Spirit"],
      [3, 26, "Faith for Natural Life"],
      [3, 27, "Biblical Financial Stewardship"],
      [3, 28, "Angels – Ministers in God’s Purpose"],
      [3, 29, "The Law – The Content and Its Systems"],
      [3, 30, "Concerning the Last Days"],
      [3, 31, "Understanding the Book of Revelation"],
      [3, 32, "Civic Responsibility in God’s Purpose"],
      [3, 33, "The Decision of a Local Church"],
      [3, 34, "Leadership in the Body of Christ"],
    ],
  }
] as const;

// Levels hold different numbers of tracks (5, 11 and 34), so a track's place counts on
// from the levels before it.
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
/** PPC Levels 1 to 3: 5 + 11 + 34 teachings. */
export const SOGP_TRACK_COUNT = 50;

export function getSogpLevel(level: SogpCurriculumLevel) {
  const definition = SOGP_LEVELS.find((item) => item.level === level);
  if (!definition) throw new Error(`Unknown SOGP level ${level}.`);
  return definition;
}

export function validateSogpCurriculum(tracks: SogpCurriculumTrack[]) {
  const issues: string[] = [];
  if (tracks.length !== SOGP_TRACK_COUNT) {
    issues.push(`SOGP curriculum must contain exactly ${SOGP_TRACK_COUNT} tracks.`);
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
