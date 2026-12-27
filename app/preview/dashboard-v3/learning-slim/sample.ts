import type { LearningHubData } from "@/lib/dashboard/learning-hub";
import type { CertificationFacts } from "@/lib/db/queries/sogp-certification-facts";

/** Sample data for the Learning and SOGP page previews: fake progress only, no real people. */
const LEVEL_TWO = ["Introduction to Doctrinal Summaries", "Bibliology", "God and His Eternal Purpose", "Biblical Origin and Ontology", "Sin and Its Implication", "God’s Wisdom Towards Redemption", "Christology", "Redemption", "Church and Its Mission", "Eschatology", "The New Creation"];

export const SAMPLE_HUB: LearningHubData = {
  path: "traditional", listening: null, state: "active", planless: false, finished: null, prompt: null, catchUp: null,
  today: {
    noun: "teaching", note: null, about: { guid: "sample", title: LEVEL_TWO[3]! },
    listens: [{ title: LEVEL_TWO[3]!, line: "Press play to start", href: "#", listened: false, mark: null, position: { seconds: 1020, duration: 2880 } }],
    assessment: { done: false, href: "#" }, written: { done: false, href: "#" },
  },
  certificate: { available: false, done: 8, total: 50 },
  folds: [{ key: "level", title: "Level 2 · Doctrinal summaries", line: "3 of 11 listened",
    items: LEVEL_TWO.map((title, index) => ({ key: title, lead: String(index + 1), title, done: index < 3, today: index === 3, href: index < 4 ? "#" : null })) }],
};

export const SAMPLE_FACTS: CertificationFacts = {
  pathLabel: "Doctrinal path", podcast: false, video: false, learningDone: 9, learningTotal: 50, learningPass: false,
  levels: [{ level: 1, title: "Foundations", done: 5, total: 5 }, { level: 2, title: "Doctrinal summaries", done: 4, total: 11 }, { level: 3, title: "Foundational teachings", done: 0, total: 34 }],
  learningLabel: "PPC teachings with their assessments", resumeHref: "#",
  reviews: { attended: 1, missed: 0, madeUp: 0, outstandingMakeups: 0, owed: 1, outstanding: 0, reviewPass: true },
  prayer: { present: 6, total: 9, percent: 64, required: 80, pass: false },
  meetsRequirements: false, certificateAvailable: false,
};
