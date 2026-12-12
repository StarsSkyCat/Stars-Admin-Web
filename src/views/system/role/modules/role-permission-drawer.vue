<script setup lang="ts">
import { computed, h, ref, shallowRef, watch } from 'vue';
import { NTag } from 'naive-ui';
import type { TreeOption } from 'naive-ui';
import { departmentsApi, menusApi, rolesApi } from '@/service/api/system';
import { $t } from '@/locales';
import { menuKinds, menuMatches } from '../../shared/menu-tree';
import type { MenuOption } from '../../shared/menu-tree';

interface Props {
  role: { id: string; name: string } | null;
}

const props = defineProps<Props>();
const emit = defineEmits<{ saved: [] }>();
const show = defineModel<boolean>('show', { required: true });

const activeTab = ref<'menus' | 'scope'>('menus');
const loading = ref(false);
const loadFailed = ref(false);
const loadedRoleId = shallowRef<string | null>(null);
let loadSequence = 0;
const saving = ref(false);
const query = ref('');
const expanded = ref<string[]>([]);
const checkedMenus = ref<string[]>([]);
const savedMenus = shallowRef<string[]>([]);
const blockedCount = ref(0);
const menuTree = shallowRef<MenuOption[]>([]);
const departmentTree = shallowRef<TreeOption[]>([]);
const scope = ref(5);
const savedScope = ref(5);
const departments = ref<string[]>([]);
const savedDepartments = shallowRef<string[]>([]);
const scopeOptions = { 1: 'allData', 2: 'customDepts', 3: 'ownDept', 4: 'deptTree', 5: 'self' } as const;

const sameKeys = (left: string[], right: string[]) =>
  left.length === right.length && left.every(key => right.includes(key));
const menuDirty = computed(() => !sameKeys(checkedMenus.value, savedMenus.value));
const scopeDirty = computed(
  () => scope.value !== savedScope.value || (scope.value === 2 && !sameKeys(departments.value, savedDepartments.value))
);
const dirty = computed(() => menuDirty.value || scopeDirty.value);
const activeDirty = computed(() =>
  activeTab.value === 'menus' ? menuDirty.value || blockedCount.value > 0 : scopeDirty.value
);
const canSave = computed(
  () =>
    Boolean(loadedRoleId.value && loadedRoleId.value === props.role?.id) &&
    activeDirty.value &&
    (activeTab.value === 'menus' || scope.value !== 2 || departments.value.length > 0)
);

function getBranches(options: MenuOption[], directoryOnly: boolean): string[] {
  return options.flatMap(node => {
    if (!node.children?.length) return [];
    const children = getBranches(node.children, directoryOnly);
    return !directoryOnly || node.menu.type === 1 ? [node.key, ...children] : children;
  });
}

function toMenuOptions(menus: Api.SystemMenu.View[], enabledKeys: Set<string>, parentEnabled = true): MenuOption[] {
  return menus.map(menu => {
    const enabled = parentEnabled && menu.status === 1;
    if (enabled) enabledKeys.add(menu.id);
    return {
      key: menu.id,
      menu,
      label: menu.name,
      checkboxDisabled: !enabled,
      children: menu.children.length ? toMenuOptions(menu.children, enabledKeys, enabled) : undefined
    };
  });
}

function toDepartmentOptions(nodes: Api.Common.RecordData[]): TreeOption[] {
  return nodes.map(node => ({
    key: node.id,
    label: String(node.name),
    children: node.children?.length ? toDepartmentOptions(node.children) : undefined
  }));
}

