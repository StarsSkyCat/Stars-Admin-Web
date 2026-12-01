<script setup lang="ts">
import { computed, onMounted, reactive, shallowRef, watch } from 'vue';
import { useTimeoutFn } from '@vueuse/core';
import { fetchCaptcha } from '@/service/api/auth';
import { $t } from '@/locales';
import { useAuthStore } from '@/store/modules/auth';
import { useNaiveForm } from '@/hooks/common/form';

const auth = useAuthStore();
const { formRef, validate } = useNaiveForm();
const model = reactive({ username: '', password: '', captchaCode: '' });
const captcha = shallowRef<Api.Auth.Captcha | null>(null);
const loadingCaptcha = shallowRef(false);
const expired = shallowRef(false);
const delay = shallowRef(0);
const { start: startExpiration, stop: stopExpiration } = useTimeoutFn(() => (expired.value = true), delay, {
  immediate: false
});
const rules = computed(() => ({
  username: { required: true, message: $t('form.userName.required') },
  password: { required: true, message: $t('form.pwd.required') },
  captchaCode: { required: true, pattern: /^\d{6}$/, message: $t('form.code.invalid') }
}));

async function loadCaptcha() {
  if (loadingCaptcha.value) return;
  loadingCaptcha.value = true;
  stopExpiration();
  captcha.value = null;
  model.captchaCode = '';
  try {
    const { data } = await fetchCaptcha();
    captcha.value = data;
    expired.value = false;
    if (data?.enabled) delay.value = data.expiresIn * 1000;
  } finally {
    loadingCaptcha.value = false;
  }
}

watch(captcha, data => {
  if (data?.enabled) startExpiration();
});

async function submit() {
  const current = captcha.value;
  if (!current || expired.value || loadingCaptcha.value || auth.loginLoading) return;
  try {
    await validate();
  } catch {
    return;
  }
  if (captcha.value !== current || expired.value || auth.loginLoading) return;
  const ok = await auth.login({
    username: model.username.trim(),
    password: model.password,
    ...(current.enabled ? { captchaUuid: current.uuid, captchaCode: model.captchaCode.trim() } : {})
  });
  model.password = '';
  if (!ok && current.enabled) await loadCaptcha();
}

onMounted(loadCaptcha);
</script>

<template>
  <NForm ref="formRef" :model="model" :rules="rules" size="large" :show-label="false" @submit.prevent="submit">
    <NFormItem path="username">
      <NInput
        v-model:value="model.username"
        :maxlength="64"
        :input-props="{ autocomplete: 'username' }"
        :placeholder="$t('page.login.common.userNamePlaceholder')"
      />
    </NFormItem>
    <NFormItem path="password">
      <NInput
        v-model:value="model.password"
        type="password"
        show-password-on="click"
        :maxlength="72"
        :input-props="{ autocomplete: 'current-password' }"
        :placeholder="$t('page.login.common.passwordPlaceholder')"
      />
    </NFormItem>
    <NFormItem v-if="captcha?.enabled" path="captchaCode">
      <div class="w-full flex gap-8px">
        <NInput
          v-model:value="model.captchaCode"
          :maxlength="6"
          :input-props="{ inputmode: 'numeric' }"
          :placeholder="$t('page.login.common.codePlaceholder')"
        />
        <NButton
          class="shrink-0"
          :disabled="auth.loginLoading"
          :aria-label="$t('stars.auth.reloadCaptcha')"
          @click="loadCaptcha"
        >
          <img class="h-32px max-w-120px object-contain" :src="captcha.image" :alt="$t('stars.auth.reloadCaptcha')" />
        </NButton>
      </div>
    </NFormItem>
    <NButton v-if="!captcha || expired" block secondary :loading="loadingCaptcha" class="mb-12px" @click="loadCaptcha">
      {{ $t('stars.auth.reloadCaptcha') }}
    </NButton>
    <NButton type="primary" block attr-type="submit" :loading="auth.loginLoading" :disabled="!captcha || expired">
      {{ $t('page.login.pwdLogin.title') }}
    </NButton>
  </NForm>
</template>
