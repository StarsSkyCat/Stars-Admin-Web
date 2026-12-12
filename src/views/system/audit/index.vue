<script setup lang="ts">
import LoginLogPanel from './modules/login-log-panel.vue';
import OnlineSessionPanel from './modules/online-session-panel.vue';
import OperationLogPanel from './modules/operation-log-panel.vue';
</script>

<template>
  <div class="min-w-0">
    <NCard :bordered="false" class="card-wrapper">
      <NTabs type="line">
        <NTabPane name="login" :tab="$t('stars.pages.loginLogs')">
          <LoginLogPanel />
        </NTabPane>
        <NTabPane name="oper" :tab="$t('stars.pages.operationLogs')">
          <OperationLogPanel />
        </NTabPane>
        <NTabPane name="online" :tab="$t('stars.pages.online')">
          <OnlineSessionPanel />
        </NTabPane>
      </NTabs>
    </NCard>
  </div>
</template>
