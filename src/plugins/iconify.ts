import { addAPIProvider, addCollection } from '@iconify/vue';
import menuIcons from '@/assets/menu-icons.json';

/** Setup the iconify offline */
export function setupIconifyOffline() {
  addCollection(menuIcons);
  const { VITE_ICONIFY_URL } = import.meta.env;

  if (VITE_ICONIFY_URL) {
    addAPIProvider('', { resources: [VITE_ICONIFY_URL] });
  }
}
