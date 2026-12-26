import { useAuth0 } from "@auth0/auth0-vue";
import { computed, onUnmounted, ref, shallowRef, watch } from "vue";
import { ProjectRequestError, readResponse, type AccountSession } from "./ownedProjects";

export function useAccount(enabled: boolean) {
  const auth = enabled ? useAuth0() : undefined;
  const account = shallowRef<AccountSession>();
  const accountError = ref("");
  const accountPending = ref(false);
  const accountLoading = computed(() => !!auth && (auth.isLoading.value ||
    accountPending.value || (auth.isAuthenticated.value && !account.value && !accountError.value)));
  let activeRequest: AbortController | undefined;

  async function loadAccount() {
    if (!auth?.isAuthenticated.value) return;
    activeRequest?.abort();
    const request = new AbortController();
    activeRequest = request;
    accountError.value = "";
    accountPending.value = true;
    try {
      const getToken = async () => {
        const token = await auth.getAccessTokenSilently();
        if (!token) throw new Error("No account access token.");
        return token;
      };
      const token = await getToken();
      const response = await fetch(import.meta.env.BASE_URL + "api/users/me", {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        signal: request.signal
      });
      const profile = await readResponse<{ id: string; isAdmin?: boolean }>(response);
      if (request.signal.aborted) return;
      account.value = { id: profile.id, isAdmin: profile.isAdmin === true, getToken };
    } catch (error) {
      if (!request.signal.aborted) {
        accountError.value = error instanceof ProjectRequestError && error.status === 403
          ? error.message : "Could not open your account.";
      }
    } finally {
      if (activeRequest === request) accountPending.value = false;
    }
  }

  function clearAccount() {
    activeRequest?.abort();
    account.value = undefined;
    accountError.value = "";
    accountPending.value = false;
  }

  if (auth) watch(() => auth.isAuthenticated.value ? auth.user.value?.sub : undefined, subject => {
    clearAccount();
    if (subject) void loadAccount();
  }, { immediate: true, flush: "sync" });

  onUnmounted(() => activeRequest?.abort());
  return { account, accountError, accountLoading, loadAccount, clearAccount };
}
