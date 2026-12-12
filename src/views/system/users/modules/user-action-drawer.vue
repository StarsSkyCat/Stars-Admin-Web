<script setup lang="ts">
import { computed, reactive, ref, shallowRef, watch } from 'vue';
import type { SelectOption } from 'naive-ui';
import { transformTreeToOption } from '@/utils/common';
import { postsApi, rolesApi, usersApi } from '@/service/api/system';
import { $t } from '@/locales';
import { useAuthStore } from '@/store/modules/auth';
import { isValidPassword } from '@/hooks/business/auth';
import { useNaiveForm } from '@/hooks/common/form';

interface Props {
  kind: 'status' | 'password' | 'roles' | 'posts';
  row: Api.System.User | null;
}

const props = defineProps<Props>();
const emit = defineEmits<{ submitted: [] }>();
const show = defineModel<boolean>('show', { required: true });

const { formRef, validate, restoreValidation } = useNaiveForm();

const auth = useAuthStore();
const saving = ref(false);
const loadFailed = ref(false);
const loaded = shallowRef<{ id: string; kind: Props['kind'] } | null>(null);
const ready = computed(() => show.value && loaded.value?.id === props.row?.id && loaded.value?.kind === props.kind);
let sequence = 0;
const loading = ref(false);
const roleOptions = shallowRef<SelectOption[]>([]);
const postOptions = shallowRef<SelectOption[]>([]);

const model = reactive({
  status: 1,
  password: '',
  roleIds: [] as string[],
  postIds: [] as string[]
});

// 旧授权可能已停用，保留原值，只有操作者明确移除后才能提交替换。
const unavailableIds = computed(() => {
  if (!ready.value || (props.kind !== 'roles' && props.kind !== 'posts')) return [];
  const roles = props.kind === 'roles';
  const options = roles ? roleOptions.value : postOptions.value;
  const enabled = new Set(options.map(option => option.value));
  return (roles ? model.roleIds : model.postIds).filter(id => !enabled.has(id));
});
const canSubmit = computed(() => ready.value && !unavailableIds.value.length);

const titles = {
  status: 'stars.actions.status',
  password: 'stars.actions.resetPassword',
  roles: 'stars.actions.roles',
  posts: 'stars.actions.posts'
} as const;

const title = computed(() => $t(titles[props.kind]));

const rules = computed(() => ({
  status: { required: true, message: $t('form.required'), trigger: 'change' },
  password: [
    { required: true, message: $t('form.required'), trigger: 'blur' },
    {
      validator: (_: unknown, value: string) => isValidPassword(value),
      message: $t('stars.auth.passwordLength'),
      trigger: 'blur'
    }
  ]
}));

async function loadRoleOptions(request: number) {
  const options: SelectOption[] = [];
  let page = 1;
  let total = 0;
  do {
    const { data } = await rolesApi.list({ page, pageSize: 100 });
    if (!data || request !== sequence) return null;
    for (const role of data.list) {
      if (role.id === '1' || role.status !== 1) continue;
      if (!auth.isAdmin && (role.dataScope !== 5 || !auth.userInfo.roles.includes(role.id))) continue;
      options.push({ value: role.id, label: role.name });
    }
    total = data.total;
    page += 1;
  } while ((page - 1) * 100 < total);
  return options;
}

async function load() {
  const request = ++sequence;
  const { row, kind } = props;
  loaded.value = null;
  loadFailed.value = false;
  loading.value = false;
  roleOptions.value = [];
  postOptions.value = [];
  model.password = '';
  model.roleIds = [];
  model.postIds = [];
  if (!show.value || !row) return;

  model.status = row.status === 2 ? 2 : 1;
  void restoreValidation();
  if (kind !== 'roles' && kind !== 'posts') {
    loaded.value = { id: row.id, kind };
    return;
  }

  loading.value = true;
  try {
    const [detail, options] = await Promise.all([
      usersApi.detail(row.id),
      kind === 'roles'
        ? loadRoleOptions(request)
        : postsApi.options().then(({ data }) => data && transformTreeToOption(data))
    ]);
    if (request !== sequence) return;
    const ids = kind === 'roles' ? detail.data?.roleIds : detail.data?.postIds;
    if (detail.data?.id !== row.id || !Array.isArray(ids) || !options) return;

    if (kind === 'roles') {
      model.roleIds = [...ids];
      roleOptions.value = options;
    } else {
      model.postIds = [...ids];
      postOptions.value = options;
    }
    loaded.value = { id: row.id, kind };
  } finally {
    if (request === sequence) {
      loading.value = false;
      loadFailed.value = !loaded.value;
    }
  }
}

