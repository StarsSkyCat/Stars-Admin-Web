<script setup lang="ts">
import { computed, h, onScopeDispose, ref, shallowRef, watch } from 'vue';
import { NButton, NPopconfirm, NSpace } from 'naive-ui';
import type { DataTableColumns, PaginationProps } from 'naive-ui';
import { getBusinessErrorLabel } from '@/service/request/shared';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import ResourceFields from './resource-fields.vue';
import type {
  Field,
  FieldName,
  FieldOption,
  FieldValue,
  Input,
  Query,
  ResourceAction,
  ResourcePanelConfig,
  Row
} from './resource-types';

interface Props {
  config: ResourcePanelConfig;
}

const props = defineProps<Props>();
const { hasAuth } = useAuth();
const rows = shallowRef<Row[]>([]);
const selected = ref<string[]>([]);
const filters = ref<Record<string, FieldValue>>({});
const activeQuery = shallowRef<Query>({});
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const loading = ref(false);
const working = ref(false);
const visible = ref(false);
const details = shallowRef<Row | null>(null);
const editing = shallowRef<Row | null>(null);
const customAction = shallowRef<ResourceAction | null>(null);
const values = ref<Record<string, FieldValue>>({});
const choices = shallowRef<Record<string, FieldOption[]>>({});
let requestController: AbortController | null = null;

const useTree = computed(() =>
  Boolean(props.config.tree && !Object.values(activeQuery.value).some(value => value !== undefined))
);
const query = computed<Query>(() => ({ ...activeQuery.value, page: page.value, pageSize: pageSize.value }));
const fields = computed(
  () =>
    customAction.value?.fields ??
    (editing.value ? props.config.fields : (props.config.createFields ?? props.config.fields)) ??
    []
);
const title = computed(() =>
  customAction.value
    ? $t(`stars.actions.${customAction.value.label}`)
    : $t(editing.value ? 'common.edit' : 'common.add')
);
const getId = (row: Row) => String(row[props.config.idKey ?? 'id']);
const permits = (action: string) => hasAuth(`${props.config.permission}:${action}`);
const pagination = computed<PaginationProps>(() => ({
  page: page.value,
  pageSize: pageSize.value,
  itemCount: total.value,
  showSizePicker: true,
  pageSizes: [10, 20, 50, 100]
}));

function formatCell(value: unknown, key?: FieldName): string {
  if (value === null || value === undefined || value === '') return '—';
  if (key === 'resultCode' && typeof value === 'number') {
    return value === 0 ? $t('stars.actions.completed') : (getBusinessErrorLabel(value) ?? String(value));
  }
  if (key === 'errorCode' && typeof value === 'string') {
    const options: Record<string, App.I18n.I18nKey> = {
      skipped: 'stars.options.taskSkipped',
      timeout: 'stars.options.taskTimeout',
      canceled: 'stars.options.taskCanceled',
      failed: 'stars.options.taskFailed',
      panic: 'stars.options.taskPanic'
    };
    return options[value] ? $t(options[value]) : value;
  }
  if (
    key === 'status' &&
    (value === 1 || value === 2) &&
    !props.config.permission.startsWith('sys:audit') &&
    props.config.permission !== 'job:log'
  ) {
    return $t(value === 1 ? 'stars.options.enabled' : 'stars.options.disabled');
  }
  if (typeof value === 'boolean') return $t(value ? 'stars.options.yes' : 'stars.options.no');
  if (typeof value === 'object') return JSON.stringify(value);
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:/.test(value)) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toLocaleString();
  }
  return String(value);
}

function actionButton(label: string, invoke: () => void, confirm = false, primary = false) {
  const button = () =>
    h(
      NButton,
      {
        size: 'small',
        type: primary ? 'primary' : 'default',
        quaternary: true,
        disabled: working.value,
        onClick: confirm ? undefined : invoke
      },
      () => label
    );
  return confirm
    ? h(
        NPopconfirm,
        { onPositiveClick: invoke },
        { trigger: button, default: () => $t('stars.actions.confirmOperation') }
      )
    : button();
}

