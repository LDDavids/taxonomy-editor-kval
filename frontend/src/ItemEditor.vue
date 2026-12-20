<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { containsPair, externalUrl, isGroupingEnabled, newId, type Column, type Item, type Project } from "./project";

const props = defineProps<{ project: Project; column: Column; item?: Item; initialParentId?: string; saving: boolean }>();
const emit = defineEmits<{ close: []; save: [item: Item, targets: string[]]; remove: [id: string] }>();
const draft = reactive({
  label: props.item?.label ?? "",
  group: props.item?.group ?? "",
  url: props.item?.url ?? "",
  parentId: props.item?.parentId ?? props.initialParentId ?? "",
  values: Object.fromEntries(props.column.fields.map(field => [field.id, String(props.item?.values?.[field.id] ?? "")]))
});
const urlError = ref("");
const targets = ref(props.project.links.flatMap(([left, right]) =>
  left === props.item?.id ? [right] : right === props.item?.id ? [left] : []));
const showLinks = ref(targets.value.length > 0);
const groupingEnabled = computed(() => isGroupingEnabled(props.column, props.project.items));
const targetGroups = computed(() => props.project.columns
  .filter(column => containsPair(props.project.rules, props.column.id, column.id))
  .map(column => ({ column, items: props.project.items.filter(item => item.columnId === column.id) }))
  .filter(group => group.items.length > 0));
const parents = computed(() => {
  const excluded = new Set(props.item ? [props.item.id] : []);
  // Exclude the item and all its descendants so reparenting cannot create a cycle.
  for (const id of excluded) {
    for (const item of props.project.items) if (item.parentId === id) excluded.add(item.id);
  }
  return props.project.items.filter(item => item.columnId === props.column.id && !excluded.has(item.id));
});
function save() {
  if (props.saving || !draft.label.trim()) return;
  const url = externalUrl(draft.url.trim());
  if (draft.url.trim() && !url) {
    urlError.value = "Enter a link that starts with http:// or https://.";
    return;
  }
  const values: NonNullable<Item["values"]> = {};
  for (const field of props.column.fields) {
    // Vue casts number inputs before the form is submitted. Keep zero as a valid value.
    const value = String(draft.values[field.id] ?? "").trim();
    if (value) values[field.id] = field.type === "number" ? Number(value) : value;
  }
  emit("save", {
    id: props.item?.id ?? newId(), columnId: props.column.id, code: props.item?.code,
    label: draft.label.trim(), group: draft.group.trim() || undefined, url,
    parentId: draft.parentId || undefined, values
  }, targets.value);
}

function remove() {
  if (props.item && window.confirm("Delete this item and remove its links? Child items will remain in the column.")) {
    emit("remove", props.item.id);
  }
}
</script>

<template>
  <form @submit.prevent="save">
    <h2 class="h5" id="item-dialog-title">{{ item ? "Edit item" : draft.parentId ? "Add child item" : "Add item" }}</h2>
    <fieldset :disabled="saving">
    <p class="small text-body-secondary">{{ column.label }}</p>
    <label class="form-label d-block">Name <input v-model="draft.label" class="form-control" required autofocus></label>
    <label v-if="groupingEnabled && !draft.parentId" class="form-label d-block">
      Group <input v-model="draft.group" class="form-control">
    </label>
    <!-- A previously saved standalone URL remains editable. New URLs use the column's URL fields. -->
    <label v-if="item?.url" class="form-label d-block">External link
      <input v-model="draft.url" type="url" class="form-control" placeholder="https://example.com"
             :aria-invalid="urlError ? 'true' : undefined" :aria-describedby="urlError ? 'item-url-error' : undefined"
             @input="urlError = ''">
    </label>
    <p v-if="urlError" id="item-url-error" class="small text-danger" role="alert">{{ urlError }}</p>
    <label v-if="column.hierarchical" class="form-label d-block">Parent item
      <select v-model="draft.parentId" class="form-select">
        <option value="">None</option>
        <option v-for="parent in parents" :key="parent.id" :value="parent.id">{{ parent.label }}</option>
      </select>
    </label>
    <label v-for="field in column.fields" :key="field.id" class="form-label d-block">{{ field.label }}
      <input v-model="draft.values[field.id]" class="form-control" :type="field.type"
             :step="field.type === 'number' ? 'any' : undefined">
    </label>
    <template v-if="targetGroups.length">
      <button type="button" class="btn btn-sm btn-outline-secondary mb-2"
              :aria-expanded="showLinks" aria-controls="item-link-options" @click="showLinks = !showLinks">
        {{ showLinks ? "Hide link options" : "Link to other items" }}
      </button>
      <div id="item-link-options" v-show="showLinks">
        <fieldset v-for="group in targetGroups" :key="group.column.id" class="mb-2">
          <legend class="fs-6 mb-1">Links to {{ group.column.label }}</legend>
          <label v-for="target in group.items" :key="target.id" class="form-check">
            <input v-model="targets" class="form-check-input" type="checkbox" :value="target.id">
            <span class="form-check-label">{{ target.label }}</span>
          </label>
        </fieldset>
      </div>
    </template>
    <div class="d-flex justify-content-end gap-2 mt-3">
      <button v-if="item" type="button" class="btn btn-outline-danger me-auto" @click="remove">Delete</button>
      <button type="button" class="btn btn-outline-secondary" @click="emit('close')">Cancel</button>
      <button type="submit" class="btn btn-primary">{{ saving ? "Saving…" : "Save item" }}</button>
    </div>
    </fieldset>
  </form>
</template>
