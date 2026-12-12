<script setup lang="ts">
import { computed } from 'vue';
import { useAuthStore } from '@/store/modules/auth';
import ChangePassword from '@/views/_builtin/login/modules/change-password.vue';

const auth = useAuthStore();

const displayName = computed(() => auth.profile?.nickname.trim() || auth.profile?.username || '');
const avatarText = computed(() => Array.from(displayName.value).slice(0, 2).join('').toUpperCase());
</script>

<template>
  <div
    class="mx-auto grid min-w-0 w-full max-w-1060px content-start items-start gap-18px lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
  >
    <NCard v-if="auth.profile" class="card-wrapper overflow-hidden">
      <template #cover><div class="profile-cover"></div></template>
      <div class="relative -mt-54px flex flex-col items-center gap-10px">
        <NAvatar round :size="76" class="border-4 border-container bg-primary text-24px text-white font-600">
          {{ avatarText }}
        </NAvatar>
        <h1 class="max-w-full break-words text-center text-22px font-bold">{{ displayName }}</h1>
        <NTag v-if="auth.isAdmin" round :bordered="false" type="primary">
          <template #icon><icon-mdi-shield-account-outline /></template>
          {{ $t('stars.profile.administrator') }}
        </NTag>
      </div>
      <NDivider />
      <NDescriptions :title="$t('stars.profile.account')" :column="1" label-placement="left" class="break-all">
        <NDescriptionsItem :label="$t('stars.fields.username')">{{ auth.profile.username }}</NDescriptionsItem>
        <NDescriptionsItem :label="$t('stars.fields.nickname')">{{ auth.profile.nickname || '—' }}</NDescriptionsItem>
        <NDescriptionsItem :label="$t('stars.fields.userId')">{{ auth.profile.id }}</NDescriptionsItem>
      </NDescriptions>
    </NCard>
    <NCard class="card-wrapper">
      <template #header>
        <h2 class="flex-y-center gap-10px">
          <icon-mdi-lock-outline class="text-22px text-primary" />
          {{ $t('stars.auth.changePassword') }}
        </h2>
      </template>
      <NAlert type="info" class="mb-22px">{{ $t('stars.profile.passwordNotice') }}</NAlert>
      <p class="mb-16px text-sm opacity-75">{{ $t('stars.auth.passwordLength') }}</p>
      <ChangePassword :action-label="$t('stars.profile.savePassword')" />
    </NCard>
  </div>
</template>

<style scoped>
.profile-cover {
  height: 128px;
  background: #27398c url('@/assets/imgs/starlake.svg') center 60% / cover;
}
</style>
