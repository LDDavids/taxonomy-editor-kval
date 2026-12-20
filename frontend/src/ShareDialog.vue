<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import {
  createViewingLink, ProjectRequestError, readShareStatus, revokeViewingLink, type AccountSession
} from "./ownedProjects";
import { sharedProjectUrl } from "./projectNavigation";

const props = defineProps<{ account: AccountSession; projectId: string }>();
const emit = defineEmits<{ close: [] }>();
const active = ref<boolean>();
const busy = ref(false);
const error = ref("");
const feedback = ref("");
const viewingLink = ref("");
const linkField = ref<HTMLInputElement>();
const lifetime = new AbortController();

async function run(action: (signal: AbortSignal) => Promise<void>) {
  if (busy.value) return;
  busy.value = true;
  error.value = "";
  feedback.value = "";
  const signal = AbortSignal.any([lifetime.signal, AbortSignal.timeout(20000)]);
  try {
    await action(signal);
  } catch (failure) {
    if (!lifetime.signal.aborted) {
      error.value = failure instanceof ProjectRequestError ? failure.message : "Could not update the viewing link. Try again.";
    }
  } finally {
    busy.value = false;
  }
}

function showLink(token?: string) {
  viewingLink.value = token ? new URL(sharedProjectUrl({ projectId: props.projectId, token }), location.origin).href : "";
}

function refresh() {
  return run(async signal => {
    const status = await readShareStatus(props.account, props.projectId, signal);
    active.value = status.active;
    showLink(status.token);
  });
}

function create() {
  return run(async signal => {
    const { token } = await createViewingLink(props.account, props.projectId, signal);
    showLink(token);
    active.value = true;
  });
}

function revoke() {
  return run(async signal => {
    await revokeViewingLink(props.account, props.projectId, signal);
    viewingLink.value = "";
    active.value = false;
    feedback.value = "Viewing link revoked.";
  });
}

async function copy() {
  try {
    await navigator.clipboard.writeText(viewingLink.value);
    feedback.value = "Viewing link copied.";
  } catch {
    linkField.value?.focus();
    linkField.value?.select();
    feedback.value = "Copy the selected link.";
  }
}

onMounted(refresh);
onUnmounted(() => lifetime.abort());
</script>

<template>
  <h2 class="h5" id="share-dialog-title">Share project</h2>
  <p>Anyone with the viewing link can open the project and explore item connections.</p>
  <p v-if="busy" class="small text-body-secondary" role="status">Updating sharing…</p>
  <p v-if="error" class="small text-danger" role="alert">{{ error }}</p>
  <div v-if="viewingLink" class="mb-3">
    <label class="form-label d-block">Viewing link
      <input ref="linkField" :value="viewingLink" readonly class="form-control">
    </label>
    <button type="button" class="btn btn-sm btn-primary" :disabled="busy" @click="copy">Copy link</button>
  </div>
  <p v-else-if="active" class="small text-body-secondary">
    A viewing link is active. Replace it to get a new copyable address and invalidate the previous link.
  </p>
  <p v-if="feedback" class="small mb-2" role="status">{{ feedback }}</p>
  <div class="d-flex flex-wrap justify-content-end gap-2">
    <button v-if="active === undefined && error" type="button" class="btn btn-outline-secondary" :disabled="busy" @click="refresh">Retry</button>
    <button v-if="active !== undefined" type="button" class="btn btn-outline-primary" :disabled="busy" @click="create">
      {{ active ? "Replace viewing link" : "Create viewing link" }}
    </button>
    <button v-if="active" type="button" class="btn btn-outline-danger" :disabled="busy" @click="revoke">Revoke link</button>
    <button type="button" class="btn btn-outline-secondary" @click="emit('close')">Close</button>
  </div>
</template>
