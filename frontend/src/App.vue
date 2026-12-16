<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useAccount } from "./account";
import AuthControls from "./AuthControls.vue";
import ExplorerColumn from "./ExplorerColumn.vue";
import ItemDetails from "./ItemDetails.vue";
import ItemEditor from "./ItemEditor.vue";
import ProjectEditor from "./ProjectEditor.vue";
import {
  listOwnedProjects, ProjectRequestError, readOwnedProject, saveOwnedProject,
  type OwnedProject, type ProjectSummary
} from "./ownedProjects";
import { classicDirectory, emptyProject, newId, type Column, type Item, type Project } from "./project";
import { projectUrl } from "./projectNavigation";
import { listProjects } from "./projectStorage";
import { createExplorer, setItemLinks, type MatchMode } from "./trace";

const props = defineProps<{ authStatus: "ready" | "unconfigured" | "unavailable" }>();
const { account, accountError, loadAccount, clearAccount } = useAccount(props.authStatus === "ready");

const examples = [{ id: "publications", name: "Publications" }, { id: "team", name: "Team and Activities" }];
const localProjects = ref<Project[]>([]);
const ownedProjects = ref<ProjectSummary[]>([]);
const revision = ref<number>();
const saving = ref(false);
const projectListError = ref("");
const initialRoute = new URLSearchParams(location.search);
const projectId = ref(initialRoute.get("project") || "publications");
const detailItemId = ref(initialRoute.get("item"));
const project = ref<Project>();
const mode = ref<MatchMode>("OR");
const show = ref<"all" | "related">("all");
const editing = ref(false);
const selection = ref(new Set<string>());
const source = ref("");
const message = ref("");
const notice = ref("");
const sortByColumn = ref<Record<string, string>>({});
const dragged = ref("");
const grid = ref<HTMLElement>();
const dialog = ref<HTMLDialogElement>();
const dialogContent = ref<"settings" | "item" | "info">();
const settingsProject = ref<Project>();
const itemDialog = ref<{ column: Column; item?: Item; initialParentId?: string }>();
const columnWidths = ref<Record<string, number>>({});
let activeLoad: AbortController | undefined;
let activeList: AbortController | undefined;

const explorer = computed(() => project.value ? createExplorer(project.value) : undefined);
const result = computed(() => explorer.value?.trace(selection.value, mode.value));
const isLocal = computed(() => localProjects.value.some(item => item.id === projectId.value));
const isExample = computed(() => examples.some(example => example.id === projectId.value));
const isOwned = computed(() => !!account.value && revision.value !== undefined);
const canEdit = computed(() => !!project.value && (isOwned.value || project.value.id === "publications"));
const detailItem = computed(() => detailItemId.value ? explorer.value?.items.get(detailItemId.value) : undefined);
const weightSum = computed(() => project.value?.columns.reduce((sum, column) => sum + weight(column), 0) || 1);
const directCounts = computed(() => project.value?.columns.map(column => ({
  label: column.label,
  count: column.id === source.value ? result.value?.selected.size ?? 0 :
    project.value!.items.filter(item => item.columnId === column.id && result.value?.related.has(item.id)).length
})) ?? []);

function weight(column: Column): number {
  return columnWidths.value[column.id] ?? column.width ?? 100 / Math.max(1, project.value?.columns.length ?? 1);
}

function applySavedProject(saved: OwnedProject) {
  project.value = { ...saved.content, id: saved.id };
  revision.value = saved.revision;
}

async function loadProjectList() {
  activeList?.abort();
  const session = account.value;
  if (!session) return;
  const request = new AbortController();
  activeList = request;
  projectListError.value = "";
  try {
    const list = await listOwnedProjects(session, request.signal);
    if (!request.signal.aborted) ownedProjects.value = list;
  } catch {
    if (!request.signal.aborted) projectListError.value = "Could not load My Projects.";
  }
}

