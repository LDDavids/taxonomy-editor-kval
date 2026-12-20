<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { ProjectRequestError, readResponse, type AccountSession } from "./ownedProjects";

interface ManagedUser {
  id: string;
  subject: string;
  revoked: boolean;
  canRevoke: boolean;
}

const props = defineProps<{ account: AccountSession }>();
const emit = defineEmits<{ close: [] }>();
const users = ref<ManagedUser[]>([]);
const query = ref("");
const busy = ref(false);
const error = ref("");
const feedback = ref("");
const searched = ref(false);
const lifetime = new AbortController();
const endpoint = import.meta.env.BASE_URL + "api/admin/users";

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
    `Revoke access for ${user.subject}? Their projects and Auth0 account will be kept. Their viewing links will stop working.`
  )) return;
  return run(async () => {
    const response = await request("/" + encodeURIComponent(user.id), "DELETE");
    if (!response.ok) await readResponse(response);
    users.value = users.value.map(row => row.id === user.id ? { ...row, revoked: true, canRevoke: false } : row);
    feedback.value = "User access revoked.";
  });
}

onMounted(search);
onUnmounted(() => lifetime.abort());
</script>

<template>
  <h2 class="h5" id="admin-users-dialog-title">Manage users</h2>
  <form class="d-flex flex-wrap gap-2 align-items-end mb-3" @submit.prevent="search">
    <label class="flex-grow-1">Auth0 user ID or local account ID
      <input v-model="query" type="search" class="form-control" maxlength="128" />
    </label>
    <button type="submit" class="btn btn-primary" :disabled="busy">Search</button>
  </form>
  <p v-if="busy" role="status">Working…</p>
  <p v-if="error" class="text-danger" role="alert">{{ error }}</p>
  <p v-if="feedback" role="status">{{ feedback }}</p>
  <p v-if="searched && !users.length && !busy" role="status">No users found.</p>
  <ul v-if="users.length" class="list-group mb-3">
    <li v-for="user in users" :key="user.id" class="list-group-item d-flex gap-2 flex-wrap justify-content-between align-items-center">
      <div class="text-break">
        <strong>{{ user.subject }}</strong>
        <small class="d-block text-body-secondary">{{ user.id }}</small>
      </div>
      <span v-if="user.revoked" class="text-body-secondary">Access revoked</span>
      <button v-else-if="user.canRevoke" type="button" class="btn btn-sm btn-outline-danger"
              :aria-label="'Revoke access for ' + user.subject" :disabled="busy" @click="revoke(user)">Revoke access</button>
      <span v-else class="text-body-secondary">Administrator</span>
    </li>
  </ul>
  <div class="d-flex justify-content-end">
    <button type="button" class="btn btn-outline-secondary" @click="emit('close')">Close</button>
  </div>
</template>
