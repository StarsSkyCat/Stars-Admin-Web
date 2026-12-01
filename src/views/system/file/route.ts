import type { PageRouteOptions } from '@/router/routes/profile';

export default {
  permissions: ['sys:file:add', 'sys:file:get', 'sys:file:remove']
} satisfies PageRouteOptions;