async function persist(updated: Project, expectedRevision?: number) {
  const session = account.value;
  if (!session || saving.value) return;
  const currentProjectId = projectId.value;
  saving.value = true;
  notice.value = "";
  try {
    const saved = await saveOwnedProject(session, updated, expectedRevision);
    if (account.value !== session) return;
    const summary = { id: saved.id, name: saved.content.name };
    ownedProjects.value = [summary, ...ownedProjects.value.filter(item => item.id !== saved.id)];
    void loadProjectList();
    if (projectId.value === currentProjectId) return saved;
  } catch (error) {
    if (account.value === session && projectId.value === currentProjectId) {
      notice.value = error instanceof ProjectRequestError ? error.message : "Could not save your project. Try again.";
    }
  } finally {
    saving.value = false;
  }
}

function clearSelection() {
  selection.value = new Set();
  source.value = "";
}

function toggleSelection(item: Item) {
  // The main explorer keeps one source column. Other columns remain available as new starting points.
  if (source.value !== item.columnId) selection.value = new Set();
  source.value = item.columnId;
  if (selection.value.has(item.id)) selection.value.delete(item.id);
  else selection.value.add(item.id);
  if (!selection.value.size) clearSelection();
}

async function loadProject() {
  activeLoad?.abort();
  const request = new AbortController();
  activeLoad = request;
  clearSelection();
  editing.value = false;
  columnWidths.value = {};
  sortByColumn.value = {};
  project.value = undefined;
  revision.value = undefined;
  message.value = "";
  const local = localProjects.value.find(item => item.id === projectId.value);
  if (local) {
    project.value = local;
    return;
  }

  const session = account.value;
  if (!isExample.value && !session) {
    message.value = "Sign in to open a private project.";
    return;
  }
  message.value = "Loading project…";
  try {
    if (session && !isExample.value) {
      const saved = await readOwnedProject(session, projectId.value, request.signal);
      if (request.signal.aborted) return;
      applySavedProject(saved);
      message.value = "";
      return;
    }
    const response = await fetch(import.meta.env.BASE_URL + "api/examples/" + encodeURIComponent(projectId.value), { signal: request.signal });
    if (!response.ok) throw new Error("Project request failed.");
    const loaded: Project = await response.json();
    if (request.signal.aborted) return;
    project.value = loaded;
    message.value = "";
  } catch (error) {
    if (!request.signal.aborted) message.value = error instanceof ProjectRequestError && error.status === 404
      ? "Project not found or unavailable to this account."
      : "Could not load this project. Switch projects to try again.";
  }
}

function switchProject() {
  notice.value = "";
  history.replaceState(null, "", projectUrl(projectId.value));
  void loadProject();
}

function syncRoute() {
  const query = new URLSearchParams(location.search);
  const nextProject = query.get("project") || "publications";
  detailItemId.value = query.get("item");
  if (nextProject !== projectId.value) {
    closeDialog();
    notice.value = "";
    projectId.value = nextProject;
    void loadProject();
  }
}

function navigateToRecord(event: MouseEvent) {
  const link = event.currentTarget as HTMLAnchorElement;
  if (!link.pathname.startsWith("/Projects/") || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  // Keep the explorer's filters in memory when visiting a custom record and returning.
  if (new URL(link.href).searchParams.has("item")) history.pushState(null, "", link.href);
  else history.replaceState(null, "", link.href);
  syncRoute();
  window.scrollTo(0, 0);
  void nextTick(() => document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true }));
}

function openDialog(kind: NonNullable<typeof dialogContent.value>) {
  notice.value = "";
  dialogContent.value = kind;
  void nextTick(() => dialog.value?.showModal());
}

function closeDialog() {
  dialog.value?.close();
  dialogContent.value = undefined;
  settingsProject.value = undefined;
}

function createProject(copy = false) {
  if (!account.value || saving.value) return;
  settingsProject.value = copy && project.value
    ? { ...JSON.parse(JSON.stringify(project.value)), id: newId(), name: project.value.name + " copy" }
    : emptyProject();
  openDialog("settings");
}

function editSettings() {
  if (!isOwned.value || !project.value || saving.value) return;
  settingsProject.value = project.value;
  openDialog("settings");
}

async function saveSettings(updated: Project) {
  const existing = updated.id === project.value?.id ? revision.value : undefined;
  const saved = await persist(updated, existing);
  if (!saved) return;
  activeLoad?.abort();
  projectId.value = saved.id;
  history.replaceState(null, "", projectUrl(saved.id));
  applySavedProject(saved);
  editing.value = true;
  message.value = "";
  clearSelection();
  closeDialog();
}

