const DATED = /\s*[-–]\s*(?:\d{1,2}\s+[A-Z][a-z]{2,8}\.?|[A-Z][a-z]{2,8}\.?\s+\d{1,2})\s*,?\s*\d{4}\s*$/;

/** A Library title without the date it ends in: "New Tongues - Apr. 11, 2021" and "Increase - 18 Aug, 2024" alike. */
export function teachingTitle(title: string) {
  return title.replace(DATED, "").trim();
}

/** "Jun 2, 2021", as the Library stores it, as "2 Jun 2021"; anything else is left as it is. */
export function teachingDate(date: string | null | undefined) {
  if (!date) return null;
  const parts = /^([A-Z][a-z]+)\.?\s+(\d{1,2}),\s+(\d{4})$/.exec(date.trim());
  return parts ? `${parts[2]} ${parts[1]} ${parts[3]}` : date;
}
