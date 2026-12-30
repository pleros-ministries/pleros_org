export type WelcomePackHubCard = {
  id: "orientation" | "gifts" | "setup";
  title: string;
  description: string;
  href: string;
  imageSrc: string;
};

export function getWelcomePackHubCards(
  basePath = "/dashboard/welcomepack",
): WelcomePackHubCard[] {
  return [
    {
      id: "orientation",
      title: "Orientation",
      description: "Understand the journey and what comes next.",
      href: `${basePath}/orientation`,
      imageSrc: "/site/sogp/sogp-welcome-WaXgk9zqi78.jpg",
    },
    {
      id: "gifts",
      title: "Gifts",
      description: "Open your books and other Welcome Pack resources.",
      href: `${basePath}/gifts`,
      imageSrc:
        "/assets/dashboard/welcome-pack-main-gift/ebook-purpose-welcome-card.png",
    },
    {
      id: "setup",
      title: "Get the app",
      description:
        "Add Pleros to your home screen.",
      href: `${basePath}/setup`,
      imageSrc: "/site/home/assets/dashboard-cards/4-prayer-watch-bg.webp",
    },
  ];
}
