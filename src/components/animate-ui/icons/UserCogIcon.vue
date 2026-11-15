<script>
export const animations = {
  default: {
    user: {
      initial: { y: 0 },
      animate: {
        y: [0, -1.5, 0],
        transition: { duration: 0.4, ease: 'easeInOut' },
      },
    },
    cog: {
      initial: {
        rotate: 0,
        transition: { type: 'spring', stiffness: 200, damping: 18 },
      },
      animate: {
        rotate: 45,
        transition: { type: 'spring', stiffness: 200, damping: 18 },
      },
    },
  },
}
</script>

<script setup>
import { IconWrapper } from '@animate-ui/vue/icons'
import { motion } from 'motion-v'

defineOptions({ name: 'UserCogIcon', inheritAttrs: false })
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
      <motion.g :variants="variants.user" initial="initial" :animate="controls">
        <path d="M2 21v-2a4 4 0 0 1 4-4h5" />
        <circle cx="9" cy="7" r="4" />
      </motion.g>
      <motion.g
        :variants="variants.cog"
        initial="initial"
        :animate="controls"
        style="transform-origin: 18px 15px"
      >
        <circle cx="18" cy="15" r="2.75" />
        <line x1="18" y1="10.8" x2="18" y2="12.2" />
        <line x1="18" y1="17.8" x2="18" y2="19.2" />
        <line x1="13.8" y1="15" x2="15.2" y2="15" />
        <line x1="20.8" y1="15" x2="22.2" y2="15" />
        <line x1="15" y1="12" x2="16" y2="13" />
        <line x1="20" y1="17" x2="21" y2="18" />
        <line x1="21" y1="12" x2="20" y2="13" />
        <line x1="16" y1="17" x2="15" y2="18" />
      </motion.g>
    </motion.svg>
  </IconWrapper>
</template>
