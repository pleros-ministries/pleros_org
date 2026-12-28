import { expect, test } from "vitest";
import { teachingDate, teachingTitle } from "./teaching-title";

test("a title loses the date it ends in, whichever way round it's written", () => {
  expect(teachingTitle("Understanding the Gospel - Mar. 17, 2021")).toBe("Understanding the Gospel");
  expect(teachingTitle("What the Church Should Do to You - 4 Sept, 2024")).toBe("What the Church Should Do to You");
  expect(teachingTitle("Boldness – The Basis, Persona and Walk - 13 Oct, 2024")).toBe("Boldness – The Basis, Persona and Walk");
  expect(teachingTitle("Devotion - Our Fellowship with the Father - Apr. 11, 2021")).toBe("Devotion - Our Fellowship with the Father");
  expect(teachingTitle("Faith for Purpose")).toBe("Faith for Purpose");
});

test("dates read day first", () => {
  expect(teachingDate("Jun 2, 2021")).toBe("2 Jun 2021");
  expect(teachingDate(null)).toBeNull();
  expect(teachingDate("2021")).toBe("2021");
});
