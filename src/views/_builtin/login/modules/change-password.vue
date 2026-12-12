<script setup lang="ts">
import { computed, reactive, shallowRef } from 'vue';
import { $t } from '@/locales';
import { useAuthStore } from '@/store/modules/auth';
import { isValidPassword } from '@/hooks/business/auth';
import { useFormRules, useNaiveForm } from '@/hooks/common/form';

interface Props {
  actionLabel?: string;
}

defineProps<Props>();

const auth = useAuthStore();
const { formRef, validate } = useNaiveForm();
const model = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' });
const saving = shallowRef(false);
const rules = computed(() => ({
  oldPassword: { required: true, message: $t('form.pwd.required') },
  newPassword: {
    required: true,
    validator: (_: unknown, value: string) => isValidPassword(value),
    message: $t('stars.auth.passwordLength')
  },
  confirmPassword: useFormRules().createConfirmPwdRule(model.newPassword)
}));

async function submit() {
  if (saving.value) return;
  saving.value = true;
  try {
    await validate();
    await auth.changePassword({ oldPassword: model.oldPassword, newPassword: model.newPassword });
  } catch {
    // 字段错误由表单显示。
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <NForm ref="formRef" size="large" :model="model" :rules="rules" @submit.prevent="submit">
    <NFormItem path="oldPassword" :label="$t('stars.auth.oldPassword')">
      <NInput
        v-model:value="model.oldPassword"
        type="password"
        show-password-on="click"
        :input-props="{ autocomplete: 'current-password' }"
      />
    </NFormItem>
    <NFormItem path="newPassword" :label="$t('stars.auth.newPassword')">
      <NInput
        v-model:value="model.newPassword"
        type="password"
        show-password-on="click"
        :input-props="{ autocomplete: 'new-password' }"
      />
    </NFormItem>
    <NFormItem path="confirmPassword" :label="$t('stars.auth.confirmPassword')">
      <NInput
        v-model:value="model.confirmPassword"
        :placeholder="$t('page.login.common.confirmPasswordPlaceholder')"
        type="password"
        show-password-on="click"
        :input-props="{ autocomplete: 'new-password' }"
      />
    </NFormItem>
    <NButton block type="primary" attr-type="submit" :loading="saving">
      {{ actionLabel || $t('common.confirm') }}
    </NButton>
    <NButton v-if="auth.mustChangePassword" block quaternary class="mt-8px" @click="auth.logout()">
      {{ $t('common.logout') }}
    </NButton>
  </NForm>
</template>
