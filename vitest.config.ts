import { defineConfig } from 'vite-plus';

// 单元测试只需路径别名，避免启动开发服务器插件或重新生成路由。
export default defineConfig({ resolve: { tsconfigPaths: true } });
