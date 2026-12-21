<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import AdminUsers from "./AdminUsers.vue";
import { useAccount } from "./account";
import AuthControls from "./AuthControls.vue";
import type { ColumnSort } from "./columnSort";
import ExplorerColumn from "./ExplorerColumn.vue";
import ExplorerInfo from "./ExplorerInfo.vue";
import ItemDetails from "./ItemDetails.vue";
import ItemEditor from "./ItemEditor.vue";
import ProjectEditor from "./ProjectEditor.vue";
import ProjectsHome from "./ProjectsHome.vue";
import ShareDialog from "./ShareDialog.vue";
import {
  deleteOwnedProject, listOwnedProjects, ProjectRequestError, readOwnedProject, readSharedProject, saveOwnedProject,
  type OwnedProject, type ProjectSummary
} from "./ownedProjects";
import { classicDirectory, emptyProject, MAX_COLUMN_WIDTH, MIN_COLUMN_WIDTH, newId, type Column, type Item, type MatchMode, type Project } from "./project";
import { projectRoute, projectUrl, sharedProjectUrl } from "./projectNavigation";
import { listProjects } from "./projectStorage";
import { createExplorer, setItemLinks } from "./trace";

const props = defineProps<{ authStatus: "ready" | "unconfigured" | "unavailable" }>();
const { account, accountError, accountLoading, loadAccount, clearAccount } = useAccount(props.authStatus === "ready");

const examples = [
  { id: "publications", name: "Publications", description: "Explore publications, requirements and their links to problem and solution features." },
  { id: "team", name: "Team and Activities", description: "See which team members and equipment are linked to each activity." }
];
const localProjects = ref<Project[]>([]);
const ownedProjects = ref<ProjectSummary[]>([]);
const revision = ref<number>();
const saving = ref(false);
const projectListError = ref("");
const projectAction = ref<"copy" | "delete">();
const projectActionError = ref("");
const projectActionFeedback = ref("");
const browserProjectsError = ref("");
const projectListLoading = ref(false);
const initialRoute = projectRoute(location.search, location.hash);
const projectId = ref(initialRoute.projectId);
const detailItemId = ref(initialRoute.itemId);
const share = ref(initialRoute.share);
const project = ref<Project>();
const mode = ref<MatchMode>("OR");
const show = ref<"all" | "related">("all");
const editing = ref(false);
const selection = ref(new Set<string>());
const source = ref("");
const message = ref("");
const notice = ref("");
const sortByColumn = ref<Partial<Record<string, ColumnSort>>>({});
const dialog = ref<HTMLDialogElement>();
const dialogContent = ref<"settings" | "item" | "info" | "share" | "admin-users">();
const settingsProject = ref<Project>();
const itemDialog = ref<{ column: Column; item?: Item; initialParentId?: string }>();
const columnWidths = ref<Record<string, number>>({});
let activeLoad: AbortController | undefined;
let activeList: AbortController | undefined;

const explorer = computed(() => project.value ? createExplorer(project.value) : undefined);
const result = computed(() => explorer.value?.trace(selection.value, mode.value));
const isLocal = computed(() => localProjects.value.some(item => item.id === projectId.value));
const isExample = computed(() => examples.some(example => example.id === projectId.value));
const isOwned = computed(() => !share.value && !!account.value && revision.value !== undefined);
const canEdit = computed(() => !share.value && !!project.value && (isOwned.value || project.value.id === "publications"));
const detailItem = computed(() => detailItemId.value ? explorer.value?.items.get(detailItemId.value) : undefined);
const weightSum = computed(() => project.value?.columns.reduce((sum, column) => sum + weight(column), 0) || 1);

function weight(column: Column): number {
  return column.width ?? 100 / Math.max(1, project.value?.columns.length ?? 1);
}

function columnBasis(column: Column): string {
  const width = columnWidths.value[column.id];
  return width === undefined ? (100 * weight(column) / weightSum.value) + "%" : width + "px";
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
  projectListLoading.value = true;
  projectListError.value = "";
  try {
    const list = await listOwnedProjects(session, request.signal);
    if (!request.signal.aborted) ownedProjects.value = list;
  } catch {
    if (!request.signal.aborted) projectListError.value = "Could not load My Projects.";
  } finally {
    if (activeList === request) projectListLoading.value = false;
  }
}

