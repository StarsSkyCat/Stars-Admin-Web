<script setup lang="ts">
import { computed } from 'vue';
import { useAuthStore } from '@/store/modules/auth';
import ChangePassword from '@/views/_builtin/login/modules/change-password.vue';

const auth = useAuthStore();
const displayName = computed(() => auth.profile?.nickname.trim() || auth.profile?.username || '');
const avatarText = computed(() => Array.from(displayName.value).slice(0, 2).join('').toUpperCase());
</script>

<template>
  <main class="profile-page mx-auto w-full max-w-960px">
    <NCard v-if="auth.profile" :bordered="false" class="profile-header">
      <div class="flex items-center gap-20px sm:gap-24px">
        <NAvatar class="profile-avatar shrink-0" round :size="72">{{ avatarText }}</NAvatar>
        <div class="min-w-0">
          <p class="mb-6px text-sm font-medium opacity-75">{{ $t('stars.auth.profile') }}</p>
          <h1 class="break-words text-28px font-700 leading-tight sm:text-32px">{{ displayName }}</h1>
          <p v-if="displayName !== auth.profile.username" class="mt-6px truncate text-sm opacity-75">
            {{ auth.profile.username }}
          </p>
        </div>
      </div>
    </NCard>

    <div class="mt-16px grid items-start gap-16px lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <NCard :bordered="false" class="profile-section">
        <template #header>
          <div class="flex items-center gap-10px">
            <SvgIcon icon="mdi:account-circle-outline" class="text-22px text-primary" />
            <h2 class="text-17px font-650">{{ $t('stars.profile.account') }}</h2>
          </div>
        </template>
        <dl v-if="auth.profile" class="profile-facts m-0">
          <div>
            <dt>{{ $t('stars.fields.username') }}</dt>
            <dd>{{ auth.profile.username }}</dd>
          </div>
          <div>
            <dt>{{ $t('stars.fields.nickname') }}</dt>
            <dd>{{ auth.profile.nickname || '—' }}</dd>
          </div>
          <div>
            <dt>{{ $t('stars.fields.userId') }}</dt>
            <dd class="font-mono">{{ auth.profile.id }}</dd>
          </div>
          <div v-if="auth.isAdmin">
            <dt>{{ $t('stars.profile.accountType') }}</dt>
            <dd>{{ $t('stars.profile.administrator') }}</dd>
          </div>
        </dl>
      </NCard>

      <NCard :bordered="false" class="profile-section">
        <template #header>
          <div class="flex items-center gap-10px">
            <SvgIcon icon="mdi:shield-lock-outline" class="text-22px text-primary" />
            <h2 class="text-17px font-650">{{ $t('stars.auth.changePassword') }}</h2>
          </div>
        </template>
        <p class="mb-20px text-sm leading-relaxed opacity-75">{{ $t('stars.profile.passwordNotice') }}</p>
        <div class="max-w-460px">
          <ChangePassword :action-label="$t('stars.profile.savePassword')" />
        </div>
      </NCard>
    </div>
  </main>
</template>

<style scoped>
.profile-header {
  overflow: hidden;
  border: 1px solid var(--n-border-color);
  border-radius: 16px;
  background: radial-gradient(ellipse at top right, rgb(var(--primary-color) / 0.14), transparent 67%), var(--n-color);
}

.profile-header :deep(.n-card__content) {
  padding: clamp(20px, 4vw, 38px);
}

.profile-avatar {
  border: 1px solid rgb(var(--primary-color) / 0.22);
  color: rgb(var(--primary-color));
  background-color: rgb(var(--primary-color) / 0.12);
  font-size: 24px;
  font-weight: 700;
}

.profile-section {
  border: 1px solid var(--n-border-color);
  border-radius: 14px;
}

.profile-section :deep(.n-form-item-feedback-wrapper) {
  min-height: 18px;
}

.profile-facts > div {
  display: grid;
  grid-template-columns: minmax(72px, 0.65fr) minmax(0, 1fr);
  gap: 12px;
  padding-block: 12px;
}

.profile-facts > div + div {
  border-top: 1px solid var(--n-border-color);
}

.profile-facts dt {
  opacity: 0.75;
}

.profile-facts dd {
  margin: 0;
  overflow-wrap: anywhere;
  font-weight: 550;
}
</style>
