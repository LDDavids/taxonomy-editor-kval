<script setup lang="ts">
import { computed, ref } from "vue";
import { containsPair, newId, type Column, type Pair, type Project } from "./project";

const props = defineProps<{ project: Project; saving: boolean }>();
const emit = defineEmits<{ close: []; save: [project: Project] }>();
const draft = ref<Project>(JSON.parse(JSON.stringify(props.project)));
const pairs = computed(() => draft.value.columns.flatMap((column, i) =>
  draft.value.columns.slice(i + 1).map(target => ({ column, target }))));
const retainedItems = computed(() => draft.value.items.filter(item =>
  draft.value.columns.some(column => column.id === item.columnId)));
const retainedLinks = computed(() => {
  const byId = new Map(retainedItems.value.map(item => [item.id, item]));
  return draft.value.links.filter(([left, right]) => {
    const a = byId.get(left), b = byId.get(right);
    return a && b && containsPair(draft.value.rules, a.columnId, b.columnId);
  });
});
const removedFields = computed(() => retainedItems.value.reduce((count, item) => {
  const column = draft.value.columns.find(column => column.id === item.columnId)!;
  return count + Object.keys(item.values ?? {}).filter(id => !column.fields.some(field => field.id === id)).length;
}, 0));
const removedParents = computed(() => retainedItems.value.filter(item => item.parentId &&
  !draft.value.columns.some(column => column.id === item.columnId && column.hierarchical)).length);

function addColumn() {
  draft.value.columns.push({ id: newId(), label: "", fields: [] });
}

function changePosition(index: number, offset: number) {
  const columns = draft.value.columns;
  const [column] = columns.splice(index, 1);
  columns.splice(index + offset, 0, column);
}

function setRule(column: Column, target: Column, event: Event) {
  const active = (event.target as HTMLInputElement).checked;
  const rules = draft.value.rules.filter(pair => !containsPair([pair], column.id, target.id));
  if (active) rules.push([column.id, target.id]);
  draft.value.rules = rules;
}

function save() {
  if (props.saving || !draft.value.name.trim() || draft.value.columns.some(column =>
    !column.label.trim() || column.fields.some(field => !field.label.trim()))) return;

  const columns = draft.value.columns.map(column => ({
    ...column, label: column.label.trim(), fields: column.fields.map(field => ({ ...field, label: field.label.trim() }))
  }));
  const byColumn = new Map(columns.map(column => [column.id, column]));
  const rules: Pair[] = draft.value.rules.filter(pair => pair.every(id => byColumn.has(id)));
  // A settings change is applied as one snapshot so no relationship points at a removed column.
  const items = retainedItems.value.map(item => {
    const column = byColumn.get(item.columnId)!;
    const values = Object.fromEntries(Object.entries(item.values ?? {}).filter(([id]) =>
      column.fields.some(field => field.id === id)));
    return { ...item, values, parentId: column.hierarchical ? item.parentId : undefined };
  });
  emit("save", { ...draft.value, name: draft.value.name.trim(), columns, items, rules, links: retainedLinks.value });
}
</script>

<template>
  <form @submit.prevent="save">
    <h2 class="h5" id="settings-dialog-title">Project settings</h2>
    <fieldset :disabled="saving">
    <label class="form-label d-block">Project name <input v-model="draft.name" class="form-control" required autofocus></label>
    <section v-for="(column, index) in draft.columns" :key="column.id" class="border rounded p-2 mb-2">
      <div class="d-flex flex-wrap gap-2 align-items-end">
        <label class="form-label flex-grow-1 mb-0">Column name
          <input v-model="column.label" class="form-control form-control-sm" required>
        </label>
        <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="index === 0"
                :aria-label="'Move ' + column.label + ' left'" @click="changePosition(index, -1)">←</button>
        <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="index === draft.columns.length - 1"
                :aria-label="'Move ' + column.label + ' right'" @click="changePosition(index, 1)">→</button>
        <button type="button" class="btn btn-sm btn-outline-danger" @click="draft.columns.splice(index, 1)">Remove column</button>
      </div>
      <label class="form-check mt-2">
        <input v-model="column.hierarchical" class="form-check-input" type="checkbox"> Allow nested items
      </label>
      <p v-if="column.hierarchical" class="form-text mt-0">In Edit mode, use Add child beside an item to nest beneath it.</p>
      <div v-for="(field, fieldIndex) in column.fields" :key="field.id" class="d-flex flex-wrap gap-2 align-items-end mb-2">
        <label class="form-label flex-grow-1 mb-0">Field name
          <input v-model="field.label" class="form-control form-control-sm" required>
        </label>
        <label class="form-label mb-0">Type
          <select v-model="field.type" class="form-select form-select-sm" :disabled="draft.items.some(item => item.values?.[field.id] !== undefined)">
            <option value="text">Text</option><option value="number">Number</option>
            <option value="date">Date</option><option value="time">Time</option>
            <option value="datetime-local">Date and time</option><option value="url">URL</option>
          </select>
        </label>
        <button type="button" class="btn btn-sm btn-outline-danger" @click="column.fields.splice(fieldIndex, 1)">Remove field</button>
      </div>
      <button type="button" class="btn btn-sm btn-outline-secondary mt-2"
              @click="column.fields.push({ id: newId(), label: '', type: 'text' })">Add field</button>
    </section>
    <button type="button" class="btn btn-sm btn-outline-primary" @click="addColumn">Add column</button>
    <fieldset v-if="pairs.length" class="mt-3">
      <legend class="h6">Allowed links</legend>
      <label v-for="{ column, target } in pairs" :key="column.id + ':' + target.id" class="form-check">
        <input type="checkbox" class="form-check-input" :checked="containsPair(draft.rules, column.id, target.id)"
               @change="setRule(column, target, $event)">
        {{ column.label || "Unnamed column" }} ↔ {{ target.label || "Unnamed column" }}
      </label>
    </fieldset>
    <p v-if="retainedItems.length !== draft.items.length || retainedLinks.length !== draft.links.length"
       class="small text-danger mt-3 mb-0">
      Saving removes {{ draft.items.length - retainedItems.length }} items and {{ draft.links.length - retainedLinks.length }} links.
    </p>
    <p v-if="removedFields || removedParents" class="small text-danger mt-2 mb-0">
      Saving clears {{ removedFields }} field values and {{ removedParents }} parent relationships.
    </p>
    <div class="d-flex justify-content-end gap-2 mt-3">
      <button type="button" class="btn btn-outline-secondary" @click="emit('close')">Cancel</button>
      <button type="submit" class="btn btn-primary">{{ saving ? "Saving…" : "Save project" }}</button>
    </div>
    </fieldset>
  </form>
</template>
