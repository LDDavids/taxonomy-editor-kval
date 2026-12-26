<script setup lang="ts">
import { useAuth0 } from "@auth0/auth0-vue";
import { ref } from "vue";
import { ProjectRequestError, readResponse, type AccountSession } from "./ownedProjects";

const props = defineProps<{ account?: AccountSession; accountError: string; accountLoading: boolean }>();
const emit = defineEmits<{ retry: []; signingOut: []; manageUsers: [] }>();
const { error, isAuthenticated, isLoading, loginWithRedirect, logout, user } = useAuth0();
const actionError = ref("");
const signingIn = ref(false);
const working = ref(false);
const menu = ref<HTMLDetailsElement>();

function closeMenu(restoreFocus = false) {
  if (!menu.value?.open) return;
  menu.value.open = false;
  if (restoreFocus) menu.value.querySelector("summary")?.focus();
}

function closeMenuOnFocusExit(event: FocusEvent) {
  if (!(event.relatedTarget instanceof Node) || !menu.value?.contains(event.relatedTarget)) closeMenu();
}

async function signIn(signUp = false) {
  signingIn.value = true;
  actionError.value = "";
  try {
    const route = new URLSearchParams(location.search);
    const target = new URL(import.meta.env.BASE_URL, location.origin);
    for (const key of ["project", "item", "edit"]) {
      const value = route.get(key);
      if (value) target.searchParams.set(key, value);
    }
    await loginWithRedirect({
      appState: { target: target.pathname + target.search },
      authorizationParams: signUp ? { screen_hint: "signup" } : undefined
    });
  } catch {
    actionError.value = "Could not open Auth0. Try again.";
  } finally {
    signingIn.value = false;
  }
}

async function signOut(accountDeleted = false) {
  closeMenu(true);
  working.value = true;
  actionError.value = "";
  emit("signingOut");
  try {
    await logout({ logoutParams: { returnTo: window.location.origin + import.meta.env.BASE_URL } });
  } catch {
    actionError.value = accountDeleted
      ? "Account deleted. Could not end your Auth0 session. Try signing out again."
      : "Could not sign out. Try again.";
    if (!accountDeleted) emit("retry");
  } finally {
    working.value = false;
  }
}

async function deleteAccount() {
  const account = props.account;
  if (!account || working.value || !window.confirm(
    "Permanently delete your Project Explorer account? You will lose access to your projects and their viewing links will stop working. Your project records and Auth0 login will be kept."
  )) return;
  closeMenu(true);
  working.value = true;
  actionError.value = "";
  try {
    const token = await account.getToken();
    const response = await fetch(import.meta.env.BASE_URL + "api/users/me", {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) await readResponse(response);
  } catch (failure) {
    actionError.value = failure instanceof ProjectRequestError && failure.status === 503
      ? failure.message : "Could not confirm account deletion. Try again.";
    working.value = false;
    return;
  }
  await signOut(true);
}
</script>

<template>
  <div class="d-flex flex-wrap gap-2 align-items-center justify-content-end" aria-label="Account">
    <span v-if="accountLoading" class="small text-muted" role="status">
      Opening account…
    </span>
    <template v-if="!isLoading && !isAuthenticated">
      <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="signingIn" @click="signIn()">Sign in</button>
      <button type="button" class="btn btn-sm btn-outline-primary" :disabled="signingIn" @click="signIn(true)">Sign up</button>
    </template>
    <template v-if="isAuthenticated">
      <details v-if="account" ref="menu" class="account-menu position-relative"
               @focusout="closeMenuOnFocusExit" @keydown.esc.stop="closeMenu(true)">
        <summary class="btn btn-sm btn-outline-secondary dropdown-toggle d-inline-flex align-items-center gap-1">
          <span class="account-name text-truncate">{{ user?.name || user?.email || "Account" }}</span>
        </summary>
        <div class="dropdown-menu show">
          <button v-if="account.isAdmin" type="button" class="dropdown-item" :disabled="working" aria-haspopup="dialog"
                  @click="closeMenu(true); emit('manageUsers')">Manage users</button>
          <button type="button" class="dropdown-item" :disabled="working" @click="signOut()">Sign out</button>
          <button type="button" class="dropdown-item text-danger" :disabled="working" @click="deleteAccount">Delete account</button>
        </div>
      </details>
      <template v-else>
        <button v-if="accountError && !accountLoading" type="button" class="btn btn-sm btn-outline-secondary"
                @click="emit('retry')">Retry</button>
        <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="working" @click="signOut()">Sign out</button>
      </template>
    </template>
    <span v-if="actionError || accountError || error" class="small text-danger" role="alert">
      {{ actionError || accountError || "Sign-in could not be completed." }}
    </span>
  </div>
</template>

<style scoped>
.account-name { max-width: min(36vw, 14rem); }
.account-menu summary::-webkit-details-marker { display: none; }
.account-menu .dropdown-menu { inset-inline-end: 0; }
</style>
