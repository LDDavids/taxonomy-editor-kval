export type Pair = [string, string];
export type MatchMode = "OR" | "AND";
export type FieldType = "text" | "number" | "date" | "time" | "datetime-local" | "url";

export interface Field {
  id: string;
  label: string;
  type: FieldType;
}

export interface Column {
  id: string;
  label: string;
  fields: Field[];
  secondaryFieldId?: string;
  secondaryText?: { fieldIds: string[]; separator: string };
  sortable?: boolean;
  hierarchical?: boolean;
  groupingEnabled?: boolean;
  width?: number;
}

export interface Item {
  id: string;
  columnId: string;
  label: string;
  code?: string;
  url?: string;
  values?: Record<string, string | number>;
  parentId?: string;
  group?: string;
}

export interface Project {
  id: string;
  name: string;
  columns: Column[];
  items: Item[];
  rules: Pair[];
  links: Pair[];
  linkThresholds?: { columns: Pair; greenMin: number }[];
  matchOverrides?: { sourceColumnId: string; targetColumnId: string; mode: MatchMode }[];
}

export const MAX_COLUMNS = 6;
export const MIN_COLUMN_WIDTH = 240;
export const MAX_COLUMN_WIDTH = 640;
export const DEFAULT_GREEN_MINIMUM = 1;

export function isGroupingEnabled(column: Column, items: Item[]): boolean {
  // Projects saved before the grouping option existed keep their existing groups.
  return column.groupingEnabled ?? items.some(item => item.columnId === column.id && !!item.group?.trim());
}

export function secondaryTextSettings(column: Column): NonNullable<Column["secondaryText"]> {
  return column.secondaryText ?? {
    fieldIds: column.secondaryFieldId ? [column.secondaryFieldId] : [],
    separator: " - "
  };
}

export function formatSecondaryText(column: Column, item: Item): string {
  const { fieldIds, separator } = secondaryTextSettings(column);
  return fieldIds.flatMap(id => {
    const field = column.fields.find(field => field.id === id);
    const value = item.values?.[id];
    if (!field || value == null || value === "") return [];
    const text = String(value);
    return [field.type === "datetime-local" ? text.replace("T", " ") : text];
  }).join(separator);
}

export const classicDirectory: Record<string, string> = {
  requirements: "Requirements", taxonomy: "Taxonomy", papers: "Papers", methods: "Methods"
};

export const samePair = ([left, right]: Pair, a: string, b: string) =>
  (left === a && right === b) || (left === b && right === a);

export const containsPair = (pairs: Pair[], a: string, b: string) =>
  pairs.some(pair => samePair(pair, a, b));

export function externalUrl(value: string | number | undefined): string | undefined {
  if (typeof value !== "string") return;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {
    // Imported records can contain plain text or incomplete addresses.
  }
}

export function newId(): string {
  return crypto.randomUUID();
}

export const emptyProject = (): Project => ({
  id: newId(), name: "Untitled project", columns: [], items: [], rules: [], links: []
});
