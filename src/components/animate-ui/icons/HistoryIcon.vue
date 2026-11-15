<script>
export const animations = {
  default: {
    ring: {
      initial: { rotate: 0, transformOrigin: '12px 12px' },
      animate: {
        rotate: [0, -35, 0],
        transformOrigin: '12px 12px',
        transition: { type: 'spring', stiffness: 180, damping: 16 },
      },
    },
    hand: {
      initial: { rotate: 0, transformOrigin: '12px 12px' },
      animate: {
        rotate: [0, -25, 0],
        transformOrigin: '12px 12px',
        transition: { duration: 0.5, ease: 'easeInOut' },
      },
    },
  },
}
</script>

<script setup>
import { IconWrapper } from '@animate-ui/vue/icons'
import { motion } from 'motion-v'

defineOptions({ name: 'HistoryIcon', inheritAttrs: false })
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
      <motion.g :variants="variants.ring" initial="initial" :animate="controls">
        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
        <path d="M3 3v5h5" />
      </motion.g>
      <motion.path
        d="M12 7v5l4 2"
        :variants="variants.hand"
        initial="initial"
        :animate="controls"
      />
    </motion.svg>
  </IconWrapper>
</template>
