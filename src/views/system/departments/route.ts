import type { PageRouteOptions } from '@/router/routes/profile';

export default {
  aliases: ['/system/dept'],
  permissions: ['sys:dept:list']
} satisfies PageRouteOptions;
