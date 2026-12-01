import type { PageRouteOptions } from '@/router/routes/profile';

export default {
  aliases: ['/system/user'],
  permissions: ['sys:user:list']
} satisfies PageRouteOptions;
