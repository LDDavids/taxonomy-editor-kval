import { expect, it } from "vitest";
import { compareColumnItems, type ColumnSort } from "./columnSort";
import type { Item } from "./project";

const items: Item[] = [
  { id: "latest", columnId: "papers", label: "Paper 10", values: { year: 2024 } },
  { id: "unknown", columnId: "papers", label: "Paper 1" },
  { id: "oldest", columnId: "papers", label: "Paper 2", values: { year: 1998 } }
];

function sortedIds(criterion: ColumnSort["criterion"], direction: ColumnSort["direction"]) {
  return [...items].sort((a, b) => compareColumnItems(a, b, { criterion, direction })).map(item => item.id);
}

it("keeps the original order by default and sorts names in either direction", () => {
  expect(sortedIds("default", "desc")).toEqual(["latest", "unknown", "oldest"]);
  expect(sortedIds("name", "asc")).toEqual(["unknown", "oldest", "latest"]);
  expect(sortedIds("name", "desc")).toEqual(["latest", "oldest", "unknown"]);
});

it("changes the year direction while leaving undated publications last", () => {
  expect(sortedIds("year", "asc")).toEqual(["oldest", "latest", "unknown"]);
  expect(sortedIds("year", "desc")).toEqual(["latest", "oldest", "unknown"]);
});
