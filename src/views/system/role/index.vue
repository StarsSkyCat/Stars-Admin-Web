<script setup lang="ts">
import { shallowRef } from 'vue';
import ResourcePanel from '@/components/business/resource-panel.vue';
import type { ResourcePanelConfig } from '@/components/business/resource-types';
import { rolesConfig } from '../shared/resources';
import RolePermissionDrawer from './modules/role-permission-drawer.vue';

const panel = shallowRef<InstanceType<typeof ResourcePanel> | null>(null);
const editingRole = shallowRef<{ id: string; name: string } | null>(null);
const permissionVisible = shallowRef(false);

const config: ResourcePanelConfig = {
  ...rolesConfig,
  actions: [
    {
      label: 'configurePermissions',
      primary: true,
      permission: 'sys:role:grant',
      when: row => row.id !== '1',
      run: async row => {
        editingRole.value = { id: row.id, name: String(row.name) };
        permissionVisible.value = true;
        return false;
      }
    },
    ...(rolesConfig.actions ?? [])
  ]
};
</script>

<template>
  <div class="min-w-0">
    <ResourcePanel ref="panel" :config="config" />
    <RolePermissionDrawer v-model:show="permissionVisible" :role="editingRole" @saved="panel?.reload()" />
  </div>
</template>
