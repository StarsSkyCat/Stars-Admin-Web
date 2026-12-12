<script setup lang="ts">
import { computed, reactive, ref, shallowRef, watch } from 'vue';
import type { TreeOption } from 'naive-ui';
import { departmentsApi } from '@/service/api/system';
import { $t } from '@/locales';
import { statusOptions } from '@/hooks/business/table';
import { useNaiveForm } from '@/hooks/common/form';

interface Props {
  operateType: NaiveUI.TableOperateType;
  rowData: Api.System.Department | null;
}

const props = defineProps<Props>();
const emit = defineEmits<{ submitted: [] }>();
const show = defineModel<boolean>('show', { required: true });

const { formRef, validate, restoreValidation } = useNaiveForm();

const saving = ref(false);
const parentOptions = shallowRef<TreeOption[]>([]);

const model = reactive({
  parentId: '0',
  name: '',
  leader: null as string | null,
  phone: null as string | null,
  sort: 0 as number | null,
  status: 1,
  remark: null as string | null
});

const isEdit = computed(() => props.operateType === 'edit');

const rules = computed(() => ({
  parentId: { required: true, message: $t('form.required'), trigger: 'change' },
  name: { required: true, whitespace: true, message: $t('form.required'), trigger: 'blur' },
  status: { required: true, message: $t('form.required'), trigger: 'change' }
}));

function toTreeOptions(nodes: Api.System.Department[], excludeId?: string): TreeOption[] {
  return nodes.flatMap(node => {
    if (excludeId && node.id === excludeId) return [];
    const children = toTreeOptions(node.children ?? [], excludeId);
    return [
      {
        key: node.id,
        label: String(node.name ?? node.id),
        children: children.length ? children : undefined
      }
    ];
  });
}

watch(show, async visible => {
  if (!visible) return;
  Object.assign(model, {
    parentId: props.rowData?.parentId ?? '0',
    name: props.rowData?.name ?? '',
    leader: props.rowData?.leader ?? null,
    phone: props.rowData?.phone ?? null,
    sort: props.rowData?.sort ?? 0,
    status: props.rowData?.status ?? 1,
    remark: props.rowData?.remark ?? null
  });
  await restoreValidation();

  const excludeId = isEdit.value ? props.rowData?.id : undefined;
  const { data } = await departmentsApi.options();
  if (!show.value) return;
  parentOptions.value = [
    {
      key: '0',
      label: $t('stars.options.root'),
      children: toTreeOptions(data ?? [], excludeId)
    }
  ];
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
      parentId: model.parentId,
      name: model.name.trim(),
      leader: model.leader?.trim() || null,
      phone: model.phone?.trim() || null,
      sort: model.sort ?? 0,
      status: model.status,
      remark: model.remark?.trim() || null
    };

    const { error } =
      isEdit.value && props.rowData
        ? await departmentsApi.update(props.rowData.id, input)
        : await departmentsApi.create(input);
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
        <NFormItem path="parentId" :label="$t('stars.fields.parentId')">
          <NTreeSelect
            v-model:value="model.parentId"
            :options="parentOptions"
            filterable
            clearable
            default-expand-all
          />
        </NFormItem>
        <NFormItem path="name" :label="$t('stars.fields.name')">
          <NInput v-model:value="model.name" maxlength="64" />
        </NFormItem>
        <NFormItem path="leader" :label="$t('stars.fields.leader')">
          <NInput v-model:value="model.leader" maxlength="64" />
        </NFormItem>
        <NFormItem path="phone" :label="$t('stars.fields.phone')">
          <NInput v-model:value="model.phone" maxlength="20" />
        </NFormItem>
        <NFormItem path="sort" :label="$t('stars.fields.sort')">
          <NInputNumber v-model:value="model.sort" class="w-full" />
        </NFormItem>
        <NFormItem path="status" :label="$t('stars.fields.status')">
          <NSelect v-model:value="model.status" :options="statusOptions" />
        </NFormItem>
        <NFormItem path="remark" :label="$t('stars.fields.remark')">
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