async function persist(updated: Project, expectedRevision?: number) {
  const session = account.value;
  if (!session || share.value || saving.value) return;
  const currentProjectId = projectId.value;
  saving.value = true;
  notice.value = "";
  try {
    const saved = await saveOwnedProject(session, updated, expectedRevision);
    if (account.value !== session) return;
    const summary = { id: saved.id, name: saved.content.name, updatedAt: saved.updatedAt };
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
  clearSelection();
  editing.value = false;
  columnWidths.value = {};
  sortByColumn.value = {};
  project.value = undefined;
  revision.value = undefined;
  message.value = "";
  const id = projectId.value;
  if (!id) return;
  const access = share.value;
  const local = !access && localProjects.value.find(item => item.id === id);
  if (local) {
    project.value = local;
    return;
  }

  const session = account.value;
  if (!access && !isExample.value && !session) {
    message.value = "Sign in to open a private project.";
    return;
  }
  message.value = "Loading project…";
  const request = new AbortController();
  activeLoad = request;
  try {
    if (access) {
      const loaded = await readSharedProject(access, request.signal);
      if (request.signal.aborted) return;
      project.value = loaded;
      message.value = "";
      return;
    }
    if (session && !isExample.value) {
      const saved = await readOwnedProject(session, id, request.signal);
      if (request.signal.aborted) return;
      applySavedProject(saved);
      editing.value = projectRoute(location.search, location.hash).edit;
      message.value = "";
      return;
    }
    const response = await fetch(import.meta.env.BASE_URL + "api/examples/" + encodeURIComponent(id), { signal: request.signal });
    if (!response.ok) throw new Error("Project request failed.");
    const loaded: Project = await response.json();
    if (request.signal.aborted) return;
    project.value = loaded;
    message.value = "";
  } catch (error) {
    if (!request.signal.aborted) message.value = error instanceof ProjectRequestError && error.status === 404
      ? access ? "This viewing link is invalid or has been revoked." : "Project not found or unavailable to this account."
      : "Could not load this project.";
  }
}

function syncRoute() {
  const { projectId: nextProject, itemId, share: nextShare } = projectRoute(location.search, location.hash);
  detailItemId.value = itemId;
  if (nextProject !== projectId.value || nextShare?.token !== share.value?.token) {
    closeDialog();
    notice.value = "";
    projectActionError.value = "";
    projectActionFeedback.value = "";
    projectId.value = nextProject;
    share.value = nextShare;
    void loadProject();
    if (nextProject === null && account.value) void loadProjectList();
  }
}

function navigate(event: MouseEvent) {
  const link = event.currentTarget as HTMLAnchorElement;
  if (link.pathname !== projectUrl() || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  history.pushState(null, "", link.href);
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

function createProject(source?: Project) {
  if (share.value || !account.value || saving.value) return;
  settingsProject.value = source
    ? { ...source, id: newId(), name: source.name + " copy" }
    : emptyProject();
  openDialog("settings");
}

async function manageListedProject(action: "copy" | "delete", entry: ProjectSummary) {
  const session = account.value;
  if (!session || saving.value || projectAction.value) return;
  if (action === "delete" && !window.confirm(
    `Permanently delete "${entry.name}"? Its viewing link will stop working.`
  )) return;

  projectAction.value = action;
  projectActionError.value = "";
  projectActionFeedback.value = "";
  const signal = AbortSignal.timeout(20000);
  try {
    if (action === "copy") {
      const saved = await readOwnedProject(session, entry.id, signal);
      if (account.value === session && !projectId.value && !dialogContent.value) {
        createProject({ ...saved.content, id: saved.id });
      }
    } else {
      await deleteOwnedProject(session, entry.id, signal);
      if (account.value === session) {
        ownedProjects.value = ownedProjects.value.filter(item => item.id !== entry.id);
        if (!projectId.value) projectActionFeedback.value = "Project deleted.";
        void loadProjectList();
      }
    }
  } catch (error) {
    if (account.value === session) {
      if (!projectId.value) {
        projectActionError.value = error instanceof ProjectRequestError
          ? error.message
          : action === "copy" ? "Could not load a copy of this project." : "Could not confirm project deletion.";
      }
      if (action === "delete" || (error instanceof ProjectRequestError && error.status === 404)) void loadProjectList();
    }
  } finally {
    projectAction.value = undefined;
  }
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
  if (saved.id !== projectId.value) {
    activeLoad?.abort();
    projectId.value = saved.id;
    detailItemId.value = null;
    columnWidths.value = {};
    sortByColumn.value = {};
    history.pushState(null, "", projectUrl(saved.id));
    window.scrollTo(0, 0);
    void nextTick(() => document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true }));
  }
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
  if (share.value) return;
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

function resize(column: Column, event: PointerEvent) {
  if (event.button !== 0) return;
  const handle = event.currentTarget as HTMLElement;
  const section = handle.parentElement;
  if (!section) return;
  const initial = section.getBoundingClientRect().width;
  handle.setPointerCapture(event.pointerId);
  const start = event.clientX;
  function move(moveEvent: PointerEvent) {
    const size = Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, initial + moveEvent.clientX - start));
    columnWidths.value[column.id] = size;
  }
  handle.addEventListener("pointermove", move);
  handle.addEventListener("lostpointercapture", () => handle.removeEventListener("pointermove", move), { once: true });
}

