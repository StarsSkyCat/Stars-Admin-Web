<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { dictionaryItemsApi } from '@/service/api/system';
import { $t } from '@/locales';
import { statusOptions } from '@/hooks/business/table';
import { useNaiveForm } from '@/hooks/common/form';

interface Props {
  operateType: NaiveUI.TableOperateType;
  rowData: Api.System.DictItem | null;
}

const props = defineProps<Props>();
const emit = defineEmits<{ submitted: [] }>();
const show = defineModel<boolean>('show', { required: true });

const { formRef, validate, restoreValidation } = useNaiveForm();

const saving = ref(false);

const model = reactive({
  dictType: '',
  label: '',
  value: '',
  tag: null as string | null,
  isDefault: false,
  sort: null as number | null,
  status: 1,
  remark: null as string | null
});

const isEdit = computed(() => props.operateType === 'edit');

const rules = computed(() => ({
  dictType: { required: true, whitespace: true, message: $t('form.required'), trigger: 'blur' },
  label: { required: true, whitespace: true, message: $t('form.required'), trigger: 'blur' },
  value: { required: true, whitespace: true, message: $t('form.required'), trigger: 'blur' },
  status: { required: true, message: $t('form.required'), trigger: 'change' }
}));

watch(show, async visible => {
  if (!visible) return;
  Object.assign(model, {
    dictType: props.rowData?.dictType ?? '',
    label: props.rowData?.label ?? '',
    value: props.rowData?.value ?? '',
    tag: props.rowData?.tag ?? null,
    isDefault: props.rowData?.isDefault ?? false,
    sort: props.rowData?.sort ?? 0,
    status: props.rowData?.status ?? 1,
    remark: props.rowData?.remark ?? null
  });
  await restoreValidation();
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
      dictType: model.dictType.trim(),
      label: model.label.trim(),
      value: model.value.trim(),
      tag: model.tag?.trim() || null,
      isDefault: model.isDefault,
      sort: model.sort ?? 0,
      status: model.status,
      remark: model.remark?.trim() || null
    };

    const { error } =
      isEdit.value && props.rowData
        ? await dictionaryItemsApi.update(props.rowData.id, input)
        : await dictionaryItemsApi.create(input);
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
        <NFormItem path="dictType" :label="$t('stars.fields.dictType')">
          <NInput v-model:value="model.dictType" maxlength="64" />
        </NFormItem>
        <NFormItem path="label" :label="$t('stars.fields.label')">
          <NInput v-model:value="model.label" maxlength="64" />
        </NFormItem>
        <NFormItem path="value" :label="$t('stars.fields.value')">
          <NInput v-model:value="model.value" maxlength="64" />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.tag')">
          <NInput v-model:value="model.tag" maxlength="32" />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.isDefault')">
          <NSwitch v-model:value="model.isDefault" />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.sort')">
          <NInputNumber v-model:value="model.sort" class="w-full" />
        </NFormItem>
        <NFormItem path="status" :label="$t('stars.fields.status')">
          <NSelect v-model:value="model.status" :options="statusOptions" />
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
