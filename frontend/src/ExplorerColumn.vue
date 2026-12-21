<script setup lang="ts">
import { computed } from "vue";
import addIcon from "../../icons/plus.svg";
import editIcon from "../../icons/edit.svg";
import viewIcon from "../../icons/view.svg";
import { compareColumnItems, type ColumnSort } from "./columnSort";
import { containsPair, formatSecondaryText, isGroupingEnabled, type Column, type Item, type Project } from "./project";
import { recordUrl, type ShareAccess } from "./projectNavigation";
import type { createExplorer } from "./trace";

const props = defineProps<{
  project: Project;
  column: Column;
  position: number;
  explorer: ReturnType<typeof createExplorer>;
  result: ReturnType<ReturnType<typeof createExplorer>["trace"]>;
  source: string;
  filter: boolean;
  editing: boolean;
  share?: ShareAccess | null;
}>();
const emit = defineEmits<{
  select: [item: Item];
  view: [event: MouseEvent];
  edit: [item: Item];
  add: [];
  addChild: [parent: Item];
}>();
const sort = defineModel<ColumnSort>("sort", { default: () => ({ criterion: "default", direction: "asc" }) });
const sortingEnabled = computed(() => props.column.sortable !== false);
const matchOverride = computed(() => props.result.matchModes.get(props.column.id));
const hasPublicationYear = computed(() => props.column.id === "papers" &&
  props.column.fields.some(field => field.id === "year" && field.type === "number"));
const criterion = computed({
  get: () => !sortingEnabled.value || (sort.value.criterion === "year" && !hasPublicationYear.value)
    ? "default"
    : sort.value.criterion,
  set: (value: ColumnSort["criterion"]) => {
    sort.value = { ...sort.value, criterion: value };
  }
});
const nextDirection = computed(() => sort.value.direction === "asc" ? "desc" : "asc");
const directionAction = computed(() =>
  `Sort ${props.column.label} in ${nextDirection.value === "desc" ? "descending" : "ascending"} order`);

function toggleDirection() {
  sort.value = { ...sort.value, direction: nextDirection.value };
}
const classicRowClasses: Record<string, string> = {
  requirements: "requirement-item", taxonomy: "taxonomy-item", papers: "paper-item", methods: "method-item"
};
const isPublicationExample = computed(() => props.project.id === "publications");
const rowStyle = computed(() => isPublicationExample.value ? classicRowClasses[props.column.id] : "taxonomy-item");
const rows = computed(() => {
  const items = props.project.items.filter(item => item.columnId === props.column.id);
  const grouped = isGroupingEnabled(props.column, items);
  const byId = new Map(items.map(item => [item.id, item]));
  const groups = new Map<string, { item: Item; level: number; secondary: string }[]>();
  const seen = new Set<string>();
  const ordering = { criterion: criterion.value, direction: sort.value.direction };
  // Sort siblings together so each child stays under its parent in the explorer.
  const compare = (a: Item, b: Item) => compareColumnItems(a, b, ordering);

  function add(item: Item, level: number, group = grouped ? item.group ?? "" : "") {
    if (seen.has(item.id)) return;
    seen.add(item.id);
    if (!props.filter || props.source === props.column.id ||
        props.result.related.has(item.id) || props.result.context.has(item.id)) {
      const entries = groups.get(group) ?? [];
      entries.push({ item, level, secondary: formatSecondaryText(props.column, item) });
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
  const highlight = {
    active, "context-link": context, "hierarchy-weak-link": weak,
    dimmed: !!props.source && props.source !== item.columnId && !active && !context && !weak
  };

  // Keep the classic black parent border while still highlighting selection and weak matches.
  if (props.explorer.children.has(item.id)) return { ...highlight, "parent-node": true };

  const index = props.project.columns.findIndex(column => column.id === item.columnId);
  const sides = props.project.columns.reduce((coverage, column, otherIndex) => {
    if (!containsPair(props.project.rules, item.columnId, column.id)) return coverage;
    const side = otherIndex < index ? "left" : "right";
    coverage[side].push(props.explorer.coverageColor(item.id, column.id));
    return coverage;
  }, { left: [] as string[], right: [] as string[] });
  const color = (side: string[]) => side.includes("green") ? "green" : side.includes("orange") ? "orange" : "red";
  return {
    ...highlight,
    [`conn-side-left-${color(sides.left)}`]: sides.left.length > 0,
    [`conn-side-right-${color(sides.right)}`]: sides.right.length > 0
  };
}
</script>

<template>
  <div class="card">
    <div class="card-header d-flex align-items-center justify-content-between">
      <div>
        <h2 class="card-title h6 m-0">{{ position }}. {{ column.label }}</h2>
        <small v-if="matchOverride" class="text-body-secondary">{{ matchOverride }} matching</small>
      </div>
      <div v-if="sortingEnabled || editing" class="d-flex gap-1 align-items-center column-sort-controls">
        <template v-if="sortingEnabled">
          <select v-model="criterion" class="form-select form-select-sm column-sort-select" :aria-label="'Sort ' + column.label + ' by'">
            <option value="default">Default order</option>
            <option value="name">Name</option>
            <option v-if="hasPublicationYear" value="year">Year</option>
          </select>
          <button type="button" class="btn btn-sm btn-outline-secondary column-sort-direction"
                  :aria-label="directionAction" :title="directionAction" :disabled="criterion === 'default'" @click="toggleDirection">
            <span aria-hidden="true">{{ sort.direction === "asc" ? "↑" : "↓" }}</span>
          </button>
        </template>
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
          <div v-for="{ item, level, secondary } in items" :key="item.id" class="project-row"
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
                <template v-else-if="isPublicationExample">{{ item.label }}</template>
                <strong v-else>{{ item.label }}</strong>
              </template>
              <template v-if="secondary">{{ " " }}<span class="project-secondary-text">{{ secondary }}</span></template>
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
              <a class="item-action" :href="recordUrl(project.id, column.id, item.id, share)"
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
