<script setup lang="ts">
import type { Field, FieldOption, FieldValue, Row } from './resource-types';

interface Props {
  fields: Field[];
  choices?: Record<string, FieldOption[]>;
  row?: Row | null;
}

const props = defineProps<Props>();
const values = defineModel<Record<string, FieldValue>>({ required: true });

function getOptions(field: Field) {
  return props.choices?.[field.key] ?? field.options?.() ?? [];
}
</script>

<template>
  <template v-for="field in fields" :key="field.key">
    <NFormItem
      v-if="!field.visible || field.visible(values)"
      :label="$t(`stars.fields.${field.key}`)"
      :required="field.required"
    >
      <NInputNumber
        v-if="field.kind === 'number'"
        v-model:value="values[field.key] as number | null"
        :disabled="field.disabled?.(row ?? null)"
        class="w-full"
      />
      <NSwitch
        v-else-if="field.kind === 'boolean'"
        v-model:value="values[field.key] as boolean"
        :disabled="field.disabled?.(row ?? null)"
      />
      <NSelect
        v-else-if="field.kind === 'select' || field.kind === 'multi'"
        v-model:value="values[field.key] as string | number | (string | number)[] | null"
        :options="getOptions(field)"
        :multiple="field.kind === 'multi'"
        :disabled="field.disabled?.(row ?? null)"
        filterable
        clearable
      />
      <NInput
        v-else
        v-model:value="values[field.key] as string | null"
        :type="
          field.kind === 'json'
            ? 'textarea'
            : field.kind === 'textarea' || field.kind === 'password'
              ? field.kind
              : 'text'
        "
        :disabled="field.disabled?.(row ?? null)"
        :autosize="field.kind === 'json' ? { minRows: 6, maxRows: 18 } : undefined"
      />
    </NFormItem>
  </template>
</template>
