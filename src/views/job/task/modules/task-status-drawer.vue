<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { tasksApi } from '@/service/api/job';
import { $t } from '@/locales';
import { useNaiveForm } from '@/hooks/common/form';

interface Props {
  row: Api.Job.Task | null;
}

const props = defineProps<Props>();
const emit = defineEmits<{ submitted: [] }>();
const show = defineModel<boolean>('show', { required: true });

const { formRef, validate, restoreValidation } = useNaiveForm();

const saving = ref(false);

const model = reactive({
  status: 1
});

const rules = computed(() => ({
  status: { required: true, message: $t('form.required'), trigger: 'change' }
}));

watch([show, () => props.row?.id], async ([visible]) => {
  const row = props.row;
  if (!visible || !row) return;

  model.status = row.status === 2 ? 2 : 1;
  await restoreValidation();
});

async function save() {
  const row = props.row;
  if (!row || saving.value) return;
  saving.value = true;
  try {
    try {
      await validate();
    } catch {
      return;
    }

    const { error } = await tasksApi.status(row.id, model.status);
    if (error) return;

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
    <NDrawerContent :title="$t('stars.actions.status')" :native-scrollbar="false" :closable="!saving">
      <div v-if="row" class="mb-16px text-sm opacity-75">{{ row.name }}</div>
      <NForm ref="formRef" :model="model" :rules="rules" :disabled="saving" @submit.prevent="save">
        <NFormItem path="status" :label="$t('stars.fields.status')">
          <NRadioGroup v-model:value="model.status">
            <NSpace>
              <NRadio :value="1">{{ $t('stars.options.enabled') }}</NRadio>
              <NRadio :value="2">{{ $t('stars.options.disabled') }}</NRadio>
            </NSpace>
          </NRadioGroup>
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
