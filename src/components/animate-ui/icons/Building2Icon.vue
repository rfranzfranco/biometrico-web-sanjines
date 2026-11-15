<script>
export const animations = {
  default: {
    group: {
      initial: { scale: 1, y: 0 },
      animate: {
        scale: [1, 0.96, 1.03, 1],
        y: [0, -1, 0],
        transition: { duration: 0.5, ease: 'easeInOut' },
      },
    },
    bar1: {
      initial: { opacity: 1, scaleX: 1 },
      animate: {
        opacity: [0.4, 1],
        scaleX: [0.5, 1],
        transition: { duration: 0.35, ease: 'easeOut', delay: 0.08 },
      },
    },
    bar2: {
      initial: { opacity: 1, scaleX: 1 },
      animate: {
        opacity: [0.4, 1],
        scaleX: [0.5, 1],
        transition: { duration: 0.35, ease: 'easeOut', delay: 0.16 },
      },
    },
  },
}
</script>

<script setup>
import { IconWrapper } from '@animate-ui/vue/icons'
import { motion } from 'motion-v'

defineOptions({ name: 'Building2Icon', inheritAttrs: false })
</script>

<template>
  <IconWrapper
    v-slot="{ variants, controls, size, attrs }"
    :animations="animations"
    v-bind="$attrs"
  >
    <motion.svg
      :width="size"
      :height="size"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      :stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      :variants="variants.group"
      initial="initial"
      :animate="controls"
      v-bind="attrs"
    >
      <motion.path d="M10 12h4" :variants="variants.bar1" initial="initial" :animate="controls" />
      <motion.path d="M10 8h4" :variants="variants.bar2" initial="initial" :animate="controls" />
      <path d="M14 21v-3a2 2 0 0 0-4 0v3" />
      <path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2" />
      <path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />
    </motion.svg>
  </IconWrapper>
</template>
