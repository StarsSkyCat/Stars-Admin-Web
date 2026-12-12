<script setup lang="ts">
import type { PopoverPlacement } from 'naive-ui';
import { $t } from '@/locales';

defineOptions({ name: 'ThemeSchemaSwitch' });

interface Props {
  /** Theme schema */
  themeSchema: UnionKey.ThemeScheme;
  /** Show tooltip */
  showTooltip?: boolean;
  /** Tooltip placement */
  tooltipPlacement?: PopoverPlacement;
}

withDefaults(defineProps<Props>(), {
  showTooltip: true,
  tooltipPlacement: 'bottom'
});

interface Emits {
  (e: 'switch'): void;
}

const emit = defineEmits<Emits>();

function handleSwitch() {
  emit('switch');
}
</script>

<template>
  <ButtonIcon
    :aria-label="$t('icon.themeSchema')"
    :tooltip-content="showTooltip ? $t('icon.themeSchema') : ''"
    :tooltip-placement="tooltipPlacement"
    @click="handleSwitch"
  >
    <icon-mdi-white-balance-sunny v-if="themeSchema === 'light'" />
    <icon-mdi-weather-night v-else-if="themeSchema === 'dark'" />
    <icon-mdi-theme-light-dark v-else />
  </ButtonIcon>
</template>
