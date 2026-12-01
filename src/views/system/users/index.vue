<script setup lang="ts">
import { shallowRef } from 'vue';
import { usersApi } from '@/service/api/system';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import ResourcePanel from '@/components/business/resource-panel.vue';
import type { Query } from '@/components/business/resource-types';
import { usersConfig } from '../shared/resources';

const { hasAuth } = useAuth();
const uploading = shallowRef(false);
const exporting = shallowRef(false);
const errors = shallowRef<{ row: number; code: string }[]>([]);
const panel = shallowRef<InstanceType<typeof ResourcePanel> | null>(null);

async function importUsers(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  target.value = '';
  if (!file || uploading.value) return;
  if (!/\.xlsx$/i.test(file.name) || file.size > 5 * 1024 * 1024) {
    window.$message?.warning($t('stars.actions.invalidWorkbook'));
    return;
  }
  uploading.value = true;
  try {
    const { data } = await usersApi.import(file);
    errors.value = data?.errors ?? [];
    if (data && !errors.value.length) {
      window.$message?.success($t('stars.actions.imported', { total: data.imported }));
      await panel.value?.reload();
    }
  } finally {
    uploading.value = false;
  }
}

async function exportUsers(query: Query) {
  if (exporting.value) return;
  exporting.value = true;
  try {
    await usersApi.export({ username: query.username, deptId: query.deptId });
  } finally {
    exporting.value = false;
  }
}
</script>

<template>
  <div class="min-w-0">
    <ResourcePanel ref="panel" :config="usersConfig">
      <template #toolbar="{ query }">
        <NButton v-if="hasAuth('sys:user:import')" tag="label" :loading="uploading" class="cursor-pointer">
          {{ $t('stars.actions.importWorkbook') }}
          <input
            type="file"
            accept=".xlsx"
            class="absolute inset-0 size-full cursor-pointer opacity-0"
            :aria-label="$t('stars.actions.importWorkbook')"
            :disabled="uploading"
            @change="importUsers"
          />
        </NButton>
        <NButton v-if="hasAuth('sys:user:export')" :loading="exporting" @click="exportUsers(query)">
          {{ $t('stars.actions.export') }}
        </NButton>
      </template>
    </ResourcePanel>
    <NModal
      :show="errors.length > 0"
      preset="card"
      :title="$t('stars.actions.importErrors')"
      class="max-w-[min(600px,94vw)]"
      @update:show="errors = []"
    >
      <NScrollbar style="max-height: 55vh">
        <ul class="pl-20px">
          <li v-for="(error, index) in errors" :key="index">
            {{
              $t('stars.actions.importRow', {
                row: error.row,
                message: $t(error.code === 'row_conflict' ? 'stars.errors.conflict' : 'stars.errors.invalid')
              })
            }}
          </li>
        </ul>
      </NScrollbar>
    </NModal>
  </div>
</template>