function onKey(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null;
  if (!projectId.value || detailItemId.value || event.altKey || event.ctrlKey || event.metaKey || dialog.value?.open ||
      target?.closest("input, textarea, select, [contenteditable]")) return;
  const key = event.key.toLowerCase();
  if (key === "a" || key === "s") mode.value = key === "a" ? "OR" : "AND";
  if (key === "f" || key === "g") show.value = key === "f" ? "all" : "related";
  if (key === "r") clearSelection();
  if (key === "w" || key === "e") editing.value = key === "e" && canEdit.value;
  if (key === "i") openDialog("info");
}

function refreshRestoredShare(event: PageTransitionEvent) {
  if (event.persisted && share.value) void loadProject();
}

onMounted(() => {
  try {
    localProjects.value = listProjects(localStorage);
  } catch {
    browserProjectsError.value = "Could not open saved browser projects.";
  }
  window.addEventListener("keydown", onKey);
  window.addEventListener("popstate", syncRoute);
  window.addEventListener("hashchange", syncRoute);
  window.addEventListener("pageshow", refreshRestoredShare);
  void loadProject();
});
onUnmounted(() => {
  activeLoad?.abort();
  activeList?.abort();
  window.removeEventListener("keydown", onKey);
  window.removeEventListener("popstate", syncRoute);
  window.removeEventListener("hashchange", syncRoute);
  window.removeEventListener("pageshow", refreshRestoredShare);
});

watch(account, () => {
  activeList?.abort();
  ownedProjects.value = [];
  projectListLoading.value = false;
  projectListError.value = "";
  projectActionError.value = "";
  projectActionFeedback.value = "";
  if (share.value) return;
  if (account.value) {
    void loadProjectList();
    const previousProject = projectId.value;
    syncRoute();
    if (previousProject !== projectId.value) return;
  }
  if (projectId.value && !isExample.value && !isLocal.value) {
    closeDialog();
    notice.value = "";
    void loadProject();
  } else if (!account.value) closeDialog();
}, { flush: "sync" });
</script>

