<script>
export const animations = {
  default: {
    group: {
      initial: { rotate: 0, scale: 1 },
      animate: {
        rotate: [0, -6, 6, -3, 0],
        scale: [1, 1.04, 1],
        transition: { duration: 0.5, ease: 'easeInOut' },
      },
    },
    mark: {
      initial: { y: 0, opacity: 1 },
      animate: {
        y: [0, -1, 0],
        opacity: [1, 0.5, 1],
        transition: { duration: 0.45, ease: 'easeInOut' },
      },
    },
  },
}
</script>

<script setup>
import { IconWrapper } from '@animate-ui/vue/icons'
import { motion } from 'motion-v'

defineOptions({ name: 'ShieldAlertIcon', inheritAttrs: false })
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
        d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
      />
      <motion.path d="M12 8v4" :variants="variants.mark" initial="initial" :animate="controls" />
      <motion.path d="M12 16h.01" :variants="variants.mark" initial="initial" :animate="controls" />
    </motion.svg>
  </IconWrapper>
</template>