function cancelSettings() {
  if (saving.value) return;
  closeDialog();
  notice.value = "";
}

function editItem(column: Column, item?: Item, parent?: Item) {
  if (project.value?.id === "publications") {
    // During migration, live publications still use the original write API and forms.
    const url = "/" + classicDirectory[column.id] + (item ? "/update.html" : "/create.html");
    const record = item ?? parent;
    const id = record?.id.slice(column.id.length + 1);
    window.location.href = id ? url + "?" + new URLSearchParams({ [item ? "id" : "parentId"]: id }) : url;
    return;
  }
  if (!isOwned.value || saving.value) return;
  itemDialog.value = { column, item, initialParentId: parent?.id };
  openDialog("item");
}

async function saveItem(item: Item, targets: string[]) {
  if (!project.value || !isOwned.value) return;
  const updated = { ...project.value, items: [...project.value.items] };
  const index = updated.items.findIndex(existing => existing.id === item.id);
  if (index >= 0) updated.items.splice(index, 1, item);
  else updated.items.push(item);
  updated.links = setItemLinks(updated, item.id, targets);
  const saved = await persist(updated, revision.value);
  if (!saved) return;
  applySavedProject(saved);
  closeDialog();
}

async function deleteItem(id: string) {
  if (!project.value || !isOwned.value) return;
  const updated = {
    ...project.value,
    items: project.value.items.filter(item => item.id !== id).map(item =>
      item.parentId === id ? { ...item, parentId: undefined } : item),
    links: project.value.links.filter(pair => !pair.includes(id))
  };
  const saved = await persist(updated, revision.value);
  if (!saved) return;
  applySavedProject(saved);
  if (selection.value.has(id)) clearSelection();
  closeDialog();
}

async function dropColumn(target: Column, event: DragEvent) {
  const sourceId = dragged.value;
  dragged.value = "";
  if (!project.value || !isOwned.value || saving.value || !sourceId || sourceId === target.id) return;
  const columns = [...project.value.columns];
  const [picked] = columns.splice(columns.findIndex(column => column.id === sourceId), 1);
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const after = event.clientX > rect.left + rect.width / 2;
  columns.splice(columns.findIndex(column => column.id === target.id) + Number(after), 0, picked);
  const updated = { ...project.value, columns };
  const saved = await persist(updated, revision.value);
  if (saved) applySavedProject(saved);
}

function resize(column: Column, next: Column, event: PointerEvent) {
  if (event.button !== 0 || !grid.value) return;
  const handle = event.currentTarget as HTMLElement;
  handle.setPointerCapture(event.pointerId);
  const start = event.clientX;
  const total = weight(column) + weight(next);
  const initial = weight(column);
  const ratio = weightSum.value / grid.value.clientWidth;
  function move(moveEvent: PointerEvent) {
    const minimum = total / 5;
    const size = Math.min(total - minimum, Math.max(minimum, initial + (moveEvent.clientX - start) * ratio));
    columnWidths.value = { ...columnWidths.value, [column.id]: size, [next.id]: total - size };
  }
  handle.addEventListener("pointermove", move);
  handle.addEventListener("lostpointercapture", () => handle.removeEventListener("pointermove", move), { once: true });
}

function onKey(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null;
  if (detailItemId.value || event.altKey || event.ctrlKey || event.metaKey || dialog.value?.open ||
      target?.closest("input, textarea, select, [contenteditable]")) return;
  const key = event.key.toLowerCase();
  if (key === "a" || key === "s") mode.value = key === "a" ? "OR" : "AND";
  if (key === "f" || key === "g") show.value = key === "f" ? "all" : "related";
  if (key === "r") clearSelection();
  if (key === "w" || key === "e") editing.value = key === "e" && canEdit.value;
  if (key === "i") openDialog("info");
}

onMounted(() => {
  try {
    localProjects.value = listProjects(localStorage);
  } catch {
    notice.value = "Could not open saved browser projects.";
  }
  window.addEventListener("keydown", onKey);
  window.addEventListener("popstate", syncRoute);
  void loadProject();
});
onUnmounted(() => {
  activeLoad?.abort();
  activeList?.abort();
  window.removeEventListener("keydown", onKey);
  window.removeEventListener("popstate", syncRoute);
});

