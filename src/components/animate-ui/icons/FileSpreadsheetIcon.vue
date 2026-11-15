<script>
export const animations = {
  default: {
    group: {
      initial: { y: 0 },
      animate: {
        y: [0, -1.5, 0],
        transition: { duration: 0.45, ease: 'easeInOut' },
      },
    },
    cell1: {
      initial: { pathLength: 1, opacity: 1 },
      animate: {
        pathLength: [0, 1],
        opacity: [0.3, 1],
        transition: { duration: 0.3, ease: 'easeOut', delay: 0.05 },
      },
    },
    cell2: {
      initial: { pathLength: 1, opacity: 1 },
      animate: {
        pathLength: [0, 1],
        opacity: [0.3, 1],
        transition: { duration: 0.3, ease: 'easeOut', delay: 0.12 },
      },
    },
    cell3: {
      initial: { pathLength: 1, opacity: 1 },
      animate: {
        pathLength: [0, 1],
        opacity: [0.3, 1],
        transition: { duration: 0.3, ease: 'easeOut', delay: 0.18 },
      },
    },
    cell4: {
      initial: { pathLength: 1, opacity: 1 },
      animate: {
        pathLength: [0, 1],
        opacity: [0.3, 1],
        transition: { duration: 0.3, ease: 'easeOut', delay: 0.24 },
      },
    },
  },
}
</script>

<script setup>
import { IconWrapper } from '@animate-ui/vue/icons'
import { motion } from 'motion-v'

defineOptions({ name: 'FileSpreadsheetIcon', inheritAttrs: false })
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
      <path
        d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"
      />
      <path d="M14 2v5a1 1 0 0 0 1 1h5" />
      <motion.path d="M8 13h2" :variants="variants.cell1" initial="initial" :animate="controls" />
      <motion.path d="M14 13h2" :variants="variants.cell2" initial="initial" :animate="controls" />
      <motion.path d="M8 17h2" :variants="variants.cell3" initial="initial" :animate="controls" />
      <motion.path d="M14 17h2" :variants="variants.cell4" initial="initial" :animate="controls" />
    </motion.svg>
  </IconWrapper>
</template>