<template>
  <ProjectsHome v-if="!projectId" :owned="ownedProjects" :examples="examples" :browser-projects="localProjects"
                :signed-in="!!account" :loading="accountLoading || projectListLoading" :can-sign-in="authStatus === 'ready'"
                :list-error="projectListError" :browser-error="browserProjectsError" :saving="saving"
                :action="projectAction" :action-error="projectActionError" :action-feedback="projectActionFeedback"
                @open="navigate" @create="createProject()" @retry="loadProjectList"
                @copy="manageListedProject('copy', $event)" @remove="manageListedProject('delete', $event)">
    <template #account>
      <button v-if="account?.isAdmin" type="button" class="btn btn-sm btn-outline-secondary"
              @click="openDialog('admin-users')">Manage users</button>
      <AuthControls v-if="authStatus === 'ready'" :account-ready="!!account" :account-error="accountError"
                    @retry="loadAccount" @signing-out="clearAccount" />
    </template>
  </ProjectsHome>
  <ItemDetails v-else-if="detailItemId && detailItem && project" :project="project" :item="detailItem" :share="share" @navigate="navigate" />
  <main v-else-if="detailItemId" class="container py-4">
    <h1 class="h3" tabindex="-1">Item details</h1>
    <p role="status">{{ message || "This item could not be found." }}</p>
    <AuthControls v-if="!share && authStatus === 'ready' && !account" :account-ready="false" :account-error="accountError"
                  @retry="loadAccount" @signing-out="clearAccount" />
    <a :href="share ? sharedProjectUrl(share) : projectUrl(projectId)" @click="navigate">Back to project</a>
  </main>
  <main v-else class="configurable-explorer">
    <header class="home-header">
      <div class="home-header-main">
        <div class="home-title">
          <a :href="projectUrl()" class="btn btn-sm btn-outline-secondary mb-2" @click="navigate">Home</a>
          <h1 class="h3 mb-0" tabindex="-1">{{ project?.name || examples.find(example => example.id === projectId)?.name || "Project" }}</h1>
          <p v-if="share" class="small text-body-secondary mb-0">Shared view · Read only</p>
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
          <div v-if="!share" class="btn-group btn-group-sm" role="group" aria-label="Edit mode">
            <button type="button" class="btn btn-outline-success" :class="{ active: !editing }"
                    :aria-pressed="!editing" @click="editing = false">View</button>
            <button type="button" class="btn btn-outline-danger" :class="{ active: editing }"
                    :aria-pressed="editing" :disabled="!canEdit || saving" @click="editing = true">Edit</button>
          </div>
        </div>

        <div class="home-actions">
          <AuthControls v-if="!share && authStatus === 'ready'" :account-ready="!!account" :account-error="accountError"
                        @retry="loadAccount" @signing-out="clearAccount" />
          <span v-else-if="!share && authStatus === 'unavailable'" class="small text-muted" role="status">Sign-in is unavailable.</span>
          <button v-if="Object.keys(columnWidths).length" class="btn btn-sm btn-outline-secondary" @click="columnWidths = {}">Reset widths</button>
          <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="!source" @click="clearSelection">Clear selection</button>
          <button type="button" class="btn btn-sm btn-outline-secondary" aria-haspopup="dialog"
                  @click="openDialog('info')">Info</button>
          <button v-if="!share && project && !isOwned && account" type="button" class="btn btn-sm btn-outline-primary"
                  :disabled="saving" @click="createProject(project)">{{ isLocal ? "Save a copy to my account" : "Make a copy" }}</button>
          <button v-if="isOwned" type="button" class="btn btn-sm btn-outline-primary" :disabled="saving" @click="openDialog('share')">Share project</button>
          <button v-if="editing && isOwned" type="button" class="btn btn-sm btn-outline-primary"
                  :disabled="saving" @click="editSettings">Project settings</button>
        </div>
      </div>
      <p v-if="message || notice" class="small mb-0" role="status">{{ message || notice }}</p>
      <p v-if="!share && isLocal && !account" class="small mb-0">Sign in to save a copy of this browser project to your account.</p>
      <p v-if="saving" class="small mb-0" role="status">Saving project…</p>
    </header>

    <div v-if="project && explorer && result" class="explorer-grid" :class="{ 'column-layout-enabled': editing }"
         :style="{ '--column-min-width': MIN_COLUMN_WIDTH + 'px', '--column-max-width': MAX_COLUMN_WIDTH + 'px' }"
         tabindex="0" role="region" aria-label="Project columns">
      <section v-for="(column, index) in project.columns" :key="column.id" class="explorer-column p-1"
               :data-column="column.id" :style="{ flexBasis: columnBasis(column) }">
        <ExplorerColumn :project="project" :column="column" :position="index + 1" :explorer="explorer" :result="result" :share="share"
                        :source="source" :filter="!!source && show === 'related'" :editing="editing && canEdit && !saving"
                        v-model:sort="sortByColumn[column.id]" @select="toggleSelection"
                        @view="navigate" @edit="editItem(column, $event)" @add="editItem(column)"
                        @add-child="editItem(column, undefined, $event)" />
        <div v-if="editing && canEdit" class="column-resizer column-layout-controls"
             :title="'Resize ' + column.label" @pointerdown="resize(column, $event)"></div>
      </section>
      <p v-if="project.columns.length === 0" class="p-3 text-body-secondary">
        {{ share ? "This project has no columns yet." : "Add your first column in Project settings." }}
      </p>
    </div>
  </main>

  <dialog ref="dialog" class="project-dialog" :class="{ 'project-info-dialog': dialogContent === 'info' }"
          @cancel.prevent="cancelSettings"
          :aria-labelledby="dialogContent ? dialogContent + '-dialog-title' : undefined">
    <p v-if="notice" class="small text-danger" role="alert">{{ notice }}</p>
    <ProjectEditor v-if="dialogContent === 'settings' && settingsProject" :project="settingsProject"
                   :saving="saving" @save="saveSettings" @close="cancelSettings" />
    <ItemEditor v-if="dialogContent === 'item' && project && itemDialog" :project="project" v-bind="itemDialog"
                :saving="saving" @close="cancelSettings" @save="saveItem" @remove="deleteItem" />
    <ShareDialog v-if="dialogContent === 'share' && isOwned && account && projectId"
                 :account="account" :project-id="projectId" @close="closeDialog" />
    <AdminUsers v-if="dialogContent === 'admin-users' && account?.isAdmin"
                :account="account" @close="closeDialog" />
    <ExplorerInfo v-if="dialogContent === 'info'" :can-edit="canEdit" :is-owned="isOwned"
                  :publication-example="project?.id === 'publications'" @close="closeDialog" />
  </dialog>
</template>