watch(account, () => {
  activeList?.abort();
  ownedProjects.value = [];
  projectListError.value = "";
  if (account.value) {
    void loadProjectList();
    const previousProject = projectId.value;
    syncRoute();
    if (previousProject !== projectId.value) return;
  }
  if (!isExample.value && !isLocal.value) {
    closeDialog();
    notice.value = "";
    void loadProject();
  } else if (!account.value) closeDialog();
}, { flush: "sync" });
</script>

<template>
  <ItemDetails v-if="detailItemId && detailItem && project" :project="project" :item="detailItem" @navigate="navigateToRecord" />
  <main v-else-if="detailItemId" class="container py-4">
    <h1 class="h3" tabindex="-1">Item details</h1>
    <p role="status">{{ message || "This item could not be found." }}</p>
    <AuthControls v-if="authStatus === 'ready' && !account" :account-ready="false" :account-error="accountError"
                  @retry="loadAccount" @signing-out="clearAccount" />
    <a :href="projectUrl(projectId)" @click="navigateToRecord">Back to Project Explorer</a>
  </main>
  <main v-else class="configurable-explorer">
    <header class="home-header">
      <div class="home-header-main">
        <div class="home-title">
          <h1 class="h3 mb-1" tabindex="-1">Project Explorer</h1>
          <select v-model="projectId" aria-label="Project" class="form-select form-select-sm project-picker" :disabled="saving" @change="switchProject">
            <option v-if="!isExample && !isLocal && !ownedProjects.some(item => item.id === projectId)"
                    :value="projectId">{{ project?.name || "Private project" }}</option>
            <optgroup label="Examples">
              <option v-for="example in examples" :key="example.id" :value="example.id">{{ example.name }}</option>
            </optgroup>
            <optgroup v-if="ownedProjects.length" label="My Projects">
              <option v-for="owned in ownedProjects" :key="owned.id" :value="owned.id">{{ owned.name }}</option>
            </optgroup>
            <optgroup v-if="localProjects.length" label="Saved in this browser">
              <option v-for="local in localProjects" :key="local.id" :value="local.id">{{ local.name }}</option>
            </optgroup>
          </select>
        </div>

        <div class="home-mode-controls">
          <div class="btn-group btn-group-sm" role="group" aria-label="Match selected items">
            <button v-for="choice in (['OR', 'AND'] as const)" :key="choice" type="button" class="btn btn-outline-primary"
                    :class="{ active: mode === choice }" :aria-pressed="mode === choice" @click="mode = choice">{{ choice }}</button>
          </div>
          <div class="btn-group btn-group-sm" role="group" aria-label="Display mode">
            <button type="button" class="btn btn-outline-secondary" :class="{ active: show === 'all' }"
                    :aria-pressed="show === 'all'" @click="show = 'all'">Show all</button>
            <button type="button" class="btn btn-outline-secondary" :class="{ active: show === 'related' }"
                    :aria-pressed="show === 'related'" @click="show = 'related'">Show related</button>
          </div>
          <div class="btn-group btn-group-sm" role="group" aria-label="Edit mode">
            <button type="button" class="btn btn-outline-success" :class="{ active: !editing }"
                    :aria-pressed="!editing" @click="editing = false">View</button>
            <button type="button" class="btn btn-outline-danger" :class="{ active: editing }"
                    :aria-pressed="editing" :disabled="!canEdit || saving" @click="editing = true">Edit</button>
          </div>
        </div>

        <div class="home-actions">
          <AuthControls v-if="authStatus === 'ready'" :account-ready="!!account" :account-error="accountError"
                        @retry="loadAccount" @signing-out="clearAccount" />
          <span v-else-if="authStatus === 'unavailable'" class="small text-muted" role="status">Sign-in is unavailable.</span>
          <button v-if="Object.keys(columnWidths).length" class="btn btn-sm btn-outline-secondary" @click="columnWidths = {}">Reset widths</button>
          <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="!source" @click="clearSelection">Clear selection</button>
          <button type="button" class="btn btn-sm btn-outline-secondary" @click="openDialog('info')">Info</button>
          <a class="btn btn-sm btn-outline-secondary" href="/Data/index.html">Data</a>
          <a class="btn btn-sm btn-outline-secondary" href="/">Classic explorer</a>
          <button v-if="project && !isOwned && account" type="button" class="btn btn-sm btn-outline-primary"
                  :disabled="saving" @click="createProject(true)">{{ isLocal ? "Save a copy to my account" : "Make a copy" }}</button>
          <button v-if="editing && isOwned" type="button" class="btn btn-sm btn-outline-primary"
                  :disabled="saving" @click="editSettings">Project settings</button>
          <button v-if="account" type="button" class="btn btn-sm btn-primary" :disabled="saving" @click="createProject()">New project</button>
        </div>
      </div>
      <div v-if="source" class="d-flex flex-wrap gap-2 align-items-center" aria-live="polite">
        <span v-for="column in directCounts" :key="column.label" class="badge text-bg-light">{{ column.label }} {{ column.count }}</span>
      </div>
      <p v-if="message || notice" class="small mb-0" role="status">{{ message || notice }}</p>
      <p v-if="isLocal && !account" class="small mb-0">Sign in to save a copy of this browser project to your account.</p>
      <p v-if="saving" class="small mb-0" role="status">Saving project…</p>
      <div v-if="projectListError" class="small" role="status">
        {{ projectListError }} <button type="button" class="btn btn-link btn-sm p-0" @click="loadProjectList">Retry</button>
      </div>
    </header>

    <div v-if="project && explorer && result" ref="grid" class="explorer-grid" :class="{ 'column-layout-enabled': editing }">
      <section v-for="(column, index) in project.columns" :key="column.id" class="explorer-column p-1"
               :class="{ 'column-dragging': dragged === column.id }" :data-column="column.id"
               :style="{ flexBasis: (100 * weight(column) / weightSum) + '%' }"
               @dragover="dragged && $event.preventDefault()" @drop.prevent="dropColumn(column, $event)">
        <ExplorerColumn :project="project" :column="column" :explorer="explorer" :result="result"
                        :source="source" :filter="!!source && show === 'related'" :editing="editing && canEdit && !saving"
                        v-model:sort="sortByColumn[column.id]" @select="toggleSelection"
                        @view="navigateToRecord" @edit="editItem(column, $event)" @add="editItem(column)"
                        @add-child="editItem(column, undefined, $event)">
          <template #heading>
            <h2 class="card-title column-drag-title mb-0" :draggable="editing && isOwned && !saving"
                @dragstart="dragged = column.id; $event.dataTransfer?.setData('text/plain', column.id)"
                @dragend="dragged = ''">{{ column.label }}</h2>
          </template>
        </ExplorerColumn>
        <div v-if="editing && index < project.columns.length - 1" class="column-resizer column-layout-controls"
             :title="'Resize ' + column.label" @pointerdown="resize(column, project.columns[index + 1], $event)"></div>
      </section>
      <p v-if="project.columns.length === 0" class="p-3 text-body-secondary">Add your first column in Project settings.</p>
    </div>

    <dialog ref="dialog" class="project-dialog" @cancel.prevent="cancelSettings"
            :aria-labelledby="dialogContent === 'settings' ? 'settings-dialog-title' : dialogContent === 'item' ? 'item-dialog-title' : 'info-dialog-title'">
      <p v-if="notice" class="small text-danger" role="alert">{{ notice }}</p>
      <ProjectEditor v-if="dialogContent === 'settings' && settingsProject" :project="settingsProject"
                     :saving="saving" @save="saveSettings" @close="cancelSettings" />
      <ItemEditor v-if="dialogContent === 'item' && project && itemDialog" :project="project" v-bind="itemDialog"
                  :saving="saving" @close="cancelSettings" @save="saveItem" @remove="deleteItem" />
      <template v-if="dialogContent === 'info'">
        <h2 id="info-dialog-title" class="h5">Using Project Explorer</h2>
        <p>Click items in one column to see matching items in the others. OR matches any selection and AND matches every selection.</p>
        <p>Blue marks a selection or match. Light blue marks an intermediate item. Yellow marks a weak link through the item hierarchy. Green edges indicate direct links and red edges indicate missing links.</p>
        <p>Matches can be up to three links away. Press A or S to switch match mode, F or G to change display, and R to clear.</p>
        <button type="button" class="btn btn-outline-secondary" @click="closeDialog">Close</button>
      </template>
    </dialog>
  </main>
</template>
