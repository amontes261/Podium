<template>
  <!-- "Show N replies" / "Collapse replies" above a comment's replies -->
  <div class="replies-toggle-row">
    <button type="button" class="replies-toggle" :aria-expanded="!collapsed" @click="$emit('toggle')">
      <Icon :name="collapsed ? 'heroicons:chevron-down' : 'heroicons:chevron-up'" class="replies-toggle-icon" aria-hidden="true" />
      <span>{{ collapsed ? `Show ${count} ${count === 1 ? 'reply' : 'replies'}` : 'Collapse replies' }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import type { ReplyNode } from '~/types/comment'

const props = defineProps<{
  replies: ReplyNode[] // The replies under the comment. Nested replies count too
  collapsed: boolean
}>()

defineEmits<{ toggle: [] }>()

const countNodes = (nodes: ReplyNode[]): number =>
  nodes.reduce((total, n) => total + 1 + countNodes(n.children), 0)
const count = computed(() => countNodes(props.replies))
</script>
