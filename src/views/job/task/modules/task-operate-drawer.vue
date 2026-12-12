<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { tasksApi } from '@/service/api/job';
import { $t } from '@/locales';
import { useNaiveForm } from '@/hooks/common/form';

interface Props {
  operateType: NaiveUI.TableOperateType;
  rowData: Api.Job.Task | null;
}

const props = defineProps<Props>();
const emit = defineEmits<{ submitted: [] }>();
const show = defineModel<boolean>('show', { required: true });

const { formRef, validate, restoreValidation } = useNaiveForm();

const saving = ref(false);

const model = reactive({
  name: '',
  taskGroup: null as string | null,
  target: '',
  cron: '',
  params: '{}',
  misfirePolicy: 2,
  concurrent: false,
  remark: null as string | null
});

const isEdit = computed(() => props.operateType === 'edit');

const misfireOptions = computed(() => [
  { value: 1, label: $t('stars.options.runOnce') },
  { value: 2, label: $t('stars.options.nextSchedule') }
]);

const rules = computed(() => ({
  name: { required: true, whitespace: true, message: $t('form.required'), trigger: 'blur' },
  target: { required: true, whitespace: true, message: $t('form.required'), trigger: 'blur' },
  cron: { required: true, whitespace: true, message: $t('form.required'), trigger: 'blur' }
}));

watch(show, async visible => {
  if (!visible) return;
  Object.assign(model, {
    name: props.rowData?.name ?? '',
    taskGroup: props.rowData?.taskGroup ?? null,
    target: props.rowData?.target ?? '',
    cron: props.rowData?.cron ?? '',
    params: props.rowData?.params ?? '{}',
    misfirePolicy: props.rowData?.misfirePolicy ?? 2,
    concurrent: props.rowData?.concurrent ?? false,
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
      taskGroup: model.taskGroup?.trim() || null,
      target: model.target.trim(),
      cron: model.cron.trim(),
      params: model.params.trim(),
      misfirePolicy: model.misfirePolicy,
      concurrent: model.concurrent,
      remark: model.remark?.trim() || null
    };

    const { error } =
      isEdit.value && props.rowData ? await tasksApi.update(props.rowData.id, input) : await tasksApi.create(input);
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
        <NFormItem :label="$t('stars.fields.taskGroup')">
          <NInput v-model:value="model.taskGroup" maxlength="64" />
        </NFormItem>
        <NFormItem path="target" :label="$t('stars.fields.target')">
          <NInput v-model:value="model.target" maxlength="255" />
        </NFormItem>
        <NFormItem path="cron" :label="$t('stars.fields.cron')">
          <NInput v-model:value="model.cron" maxlength="64" />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.params')">
          <NInput v-model:value="model.params" type="textarea" :rows="3" />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.misfirePolicy')">
          <NSelect v-model:value="model.misfirePolicy" :options="misfireOptions" />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.concurrent')">
          <NSwitch v-model:value="model.concurrent" />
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
