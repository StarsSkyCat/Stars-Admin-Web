<script setup lang="ts">
import { computed, shallowRef } from 'vue';
import { generatorApi } from '@/service/api/gen';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { options, required } from '@/components/business/fields';
import ResourcePanel from '@/components/business/resource-panel.vue';
import type { ResourcePanelConfig } from '@/components/business/resource-types';

const { hasAuth } = useAuth();
const available = shallowRef<{ name: string; comment: string }[]>([]);
const selected = shallowRef<string[]>([]);
const selecting = shallowRef(false);
const busy = shallowRef(false);
const files = shallowRef<{ path: string; content: string }[] | null>(null);
const tableOptions = computed(() =>
  available.value.map(table => ({
    value: table.name,
    label: table.comment ? `${table.name} — ${table.comment}` : table.name
  }))
);
const columnFields = [
  'columnName',
  'goField',
  'jsonField',
  'isRequired',
  'isInsert',
  'isEdit',
  'isList',
  'isQuery',
  'queryType',
  'htmlType',
  'dictType'
];

async function showImport() {
  if (busy.value) return;
  busy.value = true;
  try {
    const { data } = await generatorApi.tables();
    if (!data) return;
    available.value = data;
    selected.value = [];
    selecting.value = true;
  } finally {
    busy.value = false;
  }
}

async function importTables() {
  if (!selected.value.length || selected.value.length > 100) return false;
  const result = await generatorApi.import(selected.value);
  if (!result.error) selecting.value = false;
  return result;
}

const config: ResourcePanelConfig = {
  ...generatorApi,
  title: 'route.gen_table',
  permission: 'gen:table',
  columns: ['tableName', 'tableComment', 'moduleName', 'featureName', 'businessName', 'syncedAt'],
  fields: [
    required('moduleName'),
    required('featureName'),
    required('businessName'),
    { key: 'author' },
    { key: 'scopeMode', kind: 'select', required: true, options: options(['admin', 'admin'], ['mapped', 'mapped']) },
    { key: 'departmentColumn', visible: values => values.scopeMode === 'mapped' },
    { key: 'ownerColumn', visible: values => values.scopeMode === 'mapped' },
    { key: 'columns', kind: 'json', required: true }
  ],
  toForm: row => {
    const scope = row.scope as Record<string, unknown> | undefined;
    const columns = Array.isArray(row.columns)
      ? row.columns
          .filter(column => !column.removed)
          .map(column => Object.fromEntries(columnFields.map(key => [key, column[key]])))
      : [];
    return {
      ...row,
      scopeMode: scope?.mode,
      departmentColumn: scope?.departmentColumn,
      ownerColumn: scope?.ownerColumn,
      columns
    };
  },
  toInput: ({ scopeMode, departmentColumn, ownerColumn, ...input }) => ({
    ...input,
    genType: 'zip',
    scope: { mode: scopeMode, departmentColumn: departmentColumn ?? '', ownerColumn: ownerColumn ?? '' }
  }),
  actions: [
    { label: 'syncSchema', permission: 'gen:table:edit', confirm: true, run: row => generatorApi.sync(row.id) },
    {
      label: 'previewCode',
      permission: 'gen:table:preview',
      run: async row => {
        const result = await generatorApi.preview(row.id);
        files.value = result.data;
        return false;
      }
    },
    {
      label: 'downloadZip',
      permission: 'gen:table:gen',
      when: row => row.genType === 'zip',
      run: row => generatorApi.generate(row.id)
    }
  ]
};
</script>

<template>
  <div class="min-w-0">
    <ResourcePanel :config="config">
      <template #toolbar="{ perform }">
        <NButton v-if="hasAuth('gen:table:import')" type="primary" :loading="busy" @click="showImport">
          {{ $t('stars.actions.importTables') }}
        </NButton>
        <NModal
          v-model:show="selecting"
          preset="card"
          :title="$t('stars.actions.importTables')"
          class="max-w-[min(640px,94vw)]"
        >
          <NSelect
            v-model:value="selected"
            multiple
            filterable
            :options="tableOptions"
            :placeholder="$t('stars.fields.tableName')"
          />
          <template #footer>
            <NButton
              type="primary"
              :disabled="!selected.length || selected.length > 100"
              @click="perform(importTables)"
            >
              {{ $t('common.confirm') }}
            </NButton>
          </template>
        </NModal>
      </template>
    </ResourcePanel>
    <NModal
      :show="files !== null"
      preset="card"
      :title="$t('stars.actions.previewCode')"
      class="max-w-[min(1060px,95vw)]"
      @update:show="files = null"
    >
      <NTabs type="line">
        <NTabPane v-for="file in files" :key="file.path" :name="file.path" :tab="file.path">
          <NScrollbar style="max-height: 62vh"><pre>{{ file.content }}</pre></NScrollbar>
        </NTabPane>
      </NTabs>
    </NModal>
  </div>
</template>