const columns = computed<DataTableColumns<Row>>(() => {
  const items: DataTableColumns<Row> = props.config.columns.map(key => ({
    key: String(key),
    title: $t(`stars.fields.${key}`),
    minWidth: 126,
    ellipsis: { tooltip: true },
    render: row => formatCell(row[key], key)
  }));
  if (props.config.remove && permits('remove')) {
    items.unshift({ type: 'selection', disabled: row => Boolean(props.config.locked?.(row, 'remove')) });
  }
  if (props.config.detail || props.config.remove || props.config.actions?.length) {
    items.push({
      key: 'actions',
      title: $t('common.action'),
      minWidth: 220,
      render: row =>
        h(NSpace, { size: 4 }, () => {
          const buttons = [];
          if (props.config.detail && permits('get'))
            buttons.push(actionButton($t('stars.actions.detail'), () => showDetails(row)));
          if (props.config.update && permits('edit') && permits('get') && !props.config.locked?.(row, 'edit')) {
            buttons.push(actionButton($t('common.edit'), () => openForm(row)));
          }
          if (props.config.remove && permits('remove') && !props.config.locked?.(row, 'remove')) {
            buttons.push(actionButton($t('common.delete'), () => removeRows([getId(row)]), true));
          }
          for (const action of props.config.actions ?? []) {
            if (!hasAuth(action.permission) || (action.when && !action.when(row))) continue;
            buttons.push(
              actionButton(
                $t(`stars.actions.${action.label}`),
                () => {
                  if (action.fields?.length) void openForm(row, action);
                  else void perform(() => action.run(row, {}), action.result);
                },
                action.confirm,
                action.primary
              )
            );
          }
          return buttons;
        })
    });
  }
  return items;
});

async function reload() {
  requestController?.abort();
  const controller = new AbortController();
  requestController = controller;
  loading.value = true;
  try {
    if (useTree.value && props.config.tree) {
      const { data } = await props.config.tree(controller.signal);
      if (!controller.signal.aborted) rows.value = data ?? [];
    } else {
      const { data } = await props.config.list(query.value, controller.signal);
      if (controller.signal.aborted) return;
      rows.value = data?.list ?? [];
      total.value = data?.total ?? 0;
      if (data && page.value > 1 && data.total <= (page.value - 1) * pageSize.value) {
        page.value = Math.max(1, Math.ceil(data.total / pageSize.value));
      }
    }
  } finally {
    if (requestController === controller) loading.value = false;
  }
}

function search() {
  const result: Query = {};
  for (const [key, value] of Object.entries(filters.value)) {
    if (typeof value === 'string' && value.trim()) result[key] = value.trim();
    if (typeof value === 'number' || typeof value === 'boolean') result[key] = value;
  }
  selected.value = [];
  page.value = 1;
  activeQuery.value = result;
}

function resetFilters() {
  filters.value = {};
  search();
}

function initialValue(field: Field, source: Input): FieldValue {
  const value = source[field.key];
  if (field.kind === 'json') return value === undefined ? (field.default ?? '') : JSON.stringify(value, null, 2);
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' || value === null)
    return value;
  if (Array.isArray(value)) return value.filter(item => typeof item === 'string' || typeof item === 'number');
  return field.default ?? (field.kind === 'multi' ? [] : field.kind === 'boolean' ? false : null);
}

async function openForm(row: Row | null, action?: ResourceAction) {
  if (working.value) return;
  working.value = true;
  try {
    if (row && (!action || action.loadDetail) && props.config.detail) {
      const { data } = await props.config.detail(getId(row));
      if (!data) return;
      row = data;
    }
    editing.value = row;
    customAction.value = action ?? null;
    const source = row ? (props.config.toForm?.(row) ?? row) : {};
    const options: Record<string, FieldOption[]> = {};
    for (const field of fields.value) {
      if (!field.loadOptions) continue;
      const result = await field.loadOptions();
      if (!result) return;
      options[field.key] = result;
    }
    choices.value = options;
    values.value = Object.fromEntries(fields.value.map(field => [field.key, initialValue(field, source)]));
    visible.value = true;
  } finally {
    working.value = false;
  }
}

async function showDetails(row: Row) {
  if (working.value || !props.config.detail) return;
  working.value = true;
  try {
    const { data } = await props.config.detail(getId(row));
    details.value = data;
  } finally {
    working.value = false;
  }
}

function buildInput() {
  const input: Input = {};
  for (const field of fields.value) {
    if (field.visible && !field.visible(values.value)) continue;
    const value = values.value[field.key];
    const empty =
      value === null ||
      value === undefined ||
      (typeof value === 'string' && !value.trim()) ||
      (Array.isArray(value) && !value.length);
    if (empty && field.required) {
      window.$message?.warning(`${$t(`stars.fields.${field.key}`)} · ${$t('form.required')}`);
      return null;
    }
    if (
      field.kind === 'password' &&
      typeof value === 'string' &&
      ([...value].length < 12 || new TextEncoder().encode(value).length > 72)
    ) {
      window.$message?.warning($t('stars.auth.passwordLength'));
      return null;
    }
    if (field.kind === 'json' && !empty) {
      try {
        input[field.key] = JSON.parse(String(value));
      } catch {
        window.$message?.warning($t('stars.actions.invalidJson'));
        return null;
      }
    } else if (!empty || Array.isArray(value)) {
      input[field.key] = value;
    } else if (field.nullable) {
      input[field.key] = null;
    } else if (typeof value === 'string') {
      input[field.key] = '';
    }
  }
  return input;
}

