<script setup lang="ts">
import type { GithubRef } from '@pulls.review/core/github'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import GithubDiff from '../../../../../views/GithubDiff.vue'

definePage({ name: 'github-compare', params: { query: { from: {}, commit: {} } } })

const route = useRoute()
const sourceRef = computed<GithubRef>(() => ({ kind: 'github-compare', owner: route.params.owner, repo: route.params.repo, ...route.params.range }))
</script>

<template>
  <GithubDiff :source-ref :from="route.params.from" :commit="route.params.commit" />
</template>
