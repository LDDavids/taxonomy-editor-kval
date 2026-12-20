import { expect, it } from "vitest";
import { formatSecondaryText, isGroupingEnabled, type Column, type Item } from "./project";

const column: Column = { id: "activity", label: "Activity", fields: [
  { id: "start", label: "Start time", type: "time" },
  { id: "end", label: "End time", type: "time" },
  { id: "count", label: "Count", type: "number" }
] };
const item: Item = { id: "hike", columnId: column.id, label: "Hike", values: { start: "09:00", end: "11:30", count: 0 } };

it("joins configured secondary fields in display order and skips empty values", () => {
  const formatted = { ...column, secondaryText: { fieldIds: ["start", "end"], separator: " - " } };
  expect(formatSecondaryText(formatted, item)).toBe("09:00 - 11:30");
  expect(formatSecondaryText(formatted, { ...item, values: { end: "11:30" } })).toBe("11:30");
  expect(formatSecondaryText(formatted, { ...item, values: {} })).toBe("");
  expect(formatSecondaryText({ ...column, secondaryFieldId: "count" }, item)).toBe("0");
});

it("keeps existing groups visible until explicitly disabled", () => {
  const grouped = { ...item, group: "Morning" };
  expect(isGroupingEnabled(column, [item])).toBe(false);
  expect(isGroupingEnabled(column, [grouped])).toBe(true);
  expect(isGroupingEnabled({ ...column, groupingEnabled: false }, [grouped])).toBe(false);
  expect(isGroupingEnabled({ ...column, groupingEnabled: true }, [item])).toBe(true);
});
