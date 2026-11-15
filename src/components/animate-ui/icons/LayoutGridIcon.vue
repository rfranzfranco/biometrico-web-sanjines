<script>
export const animations = {
  default: {
    rect1: {
      initial: { scale: 1, x: 0, y: 0 },
      animate: {
        scale: [1, 0.85, 1],
        x: [0, -0.5, 0],
        y: [0, -0.5, 0],
        transition: { duration: 0.4, ease: 'easeInOut' },
      },
    },
    rect2: {
      initial: { scale: 1, x: 0, y: 0 },
      animate: {
        scale: [1, 0.85, 1],
        x: [0, 0.5, 0],
        y: [0, -0.5, 0],
        transition: { duration: 0.4, ease: 'easeInOut', delay: 0.06 },
      },
    },
    rect3: {
      initial: { scale: 1, x: 0, y: 0 },
      animate: {
        scale: [1, 0.85, 1],
        x: [0, 0.5, 0],
        y: [0, 0.5, 0],
        transition: { duration: 0.4, ease: 'easeInOut', delay: 0.12 },
      },
    },
    rect4: {
      initial: { scale: 1, x: 0, y: 0 },
      animate: {
        scale: [1, 0.85, 1],
        x: [0, -0.5, 0],
        y: [0, 0.5, 0],
        transition: { duration: 0.4, ease: 'easeInOut', delay: 0.18 },
      },
    },
  },
}
</script>

<script setup>
import { IconWrapper } from '@animate-ui/vue/icons'
import { motion } from 'motion-v'

defineOptions({ name: 'LayoutGridIcon', inheritAttrs: false })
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
      <motion.rect
        width="7"
        height="7"
        x="3"
        y="3"
        rx="1"
        :variants="variants.rect1"
        initial="initial"
        :animate="controls"
      />
      <motion.rect
        width="7"
        height="7"
        x="14"
        y="3"
        rx="1"
        :variants="variants.rect2"
        initial="initial"
        :animate="controls"
      />
      <motion.rect
        width="7"
        height="7"
        x="14"
        y="14"
        rx="1"
        :variants="variants.rect3"
        initial="initial"
        :animate="controls"
      />
      <motion.rect
        width="7"
        height="7"
        x="3"
        y="14"
        rx="1"
        :variants="variants.rect4"
        initial="initial"
        :animate="controls"
      />
    </motion.svg>
  </IconWrapper>
</template>
