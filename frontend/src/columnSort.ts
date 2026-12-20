import type { Item } from "./project";

export interface ColumnSort {
  criterion: "default" | "name" | "year";
  direction: "asc" | "desc";
}

export function compareColumnItems(left: Item, right: Item, sort: ColumnSort): number {
  if (sort.criterion === "default") return 0;
  const a = sort.criterion === "name" ? left.label : left.values?.year;
  const b = sort.criterion === "name" ? right.label : right.values?.year;

  // Keep publications with no year below dated publications in both directions.
  if (a === undefined || a === "") return b === undefined || b === "" ? 0 : 1;
  if (b === undefined || b === "") return -1;
  const order = typeof a === "number" && typeof b === "number"
    ? a - b
    : String(a).localeCompare(String(b), undefined, { numeric: true });
  return sort.direction === "desc" ? -order : order;
}
