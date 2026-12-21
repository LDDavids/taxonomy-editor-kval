<script setup lang="ts">
import addIcon from "../../icons/plus.svg";
import editIcon from "../../icons/edit.svg";
import viewIcon from "../../icons/view.svg";

defineProps<{ canEdit: boolean; isOwned: boolean; publicationExample: boolean }>();
const emit = defineEmits<{ close: [] }>();
</script>

<template>
  <header class="color-legend-dialog-header">
    <h2 id="info-dialog-title" class="h6 mb-0">Info</h2>
    <button type="button" class="btn-close" aria-label="Close" @click="emit('close')"></button>
  </header>

  <div class="color-legend-dialog-body">
    <p class="mb-0">Select items in one column to trace up to three links. OR matches any selected item. AND matches all selected items. A result column can use its own mode for the active selection column.</p>

    <section class="info-section">
      <h3 class="info-section-title">Colors</h3>
      <div class="color-legend-item">
        <strong class="color-legend-label side-many">Green edge</strong>
        <span>The number of direct links to a column on this side reaches that pair’s threshold. The default is one.</span>
      </div>
      <div class="color-legend-item">
        <strong class="color-legend-label side-one">Orange edge</strong>
        <span>A link exists on this side and no column pair meets its threshold. This includes links inferred through the hierarchy.</span>
      </div>
      <div class="color-legend-item">
        <strong class="color-legend-label side-none">Red edge</strong>
        <span>No links to any configured column on this side.</span>
      </div>
      <div v-if="publicationExample" class="color-legend-item">
        <strong class="color-legend-label bg-none">Red background</strong>
        <span>A requirement or solution feature with no links on its configured side.</span>
      </div>
      <div class="color-legend-item">
        <strong class="color-legend-label parent-node">Black edge</strong>
        <span>An item with child items.</span>
      </div>
      <div class="color-legend-item">
        <strong class="color-legend-label active">Blue background</strong>
        <span>A selected item, one of its descendants, or an item reached through explicit links.</span>
      </div>
      <div class="color-legend-item">
        <strong class="color-legend-label weak-link">Light blue background</strong>
        <span>An item shown for context, such as a parent of a match.</span>
      </div>
      <div class="color-legend-item">
        <strong class="color-legend-label hierarchy-weak-link">Pale yellow background</strong>
        <span>A weak match inferred through a parent or descendant.
          <template v-if="publicationExample"> In Publications, it can also mark weak coverage for requirements and solution features.</template>
        </span>
      </div>
    </section>

    <section class="info-section">
      <h3 class="info-section-title">Buttons</h3>
      <dl class="info-controls mb-0">
        <dt>Show all / Show related</dt><dd>Keep all rows visible or show matches and their context.</dd>
        <dt>Clear selection</dt><dd>Clear the selected items and their highlights.</dd>
        <dt>Sort / ↑ ↓</dt><dd>Choose a sort field and change its direction in columns that allow sorting.</dd>
        <dt><img :src="viewIcon" class="view-icon" alt=""> View item</dt><dd>Open the item’s details and links.</dd>
        <template v-if="canEdit">
          <dt>View / Edit</dt><dd>Switch between exploring and editing the project.</dd>
          <dt><img :src="addIcon" class="add-icon" alt=""> Add</dt><dd>Add an item from the column header or a child from an item row.</dd>
          <dt><img :src="editIcon" class="edit-icon" alt=""> Edit item</dt><dd>Change the item and its links.</dd>
          <dt>Reset widths</dt><dd>Restore the original widths after dragging a column edge.</dd>
        </template>
        <template v-if="isOwned">
          <dt>Project settings</dt><dd>Configure columns, fields and allowed links.</dd>
          <dt>Share project</dt><dd>View, create, replace or revoke a guest link.</dd>
        </template>
      </dl>
    </section>

    <section class="info-section">
      <h3 class="info-section-title">Shortcuts</h3>
      <div class="shortcut-groups">
        <div class="shortcut-group">
          <h4 class="shortcut-group-title">Filtering modes</h4>
          <div class="shortcut-list">
            <div class="shortcut-pair">
              <span><kbd>A</kbd> OR mode</span>
              <span><kbd>S</kbd> AND mode</span>
            </div>
            <div class="shortcut-pair">
              <span><kbd>F</kbd> Show all</span>
              <span><kbd>G</kbd> Show related</span>
            </div>
            <span><kbd>R</kbd> Clear selection</span>
          </div>
        </div>

        <div v-if="canEdit" class="shortcut-group">
          <h4 class="shortcut-group-title">Editing modes</h4>
          <div class="shortcut-list">
            <div class="shortcut-pair">
              <span><kbd>W</kbd> View</span>
              <span><kbd>E</kbd> Edit</span>
            </div>
          </div>
        </div>

        <div class="shortcut-group">
          <h4 class="shortcut-group-title">Help</h4>
          <div class="shortcut-list">
            <span><kbd>I</kbd> Open Info</span>
            <span><kbd>Esc</kbd> Close Info</span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
