<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import type { SelectOption } from 'naive-ui';
import { transformTreeToOption } from '@/utils/common';
import { departmentsApi, usersApi } from '@/service/api/system';
import { $t } from '@/locales';
import { isValidPassword, useAuth } from '@/hooks/business/auth';
import { useNaiveForm } from '@/hooks/common/form';

interface Props {
  operateType: NaiveUI.TableOperateType;
  rowData: Api.System.User | null;
}

const props = defineProps<Props>();
const emit = defineEmits<{ submitted: [] }>();
const show = defineModel<boolean>('show', { required: true });

const { hasAuth } = useAuth();
const { formRef, validate, restoreValidation } = useNaiveForm();

const saving = ref(false);
const deptOptions = ref<SelectOption[]>([]);

const model = reactive({
  username: '',
  nickname: '',
  password: '',
  email: null as string | null,
  phone: null as string | null,
  avatar: null as string | null,
  gender: 0,
  deptId: null as string | null,
  remark: null as string | null
});

const isEdit = computed(() => props.operateType === 'edit');

const genderOptions = computed(() => [
  { value: 0, label: $t('stars.options.unknown') },
  { value: 1, label: $t('stars.options.male') },
  { value: 2, label: $t('stars.options.female') }
]);

const rules = computed(() => ({
  username: { required: true, whitespace: true, message: $t('form.required'), trigger: 'blur' },
  nickname: { required: true, whitespace: true, message: $t('form.required'), trigger: 'blur' },
  password: [
    { required: !isEdit.value, message: $t('form.required'), trigger: 'blur' },
    {
      validator: (_: unknown, value: string) => !value || isValidPassword(value),
      message: $t('stars.auth.passwordLength'),
      trigger: 'blur'
    }
  ]
}));

watch(show, async visible => {
  if (!visible) return;
  Object.assign(model, {
    username: props.rowData?.username ?? '',
    nickname: props.rowData?.nickname ?? '',
    password: '',
    email: props.rowData?.email ?? null,
    phone: props.rowData?.phone ?? null,
    avatar: props.rowData?.avatar ?? null,
    gender: props.rowData?.gender ?? 0,
    deptId: props.rowData?.deptId ?? null,
    remark: props.rowData?.remark ?? null
  });
  await restoreValidation();

  if (!hasAuth('sys:dept:list')) {
    deptOptions.value = [];
    return;
  }
  const { data } = await departmentsApi.options();
  if (show.value) deptOptions.value = data ? transformTreeToOption(data) : [];
});

async function save() {
  if (saving.value) return;
  saving.value = true;
  try {
    try {
      await validate();
    } catch {
      return;
    }

    const input: Api.Common.Input = {
      username: model.username.trim(),
      nickname: model.nickname.trim(),
      email: model.email?.trim() || null,
      phone: model.phone?.trim() || null,
      avatar: model.avatar?.trim() || null,
      gender: model.gender,
      deptId: model.deptId,
      remark: model.remark?.trim() || null
    };
    if (!isEdit.value) input.password = model.password;

    const { error } =
      isEdit.value && props.rowData ? await usersApi.update(props.rowData.id, input) : await usersApi.create(input);
    if (error) return;

    window.$message?.success($t(isEdit.value ? 'common.modifySuccess' : 'common.addSuccess'));
    show.value = false;
    emit('submitted');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <NDrawer v-model:show="show" :width="480" class="max-w-full" :mask-closable="false" :close-on-esc="!saving">
    <NDrawerContent :title="$t(isEdit ? 'common.edit' : 'common.add')" :native-scrollbar="false" :closable="!saving">
      <NForm ref="formRef" :model="model" :rules="rules" :disabled="saving" @submit.prevent="save">
        <NFormItem path="username" :label="$t('stars.fields.username')">
          <NInput v-model:value="model.username" maxlength="64" />
        </NFormItem>
        <NFormItem path="nickname" :label="$t('stars.fields.nickname')">
          <NInput v-model:value="model.nickname" maxlength="64" />
        </NFormItem>
        <NFormItem v-if="!isEdit" path="password" :label="$t('stars.fields.password')">
          <NInput
            v-model:value="model.password"
            type="password"
            show-password-on="click"
            :input-props="{ autocomplete: 'new-password' }"
          />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.email')">
          <NInput v-model:value="model.email" maxlength="128" />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.phone')">
          <NInput v-model:value="model.phone" maxlength="20" />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.avatar')">
          <NInput v-model:value="model.avatar" maxlength="255" />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.gender')">
          <NSelect v-model:value="model.gender" :options="genderOptions" />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.deptId')">
          <NSelect v-model:value="model.deptId" :options="deptOptions" filterable clearable />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.remark')">
          <NInput v-model:value="model.remark" type="textarea" maxlength="500" :rows="2" />
        </NFormItem>
      </NForm>
      <template #footer>
        <NSpace justify="end">
          <NButton :disabled="saving" @click="show = false">{{ $t('common.cancel') }}</NButton>
          <NButton type="primary" :loading="saving" @click="save">{{ $t('common.confirm') }}</NButton>
        </NSpace>
      </template>
    </NDrawerContent>
  </NDrawer>
</template>
