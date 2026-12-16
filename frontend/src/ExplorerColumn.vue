<script setup lang="ts">
import { computed } from "vue";
import addIcon from "../../icons/plus.svg";
import editIcon from "../../icons/edit.svg";
import viewIcon from "../../icons/view.svg";
import { containsPair, type Column, type Item, type Project } from "./project";
import { recordUrl } from "./projectNavigation";
import type { createExplorer } from "./trace";

const props = defineProps<{
  project: Project;
  column: Column;
  explorer: ReturnType<typeof createExplorer>;
  result: ReturnType<ReturnType<typeof createExplorer>["trace"]>;
  source: string;
  filter: boolean;
  editing: boolean;
}>();
const emit = defineEmits<{
  select: [item: Item];
  view: [event: MouseEvent];
  edit: [item: Item];
  add: [];
  addChild: [parent: Item];
}>();
const sort = defineModel<string>("sort", { default: "" });
const sortableFields = computed(() => props.column.fields.filter(field => field.type !== "text" && field.type !== "url"));
const classicRowClasses: Record<string, string> = {
  requirements: "requirement-item", taxonomy: "taxonomy-item", papers: "paper-item", methods: "method-item"
};
const rowStyle = computed(() => props.project.id === "publications" ? classicRowClasses[props.column.id] : "taxonomy-item");
const rows = computed(() => {
  const items = props.project.items.filter(item => item.columnId === props.column.id);
  const byId = new Map(items.map(item => [item.id, item]));
  const groups = new Map<string, { item: Item; level: number }[]>();
  const seen = new Set<string>();
  const [sortField, direction] = sort.value.split("|");

  function compare(a: Item, b: Item) {
    if (!sortField) return 0;
    const left = sortField === "label" ? a.label : a.values?.[sortField];
    const right = sortField === "label" ? b.label : b.values?.[sortField];
    if (left === undefined) return right === undefined ? 0 : 1;
    if (right === undefined) return -1;
    const order = typeof left === "number" && typeof right === "number"
      ? left - right
      : String(left).localeCompare(String(right), undefined, { numeric: true });
    return direction === "desc" ? -order : order;
  }

  function add(item: Item, level: number, group = item.group ?? "") {
    if (seen.has(item.id)) return;
    seen.add(item.id);
    if (!props.filter || props.source === props.column.id ||
        props.result.related.has(item.id) || props.result.context.has(item.id)) {
      const entries = groups.get(group) ?? [];
      entries.push({ item, level });
      groups.set(group, entries);
    }
    const children = (props.explorer.children.get(item.id) ?? [])
      .map(id => byId.get(id)).filter((child): child is Item => !!child).sort(compare);
    for (const child of children) add(child, level + 1, group);
  }

  for (const item of items.filter(item => !item.parentId || !byId.has(item.parentId)).sort(compare)) add(item, 0);
  for (const item of items) add(item, 0);
  return groups;
});

function rowClasses(item: Item) {
  const active = props.result.related.has(item.id) || props.result.selected.has(item.id);
  const weak = props.result.weak.has(item.id) && !active;
  const context = props.result.context.has(item.id) && !active && !weak;
  const index = props.project.columns.findIndex(column => column.id === item.columnId);
  // Show yellow only when a configured side is covered through hierarchy alone.
  const sides = props.project.columns.reduce((coverage, column, otherIndex) => {
    if (!containsPair(props.project.rules, item.columnId, column.id)) return coverage;
    const side = otherIndex < index ? "left" : "right";
    coverage[side].push(props.explorer.connectionTo(item.id, column.id));
    return coverage;
  }, { left: [] as string[], right: [] as string[] });
  const color = (side: string[]) => side.includes("direct") ? "green" : side.includes("weak") ? "orange" : "red";
  return {
    active, "context-link": context, "hierarchy-weak-link": weak,
    dimmed: !!props.source && props.source !== item.columnId && !active && !context && !weak,
    "parent-node": props.explorer.children.has(item.id),
    [`conn-side-left-${color(sides.left)}`]: sides.left.length > 0,
    [`conn-side-right-${color(sides.right)}`]: sides.right.length > 0
  };
}
</script>

<template>
  <div class="card">
    <div class="card-header d-flex align-items-center justify-content-between">
      <slot name="heading">
        <h2 class="card-title h6 m-0">{{ column.label }}</h2>
      </slot>
      <div class="d-flex gap-1 align-items-center" :class="{ 'paper-sort-controls': rowStyle === 'paper-item' }">
        <select v-if="sortableFields.length"
                v-model="sort" class="form-select form-select-sm"
                :class="rowStyle === 'paper-item' ? 'paper-sort-select' : 'w-auto'" :aria-label="'Sort ' + column.label">
          <option value="">Default order</option>
          <option value="label|asc">A → Z</option>
          <option value="label|desc">Z → A</option>
          <template v-for="field in sortableFields" :key="field.id">
            <option :value="field.id + '|desc'">{{ field.label }} ↓</option>
            <option :value="field.id + '|asc'">{{ field.label }} ↑</option>
          </template>
        </select>
        <button v-if="editing" type="button" class="btn btn-sm btn-outline-secondary header-add-button header-icon-button"
                :aria-label="'Add item to ' + column.label" :title="'Add item to ' + column.label" @click="emit('add')">
          <img :src="addIcon" alt="" class="header-add-icon">
        </button>
      </div>
    </div>
    <div class="card-body p-1">
      <div class="project-items" :class="{ 'project-requirements': rowStyle === 'requirement-item' }">
        <p v-if="rows.size === 0" class="text-body-secondary small p-2 mb-0">
          {{ filter ? "No matching items in this column." :
             editing && column.hierarchical ? "Add a parent item first. Then choose Add child on its row." : "No items yet." }}
        </p>
        <template v-for="[group, items] of rows" :key="group">
          <div v-if="group" class="req-group-header">{{ group }}</div>
          <div v-for="{ item, level } in items" :key="item.id" class="project-row"
               :class="[rowStyle, rowClasses(item)]" :data-item-id="item.id" :style="{ marginInlineStart: Math.min(level, 8) * 12 + 'px' }">
            <button type="button" class="item-label project-label" :aria-pressed="result.selected.has(item.id)" @click="emit('select', item)">
              <template v-if="rowStyle === 'paper-item'">
                <small v-if="item.values?.authors">{{ item.values.authors + ' ' }}</small>
                <strong>{{ item.label }}</strong>
                <small v-if="item.values?.year">{{ ' (' + item.values.year + ')' }}</small>
              </template>
              <template v-else>
                <strong v-if="item.code">{{ item.code }} </strong>
                <small v-if="rowStyle === 'requirement-item'">{{ item.label }}</small>
                <template v-else>{{ item.label }}</template>
              </template>
            </button>
            <span class="item-actions" :class="{ 'view-only-actions': !editing }">
              <button v-if="editing && column.hierarchical" type="button" class="item-action"
                      :aria-label="'Add child to ' + item.label" :title="'Add child to ' + item.label"
                      @click="emit('addChild', item)">
                <img :src="addIcon" alt="" class="add-icon">
              </button>
              <button v-if="editing" type="button" class="item-action"
                      :aria-label="'Edit ' + item.label" :title="'Edit ' + item.label" @click="emit('edit', item)">
                <img :src="editIcon" alt="" class="edit-icon">
              </button>
              <a class="item-action" :href="recordUrl(project.id, column.id, item.id)"
                 :aria-label="'View ' + item.label" :title="'View ' + item.label" @click="emit('view', $event)">
                <img :src="viewIcon" alt="" class="view-icon">
              </a>
            </span>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
