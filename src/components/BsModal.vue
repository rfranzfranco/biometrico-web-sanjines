<script setup>
// Modal Bootstrap 5 teletransportado a body; no apilar dos instancias simultáneas (comparten z-index y Escape).
import { computed, watch, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  modelValue: {
    type: [Boolean, Object, Number, String],
    default: false,
  },
  size: {
    type: String,
    default: '',
  },
  contentClass: {
    type: String,
    default: 'rounded-4 border-0 shadow-lg',
  },
})

const emit = defineEmits(['update:modelValue'])

const isOpen = computed(() => Boolean(props.modelValue))

const dialogSizeClass = computed(() => {
  if (props.size === 'sm') return 'modal-sm'
  if (props.size === 'lg') return 'modal-lg'
  if (props.size === 'xl') return 'modal-xl'
  return ''
})

function close() {
  emit('update:modelValue', false)
}

function onKeyDown(event) {
  if (event.key === 'Escape' && isOpen.value) {
    close()
  }
}

watch(
  isOpen,
  (abierto) => {
    if (typeof document === 'undefined') return
    if (abierto) {
      document.body.classList.add('modal-open')
      document.body.style.overflow = 'hidden'
    } else {
      const otrosAbiertos = document.querySelectorAll('.modal.show').length > 1
      if (!otrosAbiertos) {
        document.body.classList.remove('modal-open')
        document.body.style.overflow = ''
      }
    }
  },
  { immediate: true },
)

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
  if (typeof document !== 'undefined') {
    const otrosAbiertos = document.querySelectorAll('.modal.show').length > 1
    if (!otrosAbiertos) {
      document.body.classList.remove('modal-open')
      document.body.style.overflow = ''
    }
  }
})
</script>

<template>
  <Teleport to="body">
    <template v-if="isOpen">
      <div
        class="modal fade show d-block"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        style="z-index: 1055"
        @click.self="close"
      >
        <div
          class="modal-dialog modal-dialog-centered modal-dialog-scrollable"
          :class="dialogSizeClass"
        >
          <div class="modal-content bg-body" :class="contentClass">
            <slot />
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show" style="z-index: 1050" @click="close"></div>
    </template>
  </Teleport>
</template>
