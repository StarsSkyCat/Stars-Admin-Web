<script setup lang="ts">
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { useThemeStore } from '@/store/modules/theme';
import ChangePassword from './modules/change-password.vue';
import PwdLogin from './modules/pwd-login.vue';

interface Props {
  module?: UnionKey.LoginModule;
}

defineProps<Props>();

const appStore = useAppStore();
const themeStore = useThemeStore();
</script>

<template>
  <div class="login-page">
    <header class="landscape">
      <div class="flex-y-center gap-10px text-24px text-white font-bold">
        <SystemLogo class="size-40px brightness-0 invert" />
        {{ $t('system.title') }}
      </div>
    </header>
    <div class="flex flex-col">
      <div class="flex justify-end gap-4px p-20px lt-sm:p-10px">
        <ThemeSchemaSwitch :theme-schema="themeStore.themeScheme" @switch="themeStore.toggleThemeScheme" />
        <LangSwitch
          v-if="themeStore.header.multilingual.visible"
          :lang="appStore.locale"
          :lang-options="appStore.localeOptions"
          @change-lang="appStore.changeLocale"
        />
      </div>
      <main class="mx-auto my-auto w-full max-w-460px px-32px pb-80px pt-20px lt-sm:px-24px lt-sm:pb-36px">
        <h1 class="text-32px font-bold leading-tight">
          {{ $t(module === 'change-password' ? 'stars.auth.changePassword' : 'stars.auth.welcome') }}
        </h1>
        <p class="mb-30px mt-10px text-15px opacity-70">
          {{ $t(module === 'change-password' ? 'stars.auth.passwordLength' : 'stars.auth.signInHint') }}
        </p>
        <Transition :name="themeStore.page.animateMode" mode="out-in">
          <ChangePassword v-if="module === 'change-password'" />
          <PwdLogin v-else />
        </Transition>
      </main>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  display: grid;
  grid-template-columns: 52% minmax(0, 1fr);
  min-height: 100%;
  background: rgb(var(--container-bg-color));
}

.landscape {
  padding: clamp(28px, 4vw, 64px);
  background: #192966 url('@/assets/imgs/starlake.svg') center 58% / cover;
}

@media (max-width: 840px) {
  .login-page {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: clamp(126px, 23vh, 215px) 1fr;
  }

  .landscape {
    padding: 20px;
    background-image:
      linear-gradient(145deg, #101847ed, #10184766 43%, transparent 75%), url('@/assets/imgs/starlake.svg');
    background-position: center 68%;
  }
}
</style>
