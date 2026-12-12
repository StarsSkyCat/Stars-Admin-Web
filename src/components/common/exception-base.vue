<script setup lang="ts">
import { computed } from 'vue';
import { $t } from '@/locales';
import { useRouterPush } from '@/hooks/common/router';

defineOptions({ name: 'ExceptionBase' });

type ExceptionType = '403' | '404' | '500';

interface Props {
  /**
   * Exception type
   *
   * - 403: no permission
   * - 404: not found
   * - 500: service error
   */
  type: ExceptionType;
}

const props = defineProps<Props>();

const { routerPushByKey } = useRouterPush();

const iconMap: Record<ExceptionType, string> = {
  '403': 'no-permission',
  '404': 'not-found',
  '500': 'service-error'
};

const icon = computed(() => iconMap[props.type]);
</script>

<template>
  <main class="min-h-full flex-col-center gap-24px px-24px py-40px text-center">
    <SvgIcon :local-icon="icon" class="text-[min(76vw,38vh,360px)] text-primary" />
    <h1 class="flex-y-center gap-12px text-22px font-600">
      <span class="text-primary">{{ type }}</span>
      {{ $t(`route.${type}`) }}
    </h1>
    <NButton type="primary" size="large" @click="routerPushByKey('root')">
      <template #icon><icon-mdi-home-outline /></template>
      {{ $t('common.backToHome') }}
    </NButton>
  </main>
</template>
