<script setup lang="ts">
import { computed, ref } from 'vue';
import { $t } from '@/locales';
import menuIcons from '@/assets/menu-icons.json';

const value = defineModel<string | null>({ required: true });
const open = ref(false);
const search = ref('');
const names = Object.keys(menuIcons.icons);
const previewIcon = computed(() => {
  const icon = value.value?.trim();
  return icon && /^(@[\w-]+:)?[\w-]+:[\w-]+$/.test(icon) ? icon : undefined;
});
const choices = computed(() => {
  const query = search.value.trim().toLowerCase();
  return names.filter(name => {
    const label = getLabel(name).toLowerCase();
    return !query || `mdi:${name}`.includes(query) || label.includes(query);
  });
});

function getLabel(name: string) {
  return $t(`stars.icons.${name as keyof App.I18n.Schema['stars']['icons']}`);
}

function choose(name: string) {
  value.value = `mdi:${name}`;
  open.value = false;
}
</script>

<template>
  <div class="min-w-0 w-full">
    <NInputGroup>
      <NInput v-model:value="value" clearable maxlength="64" :placeholder="$t('stars.menu.iconPlaceholder')">
        <template #prefix><SvgIcon v-if="previewIcon" :icon="previewIcon" class="text-18px text-primary" /></template>
      </NInput>
      <NButton :aria-expanded="open" @click="open = !open">{{ $t('stars.menu.chooseIcon') }}</NButton>
    </NInputGroup>
    <div v-if="open" class="mt-10px border border-current/12 rounded-10px p-10px">
      <NInput v-model:value="search" clearable :placeholder="$t('stars.menu.iconSearch')" class="mb-10px" />
      <NScrollbar style="max-height: 224px">
        <div v-if="choices.length" class="grid grid-cols-[repeat(auto-fill,minmax(60px,1fr))] gap-6px p-2px">
          <NButton
            v-for="name in choices"
            :key="name"
            secondary
            class="!h-50px !min-w-0"
            :type="value === `mdi:${name}` ? 'primary' : 'default'"
            :aria-label="`${getLabel(name)} (${name})`"
            :aria-pressed="value === `mdi:${name}`"
            :title="`${getLabel(name)} (${name})`"
            @click="choose(name)"
          >
            <SvgIcon :icon="`mdi:${name}`" class="text-24px" />
          </NButton>
        </div>
        <NEmpty v-else size="small" class="py-12px" />
      </NScrollbar>
    </div>
  </div>
</template>