watch([show, () => props.kind, () => props.row?.id], load);

function submit(row: Api.System.User) {
  if (props.kind === 'status') return usersApi.status(row.id, model.status);
  if (props.kind === 'password') return usersApi.password(row.id, model.password);
  if (props.kind === 'roles') return usersApi.roles(row.id, model.roleIds);
  return usersApi.posts(row.id, model.postIds);
}

async function save() {
  const row = props.row;
  if (!row || !canSubmit.value || saving.value) return;
  const request = sequence;
  saving.value = true;
  try {
    try {
      await validate();
    } catch {
      return;
    }

    if (request !== sequence || !canSubmit.value) return;
    const { error } = await submit(row);
    if (error || request !== sequence) return;

    window.$message?.success($t('stars.actions.completed'));
    show.value = false;
    emit('submitted');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <NDrawer v-model:show="show" :width="480" class="max-w-full" :mask-closable="false" :close-on-esc="!saving">
    <NDrawerContent :title="title" :native-scrollbar="false" :closable="!saving">
      <div v-if="row" class="mb-16px text-sm opacity-75">{{ row.username }}</div>
      <NResult v-if="loadFailed" status="error" :title="$t('stars.errors.unknown')" size="small">
        <template #footer><NButton @click="load">{{ $t('common.refresh') }}</NButton></template>
      </NResult>
      <NForm v-else ref="formRef" :model="model" :rules="rules" :disabled="saving || !ready" @submit.prevent="save">
        <NAlert v-if="unavailableIds.length" type="warning" class="mb-12px">
          {{ $t('stars.permissions.unavailableAssignments', { ids: unavailableIds.join(', ') }) }}
        </NAlert>
        <NFormItem v-if="kind === 'status'" path="status" :label="$t('stars.fields.status')">
          <NRadioGroup v-model:value="model.status">
            <NSpace>
              <NRadio :value="1">{{ $t('stars.options.enabled') }}</NRadio>
              <NRadio :value="2">{{ $t('stars.options.disabled') }}</NRadio>
            </NSpace>
          </NRadioGroup>
        </NFormItem>
        <NFormItem v-else-if="kind === 'password'" path="password" :label="$t('stars.fields.password')">
          <NInput
            v-model:value="model.password"
            type="password"
            show-password-on="click"
            :input-props="{ autocomplete: 'new-password' }"
          />
        </NFormItem>
        <NFormItem v-else-if="kind === 'roles'" path="roleIds" :label="$t('stars.fields.roleIds')">
          <NSelect
            v-model:value="model.roleIds"
            :options="roleOptions"
            :loading="loading"
            multiple
            filterable
            :max="100"
          />
        </NFormItem>
        <NFormItem v-else path="postIds" :label="$t('stars.fields.postIds')">
          <NSelect
            v-model:value="model.postIds"
            :options="postOptions"
            :loading="loading"
            multiple
            filterable
            :max="100"
          />
        </NFormItem>
      </NForm>
      <template #footer>
        <NSpace justify="end">
          <NButton :disabled="saving" @click="show = false">{{ $t('common.cancel') }}</NButton>
          <NButton type="primary" :disabled="!canSubmit" :loading="saving" @click="save">
            {{ $t('common.confirm') }}
          </NButton>
        </NSpace>
      </template>
    </NDrawerContent>
  </NDrawer>
</template>
