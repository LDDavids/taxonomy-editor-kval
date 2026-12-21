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
  action?: "copy" | "delete";
  actionError: string;
  actionFeedback: string;
}>();
const emit = defineEmits<{
  open: [event: MouseEvent];
  create: [];
  retry: [];
  copy: [project: ProjectSummary];
  remove: [project: ProjectSummary];
}>();

const localDateTime = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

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
          <button v-if="signedIn" type="button" class="btn btn-sm btn-primary" :disabled="saving || !!action" @click="emit('create')">
            New project
          </button>
        </div>
        <p v-if="action" class="small text-body-secondary" role="status">
          {{ action === "copy" ? "Loading project to copy…" : "Deleting project…" }}
        </p>
        <p v-if="actionError" class="small text-danger" role="alert">{{ actionError }}</p>
        <p v-if="actionFeedback" class="small text-body-secondary" role="status">{{ actionFeedback }}</p>
        <ul v-if="owned.length" class="list-group">
          <li v-for="project in owned" :key="project.id"
              class="list-group-item owned-project-row py-3 px-3">
            <div class="owned-project-title">
              <a class="fw-semibold link-body-emphasis" :href="projectUrl(project.id)" @click="emit('open', $event)">
                {{ project.name }}
              </a>
              <p class="small text-body-secondary mb-0">
                Last modified
                <time v-if="project.updatedAt" :datetime="project.updatedAt">{{ localDateTime.format(new Date(project.updatedAt)) }}</time>
                <span v-else>unavailable</span>
              </p>
            </div>
            <div class="d-flex flex-wrap gap-2" role="group" :aria-label="'Actions for ' + project.name">
              <a class="btn btn-sm btn-outline-primary" :href="projectUrl(project.id, true)" @click="emit('open', $event)">Edit</a>
              <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="saving || !!action"
                      @click="emit('copy', project)">Copy</button>
              <button type="button" class="btn btn-sm btn-outline-danger" :disabled="saving || !!action"
                      @click="emit('remove', project)">Delete</button>
            </div>
          </li>
        </ul>
        <div v-if="listError" class="project-list-state d-flex flex-wrap gap-2 align-items-center" :class="{ 'mt-3': owned.length }" role="status">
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
