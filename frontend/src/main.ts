import { createAuth0 } from "@auth0/auth0-vue";
import { createApp } from "vue";
import "bootstrap/dist/css/bootstrap.min.css";
import "./explorer.css";
import App from "./App.vue";

interface Auth0Config {
  domain: string;
  clientId: string;
  audience: string;
}

async function start() {
  let config: Auth0Config | null = null;
  let authStatus: "ready" | "unconfigured" | "unavailable" = "unconfigured";
  try {
    const response = await fetch(import.meta.env.BASE_URL + "api/auth/config", {
      signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) throw new Error("Could not load sign-in settings.");
    config = await response.json();
    if (config) authStatus = "ready";
  } catch {
    authStatus = "unavailable";
  }

  const app = createApp(App, { authStatus });
  if (config) {
    app.use(createAuth0({
      domain: config.domain,
      clientId: config.clientId,
      // Persist the session across reloads without a silent sign-in iframe.
      useRefreshTokens: true,
      useRefreshTokensFallback: false,
      cacheLocation: "localstorage",
      authorizationParams: {
        audience: config.audience,
        redirect_uri: window.location.origin + import.meta.env.BASE_URL
      }
    }));
  }
  app.mount("#app");
}

void start();
