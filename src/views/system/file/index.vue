<script setup lang="ts">
import { computed, h, ref, shallowRef } from 'vue';
import { NPopconfirm } from 'naive-ui';
import type { UploadCustomRequestOptions } from 'naive-ui';
import { formatCellValue, formatDateTime } from '@/utils/format';
import { filesApi } from '@/service/api/system';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { useAuth } from '@/hooks/business/auth';
import { rowKey } from '@/hooks/business/table';
import PopoverTriggerIcon from '@/components/common/popover-trigger-icon.vue';
import ButtonIcon from '@/components/custom/button-icon.vue';

const app = useAppStore();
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
  { key: 'id', title: $t('stars.fields.fileId'), minWidth: 130 },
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
    align: 'center',
    width: 120,
    fixed: app.isMobile ? undefined : 'right',
    render: row => renderOperate(row)
  }
]);
</script>

<template>
  <ResourcePage>
    <div class="grid grid-cols-[repeat(auto-fit,minmax(min(330px,100%),1fr))] items-stretch gap-18px">
      <NUpload v-if="hasAuth('sys:file:add')" :show-file-list="false" :disabled="busy" :custom-request="handleUpload">
        <NUploadDragger>
          <NSpin :show="busy">
            <icon-mdi-cloud-upload-outline class="mx-auto mb-10px text-42px text-primary" />
            <p class="font-600">{{ $t('stars.pages.dropFile') }}</p>
          </NSpin>
        </NUploadDragger>
      </NUpload>
      <section
        v-if="hasAuth(['sys:file:get', 'sys:file:remove'])"
        class="min-w-0 flex flex-col justify-center gap-14px rounded-10px bg-layout p-20px"
      >
        <h2 class="font-600">{{ $t('stars.pages.fileLookup') }}</h2>
        <div class="flex flex-wrap gap-8px">
          <NInput
            v-model:value="fileId"
            clearable
            class="min-w-120px flex-1 lt-sm:basis-full"
            :placeholder="$t('stars.fields.fileId')"
            :input-props="{ inputmode: 'numeric' }"
          />
          <NButton
            v-if="hasAuth('sys:file:get')"
            type="primary"
            :disabled="busy || !fileId.trim()"
            @click="download(fileId.trim())"
          >
            <template #icon><icon-mdi-download-outline /></template>
            {{ $t('stars.actions.download') }}
          </NButton>
          <NPopconfirm v-if="hasAuth('sys:file:remove')" @positive-click="remove(fileId.trim())">
            <template #trigger>
              <NButton :disabled="busy || !fileId.trim()" type="error" secondary>{{ $t('common.delete') }}</NButton>
            </template>
            {{ $t('stars.actions.confirmOperation') }}
          </NPopconfirm>
        </div>
      </section>
    </div>
    <template v-if="hasAuth('sys:file:add')">
      <NDivider />
      <h2 class="mb-16px text-16px font-600">{{ $t('stars.pages.recentFiles') }}</h2>
      <NEmpty v-if="!files.length" class="py-32px" :description="$t('stars.pages.noUploads')" />
      <NDataTable v-else :columns="columns" :data="files" :row-key="rowKey" :scroll-x="900" />
    </template>
  </ResourcePage>
</template>
