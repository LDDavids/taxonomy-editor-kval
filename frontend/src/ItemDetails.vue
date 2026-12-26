<script setup lang="ts">
import { computed } from "vue";
import { externalUrl, isGroupingEnabled, type Item, type Project } from "./project";
import { projectUrl, recordUrl, sharedProjectUrl, type ShareAccess } from "./projectNavigation";

const props = defineProps<{ project: Project; item: Item; share?: ShareAccess | null }>();
const emit = defineEmits<{ navigate: [event: MouseEvent] }>();
const column = computed(() => props.project.columns.find(column => column.id === props.item.columnId));
const parent = computed(() => props.project.items.find(item => item.id === props.item.parentId));
const children = computed(() => props.project.items.filter(item => item.parentId === props.item.id));
const itemUrl = computed(() => externalUrl(props.item.url));
const groupName = computed(() => column.value && isGroupingEnabled(column.value, props.project.items) && props.item.group);
const groups = computed(() => {
  const ids = new Set(props.project.links.flatMap(([left, right]) =>
    left === props.item.id ? [right] : right === props.item.id ? [left] : []));
  return props.project.columns.map(column => ({
    id: column.id,
    label: column.label,
    items: props.project.items.filter(item => ids.has(item.id) && item.columnId === column.id)
  })).filter(group => group.items.length > 0);
});
const panelWidth = computed(() => groups.value.length + Number(children.value.length > 0) > 2
  ? "col-lg-4"
  : "col-lg-6");

function fieldValue(field: { id: string; type: string }): string | number {
  const value = props.item.values?.[field.id];
  if (field.type === "datetime-local" && typeof value === "string") return value.replace("T", " ");
  return value ?? "—";
}
</script>

<template>
  <main class="container-fluid py-2">
    <header class="account-header mb-4">
      <div class="d-flex flex-wrap align-items-start gap-2">
        <a class="btn btn-outline-secondary" :href="share ? sharedProjectUrl(share) : projectUrl(project.id)"
           @click="emit('navigate', $event)">Back</a>
        <div class="text-break">
          <h1 class="h4 mb-0" tabindex="-1">{{ item.label }}</h1>
          <p class="text-muted mb-0">{{ column?.label }}</p>
        </div>
      </div>
      <div class="page-account">
        <slot name="account" />
      </div>
    </header>
    <dl v-if="item.code || groupName || itemUrl || parent || column?.fields.length" class="row g-3 mb-4">
      <div v-if="item.code" class="col-12 col-md-3">
        <dt class="form-label fw-semibold">Code</dt><dd class="form-control bg-light mb-0">{{ item.code }}</dd>
      </div>
      <div v-if="groupName" class="col-12 col-md-6">
        <dt class="form-label fw-semibold">Group</dt><dd class="form-control bg-light mb-0">{{ groupName }}</dd>
      </div>
      <div v-if="itemUrl" class="col-12 col-md-6">
        <dt class="form-label fw-semibold">External link</dt>
        <dd class="form-control bg-light mb-0 text-break">
          <a :href="itemUrl" target="_blank" rel="noopener noreferrer">{{ itemUrl }}</a>
        </dd>
      </div>
      <div v-if="parent" class="col-12 col-lg-6">
        <dt class="form-label fw-semibold">Parent item</dt>
        <dd class="mb-0">
          <a class="form-control bg-light text-decoration-none text-body"
             :href="recordUrl(project.id, parent.id, share)" @click="emit('navigate', $event)">{{ parent.label }}</a>
        </dd>
      </div>
      <div v-for="field in column?.fields" :key="field.id" class="col-12">
        <dt class="form-label fw-semibold">{{ field.label }}</dt>
        <dd class="form-control bg-light mb-0 text-break">
          <a v-if="field.type === 'url' && externalUrl(item.values?.[field.id])"
             :href="externalUrl(item.values?.[field.id])">{{ item.values?.[field.id] }}</a>
          <template v-else>{{ fieldValue(field) }}</template>
        </dd>
      </div>
    </dl>
    <section aria-labelledby="direct-links-heading">
      <h2 id="direct-links-heading" class="h5 mb-3">Links</h2>
      <p v-if="!groups.length && !children.length" class="text-muted small">No links.</p>
      <div class="row gx-2">
        <section v-if="children.length" class="col-md-6 mb-3" :class="panelWidth" aria-labelledby="child-items-heading">
          <div class="card h-100">
            <h3 id="child-items-heading" class="card-header py-2 fs-6 fw-semibold">Children</h3>
            <div class="card-body p-1 panel-scroll">
              <div class="list-group">
                <a v-for="child in children" :key="child.id" class="taxonomy-item text-decoration-none text-reset"
                   :href="recordUrl(project.id, child.id, share)" @click="emit('navigate', $event)">
                  {{ child.label }}
                </a>
              </div>
            </div>
          </div>
        </section>
        <div v-for="group in groups" :key="group.id" class="col-md-6 mb-3" :class="panelWidth">
          <div class="card h-100">
            <h3 class="card-header py-2 fs-6 fw-semibold">{{ group.label }}</h3>
            <div class="card-body p-1 panel-scroll">
              <div class="list-group">
                <a v-for="linked in group.items" :key="linked.id" class="taxonomy-item text-decoration-none text-reset"
                   :href="recordUrl(project.id, linked.id, share)" @click="emit('navigate', $event)">
                  {{ linked.label }}
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>
</template>
