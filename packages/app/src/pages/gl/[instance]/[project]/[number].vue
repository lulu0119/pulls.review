<script setup lang="ts">
import type { GitlabRef } from '@pulls.review/core/gitlab'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import GitlabDiff from '../../../../views/GitlabDiff.vue'

definePage({
  name: 'gitlab-mr',
  params: { path: { number: 'int' }, query: { commit: {} } },
})

const route = useRoute()
const sourceRef = computed<GitlabRef>(() => ({
  kind: 'gitlab-mr',
  instance: route.params.instance,
  project: route.params.project,
  number: String(route.params.number),
}))
</script>

<template>
  <GitlabDiff :source-ref :commit="route.params.commit" />
</template>
