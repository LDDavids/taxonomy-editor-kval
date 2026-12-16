export type Pair = [string, string];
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
  hierarchical?: boolean;
  width?: number;
}

export interface Item {
  id: string;
  columnId: string;
  label: string;
  code?: string;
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
}

export const classicDirectory: Record<string, string> = {
  requirements: "Requirements", taxonomy: "Taxonomy", papers: "Papers", methods: "Methods"
};

export const containsPair = (pairs: Pair[], a: string, b: string) =>
  pairs.some(([left, right]) => (left === a && right === b) || (left === b && right === a));

export function newId(): string {
  return crypto.randomUUID();
}

export const emptyProject = (): Project => ({
  id: newId(), name: "Untitled project", columns: [], items: [], rules: [], links: []
});