async function perform(
  operation: () => Promise<boolean | { data: unknown; error: unknown }>,
  describe?: (data: unknown) => string | null
) {
  if (working.value) return false;
  working.value = true;
  try {
    const result = await operation();
    const ok = typeof result === 'boolean' ? result : !result.error;
    if (!ok) return false;
    const message = typeof result === 'boolean' ? null : describe?.(result.data);
    window.$message?.success(message || $t('stars.actions.completed'));
    await reload();
    return true;
  } finally {
    working.value = false;
  }
}

async function save() {
  const input = buildInput();
  if (!input) return;
  const action = customAction.value;
  const row = editing.value;
  const config = props.config;
  const payload = action ? input : (config.toInput?.(input) ?? input);
  const operation =
    action && row
      ? () => action.run(row, payload)
      : row && config.update
        ? () => config.update!(getId(row), payload)
        : !row && config.create
          ? () => config.create!(payload)
          : null;
  if (operation && (await perform(operation, action?.result))) visible.value = false;
}

async function removeRows(ids: string[]) {
  if (!props.config.remove || !ids.length) return;
  if (ids.length > 100) {
    window.$message?.warning($t('stars.actions.batchLimit'));
    return;
  }
  if (await perform(() => props.config.remove!(ids))) selected.value = [];
}

watch(
  () => props.config,
  config => {
    filters.value = Object.fromEntries(
      Object.entries(config.initialQuery ?? {}).filter(([, value]) => value !== undefined)
    ) as Record<string, FieldValue>;
    activeQuery.value = { ...config.initialQuery };
    page.value = 1;
    selected.value = [];
  },
  { immediate: true }
);
watch(query, reload, { immediate: true });
onScopeDispose(() => requestController?.abort());

defineExpose({ reload, query, perform });
</script>

<template>
  <NCard :title="$t(config.title)" :bordered="false">
    <NSpace vertical :size="16">
      <NForm
        v-if="config.filters?.length"
        inline
        :show-feedback="false"
        class="flex-wrap gap-y-8px"
        @submit.prevent="search"
      >
        <ResourceFields v-model="filters" :fields="config.filters" />
        <NSpace>
          <NButton attr-type="submit" type="primary">{{ $t('common.search') }}</NButton>
          <NButton @click="resetFilters">{{ $t('common.reset') }}</NButton>
        </NSpace>
      </NForm>
      <NSpace align="center">
        <NButton v-if="config.create && permits('add')" type="primary" :disabled="working" @click="openForm(null)">
          {{ $t('common.add') }}
        </NButton>
        <NPopconfirm
          v-if="config.remove && permits('remove') && selected.length"
          @positive-click="removeRows(selected)"
        >
          <template #trigger>
            <NButton type="error" secondary :disabled="working">{{ $t('common.batchDelete') }}</NButton>
          </template>
          {{ $t('stars.actions.confirmOperation') }}
        </NPopconfirm>
        <NButton :loading="loading" @click="reload">{{ $t('common.refresh') }}</NButton>
        <slot name="toolbar" :query="query" :reload="reload" :perform="perform" />
      </NSpace>
      <NDataTable
        v-model:checked-row-keys="selected"
        remote
        :row-key="getId"
        :columns="columns"
        :data="rows"
        :loading="loading"
        :pagination="useTree ? false : pagination"
        :scroll-x="Math.max(600, columns.length * 126 + 130)"
        :cascade="false"
        @update:page="page = $event"
        @update:page-size="
          (size: number) => {
            pageSize = size;
            page = 1;
          }
        "
      />
    </NSpace>
    <NModal
      v-model:show="visible"
      preset="card"
      :title="title"
      class="max-w-[min(680px,94vw)]"
      :mask-closable="!working"
      :close-on-esc="!working"
    >
      <NForm @submit.prevent="save">
        <ResourceFields v-model="values" :fields="fields" :choices="choices" :row="editing" />
        <NSpace justify="end">
          <NButton :disabled="working" @click="visible = false">{{ $t('common.cancel') }}</NButton>
          <NButton attr-type="submit" type="primary" :loading="working">{{ $t('common.confirm') }}</NButton>
        </NSpace>
      </NForm>
    </NModal>
    <NModal
      :show="Boolean(details)"
      preset="card"
      :title="$t('stars.actions.detail')"
      class="max-w-[min(640px,94vw)]"
      @update:show="details = null"
    >
      <NDescriptions v-if="details" :column="1" label-placement="left" bordered>
        <NDescriptionsItem v-for="key in config.columns" :key="key" :label="$t(`stars.fields.${key}`)">
          {{ formatCell(details[key], key) }}
        </NDescriptionsItem>
      </NDescriptions>
    </NModal>
  </NCard>
</template>
