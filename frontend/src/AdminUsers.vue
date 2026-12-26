<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { ProjectRequestError, readResponse, type AccountSession, type ProjectSummary } from "./ownedProjects";

interface ManagedUser {
  id: string;
  subject: string | null;
  email: string | null;
  deleted: boolean;
  revoked: boolean;
  canRevoke: boolean;
}

const props = defineProps<{ account: AccountSession }>();
const emit = defineEmits<{ close: []; projectDeleted: [ownerId: string] }>();
const users = ref<ManagedUser[]>([]);
const selectedUser = ref<ManagedUser>();
const projects = ref<ProjectSummary[]>([]);
const query = ref("");
const busy = ref(false);
const error = ref("");
const feedback = ref("");
const searched = ref(false);
const lifetime = new AbortController();
const endpoint = import.meta.env.BASE_URL + "api/admin/users";
const localDateTime = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

async function request(path: string, method: "GET" | "DELETE") {
  const token = await props.account.getToken();
  return fetch(endpoint + path, {
    method,
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.any([lifetime.signal, AbortSignal.timeout(15000)])
  });
}

async function run(action: () => Promise<void>) {
  if (busy.value) return;
  busy.value = true;
  error.value = "";
  feedback.value = "";
  try {
    await action();
  } catch (failure) {
    if (!lifetime.signal.aborted) {
      error.value = failure instanceof ProjectRequestError ? failure.message : "Could not complete the request.";
    }
  } finally {
    busy.value = false;
  }
}

function search() {
  return run(async () => {
    users.value = [];
    searched.value = false;
    const params = new URLSearchParams({ q: query.value.trim() });
    users.value = await readResponse<ManagedUser[]>(await request("?" + params, "GET"));
    searched.value = true;
  });
}

function revoke(user: ManagedUser) {
  if (!user.canRevoke || busy.value || !window.confirm(
    `Revoke access for ${user.email || user.subject}? Their projects and Auth0 account will be kept. Their viewing links will stop working.`
  )) return;
  return run(async () => {
    const response = await request("/" + encodeURIComponent(user.id), "DELETE");
    if (!response.ok) await readResponse(response);
    users.value = users.value.map(row => row.id === user.id ? { ...row, revoked: true, canRevoke: false } : row);
    feedback.value = "User access revoked.";
  });
}

function showProjects(user: ManagedUser) {
  return run(async () => {
    selectedUser.value = user;
    projects.value = [];
    projects.value = await readResponse<ProjectSummary[]>(
      await request("/" + encodeURIComponent(user.id) + "/projects", "GET")
    );
  });
}

function backToUsers() {
  selectedUser.value = undefined;
  error.value = "";
  feedback.value = "";
}

function deleteProject(user: ManagedUser, project: ProjectSummary) {
  if (busy.value || !window.confirm(
    `Permanently delete "${project.name}" for ${user.email || user.subject || user.id}? Its viewing link will stop working.`
  )) return;
  return run(async () => {
    const response = await request("/" + encodeURIComponent(user.id) + "/projects/" + encodeURIComponent(project.id), "DELETE");
    if (!response.ok) await readResponse(response);
    projects.value = projects.value.filter(row => row.id !== project.id);
    feedback.value = "Project deleted.";
    emit("projectDeleted", user.id);
  });
}

onMounted(search);
onUnmounted(() => lifetime.abort());
</script>

<template>
  <h2 class="h5" id="admin-users-dialog-title">Manage users</h2>
  <form v-if="!selectedUser" class="d-flex flex-wrap gap-2 align-items-end mb-3" @submit.prevent="search">
    <label class="flex-grow-1">Email address, Auth0 user ID or local account ID
      <input v-model="query" type="search" class="form-control" maxlength="254" />
    </label>
    <button type="submit" class="btn btn-primary" :disabled="busy">Search</button>
  </form>
  <p v-if="busy" role="status">Working…</p>
  <p v-if="error" class="text-danger" role="alert">{{ error }}</p>
  <p v-if="feedback" role="status">{{ feedback }}</p>
  <section v-if="selectedUser" aria-labelledby="admin-projects-heading" class="mb-3">
    <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
      <h3 id="admin-projects-heading" class="h6 mb-0 text-break">Projects for {{ selectedUser.email || selectedUser.subject || selectedUser.id }}</h3>
      <div class="d-flex flex-wrap gap-2">
        <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="busy" @click="showProjects(selectedUser)">Refresh</button>
        <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="busy" @click="backToUsers">Back to users</button>
      </div>
    </div>
    <p v-if="!busy && !error && !projects.length" class="text-body-secondary" role="status">This user has no projects.</p>
    <ul v-if="projects.length" class="list-group">
      <li v-for="project in projects" :key="project.id"
          class="list-group-item d-flex gap-2 flex-wrap justify-content-between align-items-center">
        <div class="text-break">
          <strong>{{ project.name }}</strong>
          <small v-if="project.updatedAt" class="d-block text-body-secondary">
            Last modified <time :datetime="project.updatedAt">{{ localDateTime.format(new Date(project.updatedAt)) }}</time>
          </small>
        </div>
        <button type="button" class="btn btn-sm btn-outline-danger" :disabled="busy"
                :aria-label="'Delete project ' + project.name" @click="deleteProject(selectedUser, project)">Delete</button>
      </li>
    </ul>
  </section>
  <template v-else>
    <p v-if="searched && !users.length && !busy" role="status">No users found.</p>
    <ul v-if="users.length" class="list-group mb-3">
      <li v-for="user in users" :key="user.id" class="list-group-item d-flex gap-2 flex-wrap justify-content-between align-items-center">
        <div class="text-break">
          <strong v-if="user.email || user.subject">{{ user.email || user.subject }}</strong>
          <small v-if="user.email && user.subject" class="d-block text-body-secondary">{{ user.subject }}</small>
          <small class="d-block text-body-secondary">{{ user.id }}</small>
        </div>
        <div class="d-flex gap-2 flex-wrap align-items-center">
          <button type="button" class="btn btn-sm btn-outline-primary" :disabled="busy"
                  :aria-label="'View projects for ' + (user.email || user.subject || user.id)" @click="showProjects(user)">View projects</button>
          <span v-if="user.deleted" class="text-body-secondary">Account deleted</span>
          <span v-else-if="user.revoked" class="text-body-secondary">Access revoked</span>
          <button v-else-if="user.canRevoke" type="button" class="btn btn-sm btn-outline-danger"
                  :aria-label="'Revoke access for ' + (user.email || user.subject)" :disabled="busy" @click="revoke(user)">Revoke access</button>
          <span v-else class="text-body-secondary">Administrator</span>
        </div>
      </li>
    </ul>
  </template>
  <div class="d-flex justify-content-end">
    <button type="button" class="btn btn-outline-secondary" @click="emit('close')">Close</button>
  </div>
</template>
