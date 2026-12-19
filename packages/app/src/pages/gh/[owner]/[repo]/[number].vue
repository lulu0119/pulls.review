<script setup lang="ts">
import type { GithubRef } from '@pulls.review/core/github'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import GithubDiff from '../../../../views/GithubDiff.vue'

definePage({
  name: 'github-pr',
  params: { path: { number: 'int' }, query: { from: {}, commit: {} } },
})

const route = useRoute()
const sourceRef = computed<GithubRef>(() => ({ kind: 'github-pr', owner: route.params.owner, repo: route.params.repo, number: String(route.params.number) }))
</script>

<template>
  <GithubDiff :source-ref :from="route.params.from" :commit="route.params.commit" />
</template>
