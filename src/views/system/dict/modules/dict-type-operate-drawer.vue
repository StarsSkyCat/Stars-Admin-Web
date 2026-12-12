<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { dictionaryTypesApi } from '@/service/api/system';
import { $t } from '@/locales';
import { statusOptions } from '@/hooks/business/table';
import { useNaiveForm } from '@/hooks/common/form';

interface Props {
  operateType: NaiveUI.TableOperateType;
  rowData: Api.System.DictType | null;
}

const props = defineProps<Props>();
const emit = defineEmits<{ submitted: [] }>();
const show = defineModel<boolean>('show', { required: true });

const { formRef, validate, restoreValidation } = useNaiveForm();

const saving = ref(false);

const model = reactive({
  name: '',
  type: '',
  status: 1,
  remark: null as string | null
});

const isEdit = computed(() => props.operateType === 'edit');

const rules = computed(() => ({
  name: { required: true, whitespace: true, message: $t('form.required'), trigger: 'blur' },
  type: { required: true, whitespace: true, message: $t('form.required'), trigger: 'blur' },
  status: { required: true, message: $t('form.required'), trigger: 'change' }
}));

watch(show, async visible => {
  if (!visible) return;
  Object.assign(model, {
    name: props.rowData?.name ?? '',
    type: props.rowData?.type ?? '',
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
      name: model.name.trim(),
      type: model.type.trim(),
      status: model.status,
      remark: model.remark?.trim() || null
    };

    const { error } =
      isEdit.value && props.rowData
        ? await dictionaryTypesApi.update(props.rowData.id, input)
        : await dictionaryTypesApi.create(input);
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
        <NFormItem path="name" :label="$t('stars.fields.name')">
          <NInput v-model:value="model.name" maxlength="64" />
        </NFormItem>
        <NFormItem path="type" :label="$t('stars.fields.type')">
          <NInput v-model:value="model.type" maxlength="64" :disabled="isEdit" />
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
