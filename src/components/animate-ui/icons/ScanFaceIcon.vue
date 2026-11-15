<script>
export const animations = {
  default: {
    frame: {
      initial: { scale: 1 },
      animate: {
        scale: [1, 1.08, 1],
        transition: { duration: 0.45, ease: 'easeInOut' },
      },
    },
    face: {
      initial: { scale: 1 },
      animate: {
        scale: [1, 0.92, 1],
        transition: { duration: 0.45, ease: 'easeInOut' },
      },
    },
  },
}
</script>

<script setup>
import { IconWrapper } from '@animate-ui/vue/icons'
import { motion } from 'motion-v'

defineOptions({ name: 'ScanFaceIcon', inheritAttrs: false })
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
      v-bind="attrs"
    >
      <motion.g :variants="variants.frame" initial="initial" :animate="controls">
        <path d="M3 7V5a2 2 0 0 1 2-2h2" />
        <path d="M17 3h2a2 2 0 0 1 2 2v2" />
        <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
        <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
      </motion.g>
      <motion.g :variants="variants.face" initial="initial" :animate="controls">
        <path d="M8 14s1.5 2 4 2 4-2 4-2" />
        <path d="M9 9h.01" />
        <path d="M15 9h.01" />
      </motion.g>
    </motion.svg>
  </IconWrapper>
</template>
