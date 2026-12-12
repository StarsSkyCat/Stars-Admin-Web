<script setup lang="ts">
import { computed } from 'vue';
import { useAuthStore } from '@/store/modules/auth';
import ChangePassword from '@/views/_builtin/login/modules/change-password.vue';

const auth = useAuthStore();

const displayName = computed(() => auth.profile?.nickname.trim() || auth.profile?.username || '');
const avatarText = computed(() => Array.from(displayName.value).slice(0, 2).join('').toUpperCase());
</script>

<template>
  <NSpace vertical :size="16" class="mx-auto w-full max-w-960px">
    <NCard v-if="auth.profile" :bordered="false" class="card-wrapper">
      <div class="flex items-center gap-20px">
        <NAvatar round :size="72" class="shrink-0 bg-primary/12 text-24px font-700 text-primary">
          {{ avatarText }}
        </NAvatar>
        <div class="min-w-0">
          <h1 class="break-words text-26px font-700 leading-tight">{{ displayName }}</h1>
          <div class="mt-8px flex flex-wrap items-center gap-8px">
            <NTag v-if="auth.isAdmin" size="small" :bordered="false" type="primary">
              {{ $t('stars.profile.administrator') }}
            </NTag>
            <span v-if="displayName !== auth.profile.username" class="truncate text-sm opacity-75">
              {{ auth.profile.username }}
            </span>
          </div>
        </div>
      </div>
    </NCard>

    <div class="grid items-start gap-16px lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <NCard :bordered="false" class="card-wrapper" :title="$t('stars.profile.account')">
        <NDescriptions v-if="auth.profile" :column="1" label-placement="left" bordered size="small">
          <NDescriptionsItem :label="$t('stars.fields.username')">{{ auth.profile.username }}</NDescriptionsItem>
          <NDescriptionsItem :label="$t('stars.fields.nickname')">{{ auth.profile.nickname || '—' }}</NDescriptionsItem>
          <NDescriptionsItem :label="$t('stars.fields.userId')">{{ auth.profile.id }}</NDescriptionsItem>
          <NDescriptionsItem v-if="auth.isAdmin" :label="$t('stars.profile.accountType')">
            {{ $t('stars.profile.administrator') }}
          </NDescriptionsItem>
        </NDescriptions>
      </NCard>

      <NCard :bordered="false" class="card-wrapper" :title="$t('stars.auth.changePassword')">
        <p class="mb-20px text-sm leading-relaxed opacity-75">{{ $t('stars.profile.passwordNotice') }}</p>
        <div class="max-w-460px">
          <ChangePassword :action-label="$t('stars.profile.savePassword')" />
        </div>
      </NCard>
    </div>
  </NSpace>
</template>
