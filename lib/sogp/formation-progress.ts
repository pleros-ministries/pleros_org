const LAGOS_DATE_PARTS_FORMAT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Lagos",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function toLagosDateKey(date: Date) {
  const parts = LAGOS_DATE_PARTS_FORMAT.formatToParts(date);
  const value = (type: "year" | "month" | "day") =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function countDistinctLagosActivityDays(dates: Date[]) {
  return new Set(dates.map(toLagosDateKey)).size;
}