function renderMenu({ option }: { option: TreeOption }) {
  const { menu, checkboxDisabled } = option as MenuOption;
  return h('span', { class: 'flex min-w-0 flex-wrap items-center gap-x-8px gap-y-4px py-4px' }, [
    h(
      NTag,
      { size: 'small', bordered: false, type: menu.type === 1 ? 'info' : menu.type === 2 ? 'success' : 'default' },
      () => $t(`stars.options.${menuKinds[menu.type]}`)
    ),
    h('span', { class: checkboxDisabled ? 'opacity-60' : 'font-500' }, menu.name),
    menu.perm ? h('code', { class: 'break-all text-xs opacity-65' }, menu.perm) : null,
    checkboxDisabled ? h('span', { class: 'text-xs opacity-65' }, $t('stars.options.disabled')) : null
  ]);
}

async function load() {
  const role = props.role;
  if (!role) return;
  const sequence = ++loadSequence;
  loadedRoleId.value = null;
  loading.value = true;
  loadFailed.value = false;
  try {
    const [roleResult, menuResult, departmentResult] = await Promise.all([
      rolesApi.detail(role.id),
      menusApi.options(),
      departmentsApi.options()
    ]);
    if (sequence !== loadSequence || props.role?.id !== role.id || !show.value) return;
    if (!roleResult.data || !menuResult.data || !departmentResult.data) {
      loadFailed.value = true;
      return;
    }
    const enabled = new Set<string>();
    menuTree.value = toMenuOptions(menuResult.data, enabled);
    departmentTree.value = toDepartmentOptions(departmentResult.data);
    expanded.value = getBranches(menuTree.value, true);
    const granted: string[] = Array.isArray(roleResult.data.menuIds) ? roleResult.data.menuIds : [];
    savedMenus.value = granted.filter(key => enabled.has(key));
    checkedMenus.value = [...savedMenus.value];
    blockedCount.value = granted.length - savedMenus.value.length;
    savedScope.value = Number(roleResult.data.dataScope) || 5;
    scope.value = savedScope.value;
    savedDepartments.value = Array.isArray(roleResult.data.deptIds) ? roleResult.data.deptIds : [];
    departments.value = [...savedDepartments.value];
    loadedRoleId.value = role.id;
  } finally {
    if (sequence === loadSequence) loading.value = false;
  }
}

async function save() {
  if (!props.role || !canSave.value || saving.value) return;
  saving.value = true;
  try {
    const tab = activeTab.value;
    const menuIds = [...checkedMenus.value];
    const dataScope = scope.value;
    const deptIds = dataScope === 2 ? [...departments.value] : [];
    const { error } =
      tab === 'menus'
        ? await rolesApi.menus(props.role.id, menuIds)
        : await rolesApi.scope(props.role.id, { dataScope, deptIds });
    if (error) return;
    if (tab === 'menus') {
      savedMenus.value = menuIds;
      blockedCount.value = 0;
    } else {
      savedScope.value = dataScope;
      savedDepartments.value = deptIds;
    }
    window.$message?.success($t('stars.actions.completed'));
    emit('saved');
  } finally {
    saving.value = false;
  }
}

function closeDrawer() {
  if (saving.value) return;
  if (!loadedRoleId.value || !dirty.value) {
    show.value = false;
    return;
  }
  window.$dialog?.warning({
    title: $t('stars.permissions.unsaved'),
    content: $t('stars.permissions.discardHint'),
    positiveText: $t('stars.permissions.discard'),
    negativeText: $t('common.cancel'),
    onPositiveClick: () => {
      show.value = false;
    }
  });
}

watch([show, () => props.role?.id], ([visible]) => {
  if (!visible) {
    loadSequence += 1;
    loadedRoleId.value = null;
    loading.value = false;
    return;
  }
  activeTab.value = 'menus';
  query.value = '';
  blockedCount.value = 0;
  void load();
});
</script>

