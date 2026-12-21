<script setup lang="ts">
import { computed, ref } from "vue";
import {
  containsPair, DEFAULT_GREEN_MINIMUM, isGroupingEnabled, MAX_COLUMNS, newId, samePair, secondaryTextSettings,
  type Column, type MatchMode, type Pair, type Project
} from "./project";

const props = defineProps<{ project: Project; saving: boolean }>();
const emit = defineEmits<{ close: []; save: [project: Project] }>();
type EditableColumn = Column & { secondaryText: NonNullable<Column["secondaryText"]> };
const initialProject: Project = JSON.parse(JSON.stringify(props.project));
const draft = ref({
  ...initialProject,
  columns: initialProject.columns.map(column => ({ ...column, secondaryText: secondaryTextSettings(column) }))
});
const pairs = computed(() => draft.value.columns.flatMap((column, i) =>
  draft.value.columns.slice(i + 1).map(target => ({ column, target }))));
const thresholdKey = (ids: Pair) => JSON.stringify([...ids].sort());
const directionKey = (source: string, target: string) => JSON.stringify([source, target]);
const greenMinimums = ref<Record<string, number | string>>(Object.fromEntries(
  (initialProject.linkThresholds ?? []).map(({ columns, greenMin }) => [thresholdKey(columns), greenMin])
));
const matchModes = ref<Record<string, MatchMode | undefined>>(Object.fromEntries(
  (initialProject.matchOverrides ?? []).map(({ sourceColumnId, targetColumnId, mode }) =>
    [directionKey(sourceColumnId, targetColumnId), mode])
));
const chosenSource = ref("");
const matchSource = computed({
  get: () => draft.value.columns.some(column => column.id === chosenSource.value)
    ? chosenSource.value : draft.value.columns[0]?.id ?? "",
  set: (id: string) => { chosenSource.value = id; }
});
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
  if (draft.value.columns.length >= MAX_COLUMNS) return;
  const column = { id: newId(), label: "", fields: [] };
  draft.value.columns.push({ ...column, secondaryText: secondaryTextSettings(column) });
}

function changePosition(index: number, offset: number) {
  const columns = draft.value.columns;
  const [column] = columns.splice(index, 1);
  columns.splice(index + offset, 0, column);
}

function removeField(column: EditableColumn, index: number) {
  const [field] = column.fields.splice(index, 1);
  column.secondaryText.fieldIds = column.secondaryText.fieldIds.filter(id => id !== field.id);
}

function addSecondaryField(column: EditableColumn) {
  const available = column.fields.find(field => !column.secondaryText.fieldIds.includes(field.id));
  if (available) column.secondaryText.fieldIds.push(available.id);
}

function setRule(column: Column, target: Column, event: Event) {
  const active = (event.target as HTMLInputElement).checked;
  const rules = draft.value.rules.filter(pair => !samePair(pair, column.id, target.id));
  if (active) rules.push([column.id, target.id]);
  draft.value.rules = rules;
}

function save() {
  if (props.saving || draft.value.columns.length > MAX_COLUMNS || !draft.value.name.trim() || draft.value.columns.some(column =>
    !column.label.trim() || column.fields.some(field => !field.label.trim()))) return;

  const columns: Column[] = draft.value.columns.map(column => ({
    ...column,
    label: column.label.trim(),
    fields: column.fields.map(field => ({ ...field, label: field.label.trim() })),
    secondaryFieldId: undefined,
    secondaryText: column.secondaryText.fieldIds.length ? column.secondaryText : undefined
  }));
  const byColumn = new Map(columns.map(column => [column.id, column]));
  const rules: Pair[] = draft.value.rules.filter(pair => pair.every(id => byColumn.has(id)));
  const thresholds = rules.map(columns => {
    const entered = greenMinimums.value[thresholdKey(columns)];
    return { columns, greenMin: entered === "" || entered === undefined ? DEFAULT_GREEN_MINIMUM : Number(entered) };
  });
  if (thresholds.some(({ greenMin }) => !Number.isSafeInteger(greenMin) || greenMin < DEFAULT_GREEN_MINIMUM)) return;
  const linkThresholds = thresholds.filter(({ greenMin }) => greenMin !== DEFAULT_GREEN_MINIMUM);
  const matchOverrides = columns.flatMap(source => columns.flatMap(target => {
    const mode = matchModes.value[directionKey(source.id, target.id)];
    return mode && source.id !== target.id ? [{ sourceColumnId: source.id, targetColumnId: target.id, mode }] : [];
  }));
  // A settings change is applied as one snapshot so no relationship points at a removed column.
  const items = retainedItems.value.map(item => {
    const column = byColumn.get(item.columnId)!;
    const values = Object.fromEntries(Object.entries(item.values ?? {}).filter(([id]) =>
      column.fields.some(field => field.id === id)));
    return { ...item, values, parentId: column.hierarchical ? item.parentId : undefined };
  });
  emit("save", {
    ...draft.value, name: draft.value.name.trim(), columns, items, rules, links: retainedLinks.value,
    linkThresholds: linkThresholds.length ? linkThresholds : undefined,
    matchOverrides: matchOverrides.length ? matchOverrides : undefined
  });
}
</script>

