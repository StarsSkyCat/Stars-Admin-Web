import { h } from 'vue';
import { NPopconfirm } from 'naive-ui';
import { $t } from '@/locales';
import PopoverTriggerIcon from '@/components/common/popover-trigger-icon.vue';
import ButtonIcon from '@/components/custom/button-icon.vue';

export function detailButton(onClick: () => void) {
  return h(ButtonIcon, { icon: 'mdi:information-outline', tooltipContent: $t('stars.actions.detail'), onClick });
}

export function editButton(onClick: () => void) {
  return h(ButtonIcon, { icon: 'mdi:pencil-outline', tooltipContent: $t('common.edit'), onClick });
}

export function deleteButton(onPositiveClick: () => Promise<void>) {
  return h(
    NPopconfirm,
    { onPositiveClick },
    {
      trigger: () => h(PopoverTriggerIcon, { icon: 'mdi:delete-outline', tooltipContent: $t('common.delete') }),
      default: () => $t('common.confirmDelete')
    }
  );
}
