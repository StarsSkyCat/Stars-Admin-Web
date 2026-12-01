<script setup lang="ts">
import { auditLogsApi, onlineApi } from '@/service/api/system';
import { useAuth } from '@/hooks/business/auth';
import ResourcePanel from '@/components/business/resource-panel.vue';
import type { ResourcePanelConfig } from '@/components/business/resource-types';

const { hasAuth } = useAuth();
const logViews = [
  {
    name: 'login',
    prefix: 'sys:audit:login',
    config: {
      title: 'stars.pages.loginLogs',
      permission: 'sys:audit',
      list: auditLogsApi('login').list,
      columns: ['username', 'ip', 'status', 'resultCode', 'msg', 'loginAt'],
      filters: [{ key: 'username' }, { key: 'status', kind: 'number' }]
    }
  },
  {
    name: 'oper',
    prefix: 'sys:audit:oper',
    config: {
      title: 'stars.pages.operationLogs',
      permission: 'sys:audit',
      list: auditLogsApi('oper').list,
      columns: ['username', 'module', 'method', 'url', 'status', 'traceId', 'costMs', 'operAt'],
      filters: [{ key: 'username' }, { key: 'status', kind: 'number' }]
    }
  }
] satisfies { name: 'login' | 'oper'; prefix: string; config: ResourcePanelConfig }[];

const onlineConfig: ResourcePanelConfig = {
  title: 'stars.pages.online',
  permission: 'sys:audit',
  list: onlineApi.list,
  idKey: 'sid',
  columns: ['username', 'userId', 'ip', 'browser', 'loginAt', 'lastSeenAt'],
  actions: [
    {
      label: 'forceLogout',
      permission: 'sys:audit:forceLogout',
      confirm: true,
      run: row => onlineApi.logout(String(row.userId))
    }
  ]
};
</script>

<template>
  <NTabs type="line">
    <NTabPane v-for="view in logViews" :key="view.name" :name="view.name" :tab="$t(view.config.title)">
      <ResourcePanel :config="view.config">
        <template #toolbar="{ query, perform }">
          <NButton
            v-if="hasAuth(`${view.prefix}Export`)"
            @click="auditLogsApi(view.name).export({ username: query.username, status: query.status })"
          >
            {{ $t('stars.actions.export') }}
          </NButton>
          <NPopconfirm v-if="hasAuth(`${view.prefix}Clean`)" @positive-click="perform(auditLogsApi(view.name).clean)">
            <template #trigger><NButton type="error" secondary>{{ $t('stars.actions.clean') }}</NButton></template>
            {{ $t('stars.actions.confirmOperation') }}
          </NPopconfirm>
        </template>
      </ResourcePanel>
    </NTabPane>
    <NTabPane name="online" :tab="$t('stars.pages.online')"><ResourcePanel :config="onlineConfig" /></NTabPane>
  </NTabs>
</template>
