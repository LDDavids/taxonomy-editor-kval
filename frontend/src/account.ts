import { useAuth0 } from "@auth0/auth0-vue";
import { computed, onUnmounted, ref, shallowRef, watch } from "vue";
import type { AccountSession } from "./ownedProjects";

export function useAccount(enabled: boolean) {
  const auth = enabled ? useAuth0() : undefined;
  const account = shallowRef<AccountSession>();
  const accountError = ref("");
  const accountLoading = computed(() => !!auth && (auth.isLoading.value ||
    (auth.isAuthenticated.value && !account.value && !accountError.value)));
  let activeRequest: AbortController | undefined;

  async function loadAccount() {
    if (!auth?.isAuthenticated.value) return;
    activeRequest?.abort();
    const request = new AbortController();
    activeRequest = request;
    accountError.value = "";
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
      if (response.status === 403) {
        if (!request.signal.aborted) accountError.value = "Your access to this tool has been revoked.";
        return;
      }
      if (!response.ok) throw new Error("Could not open the account.");
      const { id, isAdmin } = await response.json();
      if (!request.signal.aborted) account.value = { id, isAdmin: isAdmin === true, getToken };
    } catch {
      if (!request.signal.aborted) accountError.value = "Could not open your account.";
    }
  }

  function clearAccount() {
    activeRequest?.abort();
    account.value = undefined;
    accountError.value = "";
  }

  if (auth) watch(() => auth.isAuthenticated.value ? auth.user.value?.sub : undefined, subject => {
    clearAccount();
    if (subject) void loadAccount();
  }, { immediate: true, flush: "sync" });

  onUnmounted(() => activeRequest?.abort());
  return { account, accountError, accountLoading, loadAccount, clearAccount };
}