<template>
  <NDrawer
    :show="show"
    :width="720"
    class="max-w-full"
    :mask-closable="!dirty && !saving"
    :close-on-esc="!dirty && !saving"
    @update:show="closeDrawer"
  >
    <NDrawerContent :closable="!saving" :native-scrollbar="false" :title="$t('stars.actions.configurePermissions')">
      <div v-if="role" class="mb-16px flex-y-center gap-8px rounded-8px bg-primary/8 p-12px font-600">
        <icon-mdi-shield-account-outline class="shrink-0 text-22px text-primary" />
        <span class="break-all">{{ role.name }}</span>
      </div>
      <NSpin :show="loading">
        <NResult v-if="loadFailed" status="error" :title="$t('stars.errors.unknown')" size="small">
          <template #footer><NButton @click="load">{{ $t('common.refresh') }}</NButton></template>
        </NResult>
        <NTabs v-else-if="loadedRoleId" v-model:value="activeTab" type="line" :disabled="saving">
          <NTabPane name="menus" :tab="$t('stars.permissions.menuTab')">
            <p class="mb-14px text-sm leading-relaxed opacity-75">{{ $t('stars.permissions.menuHint') }}</p>
            <NAlert v-if="blockedCount" type="warning" class="mb-12px">
              {{ $t('stars.permissions.blockedGrants', { count: blockedCount }) }}
            </NAlert>
            <div class="mb-12px flex flex-wrap items-center gap-8px">
              <NInput v-model:value="query" clearable class="max-w-290px" :placeholder="$t('stars.menu.treeSearch')" />
              <NButton size="small" @click="expanded = getBranches(menuTree, false)">
                {{ $t('stars.menu.expandAll') }}
              </NButton>
              <NButton size="small" @click="expanded = []">{{ $t('stars.menu.collapseAll') }}</NButton>
            </div>
            <div class="mb-10px flex items-center justify-between gap-8px text-sm">
              <span>{{ $t('stars.permissions.selected', { count: checkedMenus.length }) }}</span>
              <NButton v-if="checkedMenus.length" text type="primary" :disabled="saving" @click="checkedMenus = []">
                {{ $t('stars.permissions.clearSelection') }}
              </NButton>
            </div>
            <NTree
              v-model:checked-keys="checkedMenus"
              v-model:expanded-keys="expanded"
              :data="menuTree"
              :pattern="query"
              :filter="menuMatches"
              :render-label="renderMenu"
              :cascade="false"
              :selectable="false"
              :disabled="saving"
              checkable
              block-line
              show-line
            />
          </NTabPane>
          <NTabPane name="scope" :tab="$t('stars.permissions.scopeTab')">
            <p class="mb-14px text-sm leading-relaxed opacity-75">{{ $t('stars.permissions.scopeHint') }}</p>
            <NRadioGroup v-model:value="scope" :disabled="saving" class="grid gap-8px">
              <NRadio
                v-for="(label, value) in scopeOptions"
                :key="value"
                :value="Number(value)"
                class="flex cursor-pointer items-center gap-10px border border-current/12 rounded-8px px-12px py-10px"
                :class="{ 'border-primary/60 bg-primary/6': scope === Number(value) }"
              >
                {{ $t(`stars.options.${label}`) }}
              </NRadio>
            </NRadioGroup>
            <NFormItem v-if="scope === 2" class="mt-16px" :label="$t('stars.fields.deptIds')" required>
              <NTreeSelect
                v-model:value="departments"
                :options="departmentTree"
                :cascade="false"
                :disabled="saving"
                multiple
                checkable
                filterable
                clearable
              />
            </NFormItem>
          </NTabPane>
        </NTabs>
        <div v-else class="min-h-160px" />
      </NSpin>
      <template #footer>
        <NSpace align="center" justify="end">
          <span v-if="loadedRoleId && dirty" class="text-sm opacity-70">{{ $t('stars.permissions.unsaved') }}</span>
          <NButton :disabled="saving" @click="closeDrawer">{{ $t('common.close') }}</NButton>
          <NButton type="primary" :loading="saving" :disabled="loading || loadFailed || !canSave" @click="save">
            {{ $t(activeTab === 'menus' ? 'stars.permissions.saveMenus' : 'stars.permissions.saveScope') }}
          </NButton>
        </NSpace>
      </template>
    </NDrawerContent>
  </NDrawer>
</template>
