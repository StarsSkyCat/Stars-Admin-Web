import type { TreeOption } from 'naive-ui';

export interface MenuOption extends TreeOption {
  key: string;
  label: string;
  menu: Api.SystemMenu.View;
  children?: MenuOption[];
}

export const menuKinds = { 1: 'directory', 2: 'page', 3: 'button' } as const;

export function indexMenuTree(menus: Api.SystemMenu.View[]) {
  const entries = new Map<string, Api.SystemMenu.View>();

  function visit(group: Api.SystemMenu.View[]) {
    for (const menu of group) {
      entries.set(menu.id, menu);
      visit(menu.children);
    }
  }

  visit(menus);
  return entries;
}

export function menuMatches(pattern: string, option: TreeOption) {
  const { menu } = option as MenuOption;
  const normalized = pattern.trim().toLowerCase();
  return [menu.name, menu.path, menu.perm, menu.component].some(value => value?.toLowerCase().includes(normalized));
}
