<script setup lang="ts">
import { $t } from '@/locales';

interface Props {
  title: string;
  saving: boolean;
  disabled?: boolean;
  confirmLabel?: string;
  width?: number;
}

withDefaults(defineProps<Props>(), { width: 480, confirmLabel: '' });
const show = defineModel<boolean>('show', { required: true });
const emit = defineEmits<{ save: [] }>();
</script>

<template>
  <NDrawer v-model:show="show" :width="width" class="max-w-full" :mask-closable="false" :close-on-esc="!saving">
    <NDrawerContent :native-scrollbar="false" :closable="!saving">
      <template #header>
        <div class="flex-y-center gap-10px">
          <icon-mdi-pencil-box-outline class="text-22px text-primary" />
          {{ title }}
        </div>
      </template>
      <slot />
      <template #footer>
        <NSpace justify="end">
          <NButton :disabled="saving" @click="show = false">{{ $t('common.cancel') }}</NButton>
          <NButton type="primary" :disabled="disabled" :loading="saving" @click="emit('save')">
            {{ confirmLabel || $t('common.confirm') }}
          </NButton>
        </NSpace>
      </template>
    </NDrawerContent>
  </NDrawer>
</template>