<template>
  <form @submit.prevent="save">
    <h2 class="h5 mb-3" id="settings-dialog-title">Project settings</h2>
    <fieldset :disabled="saving">
      <label class="form-label d-block mb-4">
        Project name <input v-model="draft.name" class="form-control" required autofocus>
      </label>
      <div class="d-flex align-items-center justify-content-between gap-2 mb-3">
        <h3 class="h6 mb-0">Columns <span class="text-body-secondary fw-normal">({{ draft.columns.length }}/{{ MAX_COLUMNS }})</span></h3>
        <button type="button" class="btn btn-sm btn-outline-primary" :disabled="draft.columns.length >= MAX_COLUMNS"
                @click="addColumn">Add column</button>
      </div>
      <p v-if="draft.columns.length > MAX_COLUMNS" class="small text-danger" role="alert">
        Remove columns until the project has at most {{ MAX_COLUMNS }} to save these settings.
      </p>
      <section v-for="(column, index) in draft.columns" :key="column.id" class="border rounded p-3 mb-3">
        <div class="d-flex flex-wrap gap-2 align-items-end">
          <label class="form-label flex-grow-1 mb-0">Column {{ index + 1 }} name
            <input v-model="column.label" class="form-control form-control-sm" required>
          </label>
          <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="index === 0"
                  :aria-label="'Move ' + column.label + ' left'" @click="changePosition(index, -1)">←</button>
          <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="index === draft.columns.length - 1"
                  :aria-label="'Move ' + column.label + ' right'" @click="changePosition(index, 1)">→</button>
          <button type="button" class="btn btn-sm btn-outline-danger" @click="draft.columns.splice(index, 1)">Remove column</button>
        </div>
        <div class="d-flex flex-wrap gap-3 mt-3">
          <label class="form-check mb-0">
            <input v-model="column.hierarchical" class="form-check-input" type="checkbox"> Allow nested items
          </label>
          <label class="form-check mb-0">
            <input type="checkbox" class="form-check-input" :checked="column.sortable !== false"
                   @change="column.sortable = ($event.target as HTMLInputElement).checked"> Allow sorting
          </label>
          <label class="form-check mb-0">
            <input type="checkbox" class="form-check-input" :checked="isGroupingEnabled(column, draft.items)"
                   @change="column.groupingEnabled = ($event.target as HTMLInputElement).checked"> Allow grouping
          </label>
        </div>
        <p v-if="column.hierarchical" class="form-text mb-0">In Edit mode, use Add child beside an item to nest beneath it.</p>
        <div class="mt-3">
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
            <button type="button" class="btn btn-sm btn-outline-danger" @click="removeField(column, fieldIndex)">Remove field</button>
          </div>
          <button type="button" class="btn btn-sm btn-outline-secondary"
                  @click="column.fields.push({ id: newId(), label: '', type: 'text' })">Add field</button>
        </div>
        <fieldset v-if="column.fields.length" class="border-top mt-3 pt-3">
          <legend class="float-none h6 mb-1">Secondary text</legend>
          <p class="form-text mt-0">Add fields in display order. For example, join start and end times with “ - ”.</p>
          <div v-for="(fieldId, secondaryIndex) in column.secondaryText.fieldIds" :key="secondaryIndex"
               class="d-flex flex-wrap align-items-end gap-2 mb-2">
            <label class="form-label flex-grow-1 mb-0">Display field {{ secondaryIndex + 1 }}
              <select v-model="column.secondaryText.fieldIds[secondaryIndex]" class="form-select form-select-sm">
                <option v-for="field in column.fields" :key="field.id" :value="field.id"
                        :disabled="field.id !== fieldId && column.secondaryText.fieldIds.includes(field.id)">
                  {{ field.label.trim() || "Unnamed field" }}
                </option>
              </select>
            </label>
            <button type="button" class="btn btn-sm btn-outline-secondary"
                    :aria-label="'Remove display field ' + (secondaryIndex + 1)"
                    @click="column.secondaryText.fieldIds.splice(secondaryIndex, 1)">Remove</button>
          </div>
          <label v-if="column.secondaryText.fieldIds.length > 1" class="form-label d-block">
            Separator <input v-model="column.secondaryText.separator" class="form-control form-control-sm">
          </label>
          <button type="button" class="btn btn-sm btn-outline-secondary"
                  :disabled="column.secondaryText.fieldIds.length >= column.fields.length"
                  @click="addSecondaryField(column)">Add display field</button>
        </fieldset>
      </section>
      <fieldset v-if="pairs.length" class="mt-3">
        <legend class="h6">Allowed links</legend>
        <p class="form-text mt-0">Choose which columns can be linked. Select the linked items when editing an item.</p>
        <p v-if="draft.rules.length" class="form-text">An edge turns green at the specified number of direct links. With fewer links it is orange. With no links it is red.</p>
        <div v-for="{ column, target } in pairs" :key="thresholdKey([column.id, target.id])" class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
          <label class="form-check mb-0 text-break">
            <input type="checkbox" class="form-check-input" :checked="containsPair(draft.rules, column.id, target.id)"
                   @change="setRule(column, target, $event)">
            {{ column.label || "Unnamed column" }} ↔ {{ target.label || "Unnamed column" }}
          </label>
          <label v-if="containsPair(draft.rules, column.id, target.id)" class="d-flex align-items-center gap-2 small">
            Direct links for green
            <input v-model.number="greenMinimums[thresholdKey([column.id, target.id])]" type="number"
                   :min="DEFAULT_GREEN_MINIMUM" :max="Number.MAX_SAFE_INTEGER" step="1" :placeholder="String(DEFAULT_GREEN_MINIMUM)"
                   class="form-control form-control-sm coverage-minimum" :aria-label="'Direct links for green between ' + column.label + ' and ' + target.label">
          </label>
        </div>
      </fieldset>
      <fieldset v-if="pairs.length" class="border-top mt-3 pt-3">
        <legend class="float-none h6 mb-1">Matching between columns</legend>
        <p class="form-text mt-0">Set how each result column matches a selection, including results reached through other columns.</p>
        <div class="mb-2">
          <label for="match-source-column" class="form-label">Selection column</label>
          <select id="match-source-column" v-model="matchSource" class="form-select form-select-sm">
            <option v-for="column in draft.columns" :key="column.id" :value="column.id">{{ column.label || "Unnamed column" }}</option>
          </select>
        </div>
        <div class="row g-2">
          <div v-for="(target, index) in draft.columns.filter(column => column.id !== matchSource)" :key="target.id" class="col-12 col-sm-6">
            <label :for="'match-target-' + index" class="form-label">{{ target.label || "Unnamed column" }} results</label>
            <select :id="'match-target-' + index" v-model="matchModes[directionKey(matchSource, target.id)]" class="form-select form-select-sm">
              <option :value="undefined">Use view mode</option>
              <option value="OR">OR · Any selected item</option>
              <option value="AND">AND · All selected items</option>
            </select>
          </div>
        </div>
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
        <button type="submit" class="btn btn-primary" :disabled="draft.columns.length > MAX_COLUMNS">
          {{ saving ? "Saving…" : "Save project" }}
        </button>
      </div>
    </fieldset>
  </form>
</template>
