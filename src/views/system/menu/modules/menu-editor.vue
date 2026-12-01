<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import type { TreeOption } from 'naive-ui';
import { menusApi } from '@/service/api/system';
import { $t } from '@/locales';
import { useNaiveForm } from '@/hooks/common/form';
import { menuKinds } from '../../shared/menu-tree';
import MenuIconPicker from './menu-icon-picker.vue';

interface Props {
  nodes: Api.SystemMenu.View[];
  editing: Api.SystemMenu.View | null;
  parent: Api.SystemMenu.View | null;
}

const props = defineProps<Props>();
const emit = defineEmits<{ saved: [menu: Api.SystemMenu.View] }>();
const show = defineModel<boolean>('show', { required: true });
const { formRef, validate, restoreValidation } = useNaiveForm();
const saving = ref(false);

function buildForm(): Api.SystemMenu.Input {
  return {
    name: props.editing?.name ?? '',
    parentId: props.editing?.parentId ?? props.parent?.id ?? '0',
    type: props.editing?.type ?? (props.parent?.type === 2 ? 3 : 2),
    path: props.editing?.path ?? null,
    component: props.editing?.component ?? null,
    perm: props.editing?.perm ?? null,
    icon: props.editing?.icon ?? null,
    sort: props.editing?.sort ?? 0,
    visible: props.editing?.visible ?? 1,
    status: props.editing?.status ?? 1,
    remark: props.editing?.remark ?? null
  };
}

const form = reactive(buildForm());
const kinds: Api.SystemMenu.Kind[] = [1, 2, 3];
const rules = computed(() => ({
  name: { required: true, whitespace: true, message: $t('form.required') },
  perm: {
    required: true,
    pattern: /^[a-z][a-z0-9_-]*:[a-z][a-z0-9_-]*:[a-zA-Z][a-zA-Z0-9_-]*$/,
    message: $t('stars.menu.permissionFormat')
  }
}));

function parentTree(nodes: Api.SystemMenu.View[]): TreeOption[] {
  return nodes.flatMap(menu => {
    if (menu.id === props.editing?.id || menu.type === 3) return [];
    return [{ key: menu.id, label: menu.name, children: menu.children.length ? parentTree(menu.children) : undefined }];
  });
}

const parentOptions = computed<TreeOption[]>(() => [
  { key: '0', label: $t('stars.options.root'), children: parentTree(props.nodes) }
]);

watch(show, visible => {
  if (!visible) return;
  Object.assign(form, buildForm());
  void restoreValidation();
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
    const input: Api.SystemMenu.Input = {
      ...form,
      name: form.name.trim(),
      path: form.type === 3 ? null : form.path?.trim() || null,
      component: form.type === 2 ? form.component?.trim() || null : null,
      perm: form.type === 3 ? form.perm?.trim() || null : null,
      icon: form.icon?.trim() || null,
      remark: form.remark?.trim() || null
    };
    const { data } = props.editing ? await menusApi.update(props.editing.id, input) : await menusApi.create(input);
    if (!data) return;
    window.$message?.success($t('stars.actions.completed'));
    show.value = false;
    emit('saved', data);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <NDrawer v-model:show="show" :width="620" class="max-w-full" :mask-closable="false" :close-on-esc="!saving">
    <NDrawerContent
      :closable="!saving"
      :native-scrollbar="false"
      :title="$t(editing ? 'stars.menu.editMenu' : parent ? 'stars.menu.addChild' : 'stars.menu.addRoot')"
    >
      <NForm ref="formRef" :model="form" :rules="rules" :disabled="saving" @submit.prevent="save">
        <NFormItem path="name" :label="$t('stars.fields.name')">
          <NInput v-model:value="form.name" maxlength="64" />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.type')">
          <NRadioGroup v-model:value="form.type">
            <NSpace>
              <NRadio
                v-for="kind in kinds"
                :key="kind"
                :value="kind"
                :disabled="kind === 3 && Boolean(editing?.children.length)"
              >
                {{ $t(`stars.options.${menuKinds[kind]}`) }}
              </NRadio>
            </NSpace>
          </NRadioGroup>
        </NFormItem>
        <div class="grid gap-x-16px sm:grid-cols-[minmax(0,1fr)_112px]">
          <NFormItem :label="$t('stars.fields.parentId')">
            <NTreeSelect
              v-model:value="form.parentId"
              :options="parentOptions"
              :default-expanded-keys="['0']"
              filterable
            />
          </NFormItem>
          <NFormItem :label="$t('stars.fields.sort')" :feedback="$t('stars.menu.sortHint')">
            <NInputNumber class="w-full" :value="form.sort" :precision="0" @update:value="form.sort = $event ?? 0" />
          </NFormItem>
        </div>
        <NFormItem v-if="form.type !== 3" :label="$t('stars.fields.path')">
          <NInput v-model:value="form.path" maxlength="255" placeholder="/system/users" />
        </NFormItem>
        <NFormItem v-if="form.type === 2" :label="$t('stars.fields.component')">
          <NInput v-model:value="form.component" maxlength="255" placeholder="/system/users/index" />
        </NFormItem>
        <NFormItem v-if="form.type === 3" path="perm" :label="$t('stars.fields.perm')">
          <NInput v-model:value="form.perm" maxlength="128" placeholder="sys:user:list" />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.icon')"><MenuIconPicker v-model="form.icon" /></NFormItem>
        <div class="grid gap-x-16px sm:grid-cols-2">
          <NFormItem :label="$t('stars.fields.visible')">
            <NRadioGroup v-model:value="form.visible">
              <NRadio :value="1">{{ $t('stars.options.visible') }}</NRadio>
              <NRadio :value="2">{{ $t('stars.options.hidden') }}</NRadio>
            </NRadioGroup>
          </NFormItem>
          <NFormItem :label="$t('stars.fields.status')">
            <NRadioGroup v-model:value="form.status">
              <NRadio :value="1">{{ $t('stars.options.enabled') }}</NRadio>
              <NRadio :value="2">{{ $t('stars.options.disabled') }}</NRadio>
            </NRadioGroup>
          </NFormItem>
        </div>
        <NFormItem :label="$t('stars.fields.remark')">
          <NInput v-model:value="form.remark" type="textarea" maxlength="500" :rows="2" />
        </NFormItem>
      </NForm>
      <template #footer>
        <NSpace justify="end">
          <NButton :disabled="saving" @click="show = false">{{ $t('common.cancel') }}</NButton>
          <NButton type="primary" :loading="saving" @click="save">{{ $t('stars.menu.saveMenu') }}</NButton>
        </NSpace>
      </template>
    </NDrawerContent>
  </NDrawer>
</template>
