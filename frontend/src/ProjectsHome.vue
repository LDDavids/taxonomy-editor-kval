<script setup lang="ts">
import { computed } from "vue";
import type { ProjectSummary } from "./ownedProjects";
import { projectUrl } from "./projectNavigation";

type ProjectEntry = ProjectSummary & { description?: string };

const props = defineProps<{
  owned: ProjectSummary[];
  examples: ProjectEntry[];
  browserProjects: ProjectSummary[];
  signedIn: boolean;
  loading: boolean;
  canSignIn: boolean;
  listError: string;
  browserError: string;
  saving: boolean;
}>();
const emit = defineEmits<{ open: [event: MouseEvent]; create: []; retry: [] }>();

const otherGroups = computed<{ title: string; id: string; projects: ProjectEntry[] }[]>(() => [
  { title: "Examples", id: "examples", projects: props.examples },
  { title: "Saved in this browser", id: "browser-projects", projects: props.browserProjects }
].filter(group => group.projects.length > 0));
</script>

<template>
  <main class="projects-home">
    <header class="projects-home-bar">
      <div class="projects-home-width d-flex flex-wrap gap-3 justify-content-between align-items-center">
        <h1 class="h3 mb-0" tabindex="-1">Project Explorer</h1>
        <nav class="d-flex flex-wrap gap-2 align-items-center" aria-label="Site">
          <a class="btn btn-sm btn-outline-secondary" href="/Classic/">Classic explorer</a>
          <slot name="account" />
        </nav>
      </div>
    </header>

    <div class="projects-home-width projects-home-content">
      <section aria-labelledby="my-projects">
        <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
          <h2 id="my-projects" class="h5 mb-0">My Projects</h2>
          <button v-if="signedIn" type="button" class="btn btn-sm btn-primary" :disabled="saving" @click="emit('create')">
            New project
          </button>
        </div>
        <ul v-if="owned.length" class="project-card-list">
          <li v-for="project in owned" :key="project.id">
            <a class="project-card" :href="projectUrl(project.id)" @click="emit('open', $event)">
              <span class="project-card-title">{{ project.name }}</span><span class="project-card-arrow" aria-hidden="true">→</span>
            </a>
          </li>
        </ul>
        <div v-if="listError" class="project-list-state d-flex flex-wrap gap-2 align-items-center" role="status">
          {{ listError }}
          <button type="button" class="btn btn-sm btn-outline-secondary" @click="emit('retry')">Retry</button>
        </div>
        <p v-else-if="!owned.length" class="project-list-state mb-0" role="status">
          {{ loading ? "Loading your projects…" : signedIn ? "You don’t have any projects yet."
            : canSignIn ? "Sign in to see your projects." : "Sign-in is unavailable." }}
        </p>
      </section>

      <section v-for="group in otherGroups" :key="group.id" :aria-labelledby="group.id">
        <h2 :id="group.id" class="h5 mb-3">{{ group.title }}</h2>
        <ul class="project-card-list">
          <li v-for="project in group.projects" :key="project.id">
            <a class="project-card" :href="projectUrl(project.id)" @click="emit('open', $event)">
              <span>
                <span class="project-card-title">{{ project.name }}</span>
                <span v-if="project.description" class="project-card-description">{{ project.description }}</span>
              </span>
              <span class="project-card-arrow" aria-hidden="true">→</span>
            </a>
          </li>
        </ul>
      </section>
      <p v-if="browserError" class="mb-0 text-body-secondary" role="status">{{ browserError }}</p>
    </div>
  </main>
</template>
