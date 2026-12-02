import { expect, test } from "vitest";

import { sentLine, summariseGroupsToday } from "./groups-today";

const person = (name: string, reportedToday: boolean, silentDays = 0) => ({ userId: name, name, groupName: "Leaders", reportedToday, silentDays });

test("Your groups today names who sent theirs and a few to check on, longest silent first", () => {
  const summary = summariseGroupsToday([person("Ada Bello", true), person("Tolu Ade", true), person("Kemi Okoro", true), person("Chidi Eze", true),
    person("Ife Jay", false, 0), person("Bola Martins", false, 4), person("Seun Akande", false, 2), person("Dayo Lane", false, 1)])!;
  expect(summary.sentCount).toBe(4);
  expect(summary.total).toBe(8);
  expect(summary.others.map(row => row.name)).toEqual(["Bola Martins", "Seun Akande", "Dayo Lane"]);
  expect(summary.othersCount).toBe(4);
  expect(sentLine(summary)).toBe("Ada Bello, Tolu Ade and 2 others sent their reports");
});

test("the line reads right for none, one, two and everyone", () => {
  expect(summariseGroupsToday([])).toBeNull();
  expect(sentLine({ sent: [], sentCount: 0, total: 3 })).toBe("No one has reported yet today");
  expect(sentLine({ sent: ["Ada Bello"], sentCount: 1, total: 3 })).toBe("Ada Bello sent their report");
  expect(sentLine({ sent: ["Ada Bello", "Tolu Ade"], sentCount: 2, total: 3 })).toBe("Ada Bello and Tolu Ade sent their reports");
  expect(sentLine({ sent: ["Ada Bello", "Tolu Ade", "Kemi Okoro"], sentCount: 3, total: 3 })).toBe("Everyone has reported today");
});
