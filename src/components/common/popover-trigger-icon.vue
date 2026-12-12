<script setup lang="ts">
import ButtonIcon from '@/components/custom/button-icon.vue';

defineOptions({
  name: 'PopoverTriggerIcon'
});

interface Props {
  /** Iconify icon name */
  icon: string;
  /** Tooltip content */
  tooltipContent?: string;
  disabled?: boolean;
}

defineProps<Props>();
</script>

<template>
  <!-- naive-ui locates popover triggers with a directive, which needs a single element root -->
  <span class="inline-flex">
    <ButtonIcon :icon="icon" :tooltip-content="tooltipContent" :disabled="disabled" />
  </span>
</template>
