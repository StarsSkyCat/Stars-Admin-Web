<script setup lang="ts">
import { computed, h, ref, shallowRef } from 'vue';
import { NPopconfirm } from 'naive-ui';
import type { UploadCustomRequestOptions } from 'naive-ui';
import { formatCellValue, formatDateTime } from '@/utils/format';
import { filesApi } from '@/service/api/system';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { rowKey } from '@/hooks/business/table';
import PopoverTriggerIcon from '@/components/common/popover-trigger-icon.vue';
import ButtonIcon from '@/components/custom/button-icon.vue';

const { hasAuth } = useAuth();

const files = shallowRef<Api.System.File[]>([]);
const fileId = ref('');
const busy = ref(false);

async function handleUpload({ file }: UploadCustomRequestOptions) {
  const target = file.file;
  if (!target || busy.value) return;
  busy.value = true;
  try {
    const { data } = await filesApi.upload(target);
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

function renderOperate(row: Api.System.File) {
  const buttons = [];

  if (hasAuth('sys:file:get')) {
    buttons.push(
      h(ButtonIcon, {
        icon: 'mdi:download-outline',
        tooltipContent: $t('stars.actions.download'),
        disabled: busy.value,
        onClick: () => download(row.id, row.originalName)
      })
    );
  }

  if (hasAuth('sys:file:remove')) {
    buttons.push(
      h(
        NPopconfirm,
        { onPositiveClick: () => remove(row.id) },
        {
          trigger: () =>
            h(PopoverTriggerIcon, {
              icon: 'mdi:delete-outline',
              tooltipContent: $t('common.delete'),
              disabled: busy.value
            }),
          default: () => $t('stars.actions.confirmOperation')
        }
      )
    );
  }

  return h('div', { class: 'flex-center gap-4px' }, buttons);
}

const columns = computed<NaiveUI.TableColumn<Api.System.File>[]>(() => [
  { key: 'originalName', title: $t('stars.fields.originalName'), minWidth: 200 },
  {
    key: 'size',
    title: $t('stars.fields.size'),
    minWidth: 120,
    render: row => `${row.size.toLocaleString()} B`
  },
  { key: 'mime', title: $t('stars.fields.mime'), minWidth: 160, render: row => formatCellValue(row.mime) },
  {
    key: 'createdAt',
    title: $t('stars.fields.createdAt'),
    minWidth: 170,
    render: row => formatDateTime(row.createdAt)
  },
  {
    key: 'operate',
    title: $t('common.action'),
    width: 120,
    fixed: 'right',
    render: row => renderOperate(row)
  }
]);
</script>

<template>
  <div class="min-w-0">
    <NCard :title="$t('route.system_file')" :bordered="false" class="card-wrapper">
      <NSpace vertical :size="16">
        <NSpace>
          <NUpload
            v-if="hasAuth('sys:file:add')"
            :show-file-list="false"
            :disabled="busy"
            :custom-request="handleUpload"
          >
            <NButton type="primary" :loading="busy">{{ $t('stars.actions.upload') }}</NButton>
          </NUpload>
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
        <NDataTable v-else :columns="columns" :data="files" :row-key="rowKey" :scroll-x="770" />
      </NSpace>
    </NCard>
  </div>
</template>
