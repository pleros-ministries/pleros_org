import type { DiscipleshipJourneyVideoItem } from "./discipleship-journey-content";

const sharedPlayIconSrc =
  "/site/home/assets/questions-pathway/video-circle-icon.webp";

const sharedVideoDescription =
  "Your daily dose of God's Word helping you fulfil God's purpose";

/**
 * On Cloudflare (moved from Google Drive, user, 27 December 2026): each video in four sizes, so quality
 * follows the connection, with its cover beside it. Made and uploaded as in docs/handover/2026-12-27-foundations-videos.md.
 */
const base = "https://media.pleros.org/videos/discipleship-foundations";

export const discipleshipFoundationsVideos: DiscipleshipJourneyVideoItem[] = [
  {
    id: "salvation",
    title: "Salvation",
    description: sharedVideoDescription,
    thumbnailSrc: `${base}/salvation/cover.jpg`,
    playIconSrc: sharedPlayIconSrc,
    href: `${base}/salvation/master.m3u8`,
    orientation: "portrait",
  },
  {
    id: "baptism-of-the-holy-ghost",
    title: "Baptism of the Holy Ghost",
    description: sharedVideoDescription,
    thumbnailSrc: `${base}/baptism-of-the-holy-ghost/cover.jpg`,
    playIconSrc: sharedPlayIconSrc,
    href: `${base}/baptism-of-the-holy-ghost/master.m3u8`,
    orientation: "portrait",
  },
  {
    id: "healing",
    title: "Healing",
    description: sharedVideoDescription,
    thumbnailSrc: `${base}/healing/cover.jpg`,
    playIconSrc: sharedPlayIconSrc,
    href: `${base}/healing/master.m3u8`,
    orientation: "portrait",
  },
  {
    id: "intro-to-gods-purpose",
    title: "Intro to God's Purpose",
    description: sharedVideoDescription,
    thumbnailSrc: `${base}/intro-to-gods-purpose/cover.jpg`,
    playIconSrc: sharedPlayIconSrc,
    href: `${base}/intro-to-gods-purpose/master.m3u8`,
    orientation: "portrait",
  },
  {
    id: "the-new-creation",
    title: "The New Creation",
    description: sharedVideoDescription,
    thumbnailSrc: `${base}/the-new-creation/cover.jpg`,
    playIconSrc: sharedPlayIconSrc,
    href: `${base}/the-new-creation/master.m3u8`,
    orientation: "portrait",
  },
  {
    id: "assignment",
    title: "Assignment",
    description: sharedVideoDescription,
    thumbnailSrc: `${base}/assignment/cover.jpg`,
    playIconSrc: sharedPlayIconSrc,
    href: `${base}/assignment/master.m3u8`,
    orientation: "portrait",
  },
  {
    id: "spiritual-growth",
    title: "Spiritual Growth",
    description: sharedVideoDescription,
    thumbnailSrc: `${base}/spiritual-growth/cover.jpg`,
    playIconSrc: sharedPlayIconSrc,
    href: `${base}/spiritual-growth/master.m3u8`,
    orientation: "portrait",
  },
  {
    id: "faithstand",
    title: "Faithstand",
    description: sharedVideoDescription,
    thumbnailSrc: `${base}/faithstand/cover.jpg`,
    playIconSrc: sharedPlayIconSrc,
    href: `${base}/faithstand/master.m3u8`,
    orientation: "portrait",
  },
  {
    id: "discipline",
    title: "Discipline",
    description: sharedVideoDescription,
    thumbnailSrc: `${base}/discipline/cover.jpg`,
    playIconSrc: sharedPlayIconSrc,
    href: `${base}/discipline/master.m3u8`,
    orientation: "portrait",
  },
  {
    id: "local-church",
    title: "Local Church",
    description: sharedVideoDescription,
    thumbnailSrc: `${base}/local-church/cover.jpg`,
    playIconSrc: sharedPlayIconSrc,
    href: `${base}/local-church/master.m3u8`,
    orientation: "portrait",
  },
];
