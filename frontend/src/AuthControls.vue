<script setup lang="ts">
import { useAuth0 } from "@auth0/auth0-vue";
import { ref } from "vue";

defineProps<{ accountReady: boolean; accountError: string }>();
const emit = defineEmits<{ retry: []; signingOut: [] }>();
const { error, isAuthenticated, isLoading, loginWithRedirect, logout, user } = useAuth0();
const actionError = ref("");
const signingIn = ref(false);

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

async function signOut() {
  emit("signingOut");
  try {
    await logout({ logoutParams: { returnTo: window.location.origin + import.meta.env.BASE_URL } });
  } catch {
    actionError.value = "Could not sign out. Try again.";
    emit("retry");
  }
}
</script>

<template>
  <div class="d-flex flex-wrap gap-2 align-items-center" aria-label="Account">
    <span v-if="isLoading || (isAuthenticated && !accountReady && !accountError)" class="small text-muted" role="status">
      Opening account…
    </span>
    <template v-if="!isLoading && !isAuthenticated">
      <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="signingIn" @click="signIn()">Sign in</button>
      <button type="button" class="btn btn-sm btn-outline-primary" :disabled="signingIn" @click="signIn(true)">Sign up</button>
    </template>
    <template v-if="isAuthenticated">
      <span v-if="accountReady" class="small">{{ user?.name || user?.email || "Signed in" }}</span>
      <button v-if="accountError && !accountReady" type="button" class="btn btn-sm btn-outline-secondary" @click="emit('retry')">Retry</button>
      <button type="button" class="btn btn-sm btn-outline-secondary" @click="signOut">Sign out</button>
    </template>
    <span v-if="actionError || accountError || error" class="small text-danger" role="alert">
      {{ actionError || accountError || "Sign-in could not be completed." }}
    </span>
  </div>
</template>
