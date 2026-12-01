<script setup lang="ts">
import { shallowRef } from 'vue';
import { filesApi } from '@/service/api/system';
import type { FileView } from '@/service/api/system';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';

const { hasAuth } = useAuth();
const files = shallowRef<FileView[]>([]);
const fileId = shallowRef('');
const busy = shallowRef(false);

async function upload(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || busy.value) return;
  busy.value = true;
  try {
    const { data } = await filesApi.upload(file);
    if (data) {
      files.value = [data, ...files.value.filter(item => item.id !== data.id)];
      window.$message?.success($t('stars.actions.completed'));
    }
  } finally {
    busy.value = false;
  }
}

function validateId(id: string) {
  if (/^[1-9]\d*$/.test(id)) return true;
  window.$message?.warning($t('stars.errors.invalid'));
  return false;
}

async function download(id: string, filename?: string) {
  if (busy.value || !validateId(id)) return;
  busy.value = true;
  try {
    await filesApi.download(id, filename ?? `file-${id}`);
  } finally {
    busy.value = false;
  }
}

async function remove(id: string) {
  if (busy.value || !validateId(id)) return;
  busy.value = true;
  try {
    const { error } = await filesApi.remove(id);
    if (!error) {
      files.value = files.value.filter(item => item.id !== id);
      window.$message?.success($t('common.deleteSuccess'));
    }
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <NCard :title="$t('route.system_file')" :bordered="false">
    <NSpace vertical :size="16">
      <NSpace>
        <NButton v-if="hasAuth('sys:file:add')" tag="label" type="primary" class="cursor-pointer" :loading="busy">
          {{ $t('stars.actions.upload') }}
          <input
            type="file"
            class="absolute inset-0 size-full cursor-pointer opacity-0"
            :aria-label="$t('stars.actions.upload')"
            :disabled="busy"
            @change="upload"
          />
        </NButton>
      </NSpace>
      <NInputGroup v-if="hasAuth(['sys:file:get', 'sys:file:remove'])" class="max-w-520px">
        <NInput
          v-model:value="fileId"
          :placeholder="$t('stars.fields.fileId')"
          :input-props="{ inputmode: 'numeric' }"
        />
        <NButton v-if="hasAuth('sys:file:get')" :disabled="busy" @click="download(fileId.trim())">
          {{ $t('stars.actions.download') }}
        </NButton>
        <NPopconfirm v-if="hasAuth('sys:file:remove')" @positive-click="remove(fileId.trim())">
          <template #trigger>
            <NButton :disabled="busy" type="error" secondary>{{ $t('common.delete') }}</NButton>
          </template>
          {{ $t('stars.actions.confirmOperation') }}
        </NPopconfirm>
      </NInputGroup>
      <NEmpty v-if="!files.length" :description="$t('stars.pages.noUploads')" />
      <NList v-else bordered>
        <NListItem v-for="file in files" :key="file.id">
          <NThing
            :title="file.originalName"
            :description="`${file.id} · ${file.size.toLocaleString()} B · ${file.mime}`"
          />
          <template #suffix>
            <NSpace>
              <NButton v-if="hasAuth('sys:file:get')" :disabled="busy" @click="download(file.id, file.originalName)">
                {{ $t('stars.actions.download') }}
              </NButton>
              <NPopconfirm v-if="hasAuth('sys:file:remove')" @positive-click="remove(file.id)">
                <template #trigger>
                  <NButton :disabled="busy" type="error" quaternary>{{ $t('common.delete') }}</NButton>
                </template>
                {{ $t('stars.actions.confirmOperation') }}
              </NPopconfirm>
            </NSpace>
          </template>
        </NListItem>
      </NList>
    </NSpace>
  </NCard>
</template>
