# Stars Admin Web 开发指南

本项目基于 SoybeanAdmin 2.3 的 Naive UI 版。版本、脚本和构建行为以 `package.json`、`pnpm-lock.yaml`、`vite.config.ts` 和当前实现为准。

## 代码规范

- 编辑任何 `**/*.{ts,tsx,js,jsx}` 文件之前，必须阅读并遵守 `~/.agents/skills/typescript-functional-style/SKILL.md`。编辑任何 `**/*.vue` 文件之前，必须阅读并遵守 `~/.agents/skills/vue-sfc-structure/SKILL.md`。小改动也适用。
- Vue 单文件组件使用 `<script setup lang="ts">`，按项目现有的 `<script>`、`<template>`、`<style>` 顺序组织。Props 和 Emits 显式声明类型，复用现有 Naive UI 组件、表单和表格 hooks。
- TypeScript 保持严格模式。局部值优先使用类型推断，公共接口明确类型契约，未知输入用 `unknown` 并收窄。类型用 `import type` 导入。
- 文件、目录和 CSS 类使用 `kebab-case`，组件名和类型名使用 `PascalCase`，变量和函数使用 `camelCase`，固定常量使用 `UPPER_SNAKE_CASE`。模板中的 `icon-*` 组件沿用短横线命名。
- 导入按第三方依赖、`@sa/*` 工作区包、项目别名、相对路径组织。`@/` 指向 `src/`，`~/` 指向仓库根目录。单页面专用组件和逻辑放在页面的 `modules/` 等就近目录，共用逻辑按现有职责放入 `src/components/`、`src/hooks/` 或 `packages/`。

## 开发入口

| 路径                                            | 用途                                                   |
| ----------------------------------------------- | ------------------------------------------------------ |
| `src/main.ts`                                   | 应用启动，注册 Pinia、路由、国际化及全局插件           |
| `src/views/`、`src/layouts/`                    | 业务和内置页面、后台布局                               |
| `src/router/`、`build/plugins/router.ts`        | 路由声明、守卫和 Elegant Router 生成配置               |
| `src/store/modules/`                            | 应用、认证、路由、页签和主题状态                       |
| `src/service/api/`、`src/service/request/`      | 业务接口和 Axios 请求实例                              |
| `src/typings/api/`、`src/typings/vite-env.d.ts` | API 类型和环境变量声明                                 |
| `src/locales/langs/`、`src/theme/`              | 中英文文案、主题配置和预设                             |
| `packages/`                                     | `@sa/*` 工作区包，包含请求封装、通用 hooks、组件和 CLI |

### 新增页面与路由

- 在 `src/views/` 创建页面，用目录下的 `index.vue` 或 `[id].vue` 作为入口，也可运行 `pnpm gen-route` 交互创建。目录名用 `kebab-case`，CLI 和生成的路由名用下划线分隔层级，如 `user-management_detail`。
- 启动 `pnpm dev` 后检查 `src/router/elegant/` 和 `src/typings/elegant-router.d.ts` 的生成结果。导入映射和路由类型交给插件同步。内置路由定义在 `src/router/routes/builtin.ts`，自定义路由的入口在 `src/router/routes/index.ts`。
- 当前默认 `VITE_AUTH_ROUTE_MODE=static`。新增路由时核对 `meta.constant`、`meta.roles` 和菜单显示所需的元数据。启用动态模式时，确认 `src/service/api/route.ts` 中的常量路由和用户路由接口返回与前端映射一致的数据。
- 新增页面标题、菜单项或界面文案时，同步更新 `src/locales/langs/zh-cn.json`、`src/locales/langs/en-us.json`，并使用现有翻译函数读取对应键。

### 接入后端与调整界面

- 在 `src/service/api/` 按业务模块新增 `fetch*` 接口，按需更新该目录的 `index.ts` 和 `src/typings/api/`。优先复用 `src/service/request/` 的 `request`，沿用 `{ data, error }` 返回约定及统一的鉴权、刷新令牌和错误处理。
- `.env` 保存通用设置，`.env.test` 和 `.env.prod` 保存各模式配置。修改接口地址或业务状态码时检查 `VITE_SERVICE_BASE_URL`、`VITE_SERVICE_*_CODES`、`VITE_SERVICE_SUCCESS_CODE`，新增变量时同步更新环境类型。开发代理由 `VITE_HTTP_PROXY` 和 `build/config/proxy.ts` 管理。个人联调配置放入对应的 `.env.<mode>.local`。`VITE_` 变量会暴露给前端，敏感凭据应由服务端管理。
- 样式优先复用 UnoCSS 工具类和现有主题变量。全局主题改动检查 `src/theme/settings.ts`、`uno.config.ts` 及主题 store，涉及布局时同时验证亮色、暗色和窄屏。

## 验证

- 使用 `pnpm install --frozen-lockfile` 安装依赖，`pnpm dev` 启动测试模式。若已经安装依赖且需要重装 Git 钩子，执行 `pnpm run prepare`。
- 提交前执行 `pnpm typecheck`。检查代码风格可运行 `pnpm exec vp check <路径>`，Vue 专项规则可运行 `pnpm exec eslint <路径>`。`pnpm fmt` 和 `pnpm lint` 会修改文件，执行后检查差异。
- 按变更范围验证页面访问、权限、请求失败和中英文界面。改动构建或环境配置时，按目标环境执行 `pnpm build` 或 `pnpm build:test`。

## Git 提交

- 使用 `pnpm commit` 交互生成提交信息。需要中文提交时使用 `pnpm commit:zh`。提交格式为 `<type>(<scope>): <subject>`，类型和范围都必填。
- 默认使用英文，标题用祈使句且少于 72 个字符。正文说明变更原因，每行最多 72 个字符。
- 类型允许 `feat`、`feat-wip`、`fix`、`docs`、`typo`、`style`、`refactor`、`perf`、`optimize`、`test`、`build`、`ci`、`chore`、`revert`。
- 范围允许 `projects`、`packages`、`components`、`hooks`、`utils`、`types`、`styles`、`deps`、`release`、`other`。类型和范围以 `packages/scripts/src/locales/index.ts` 为准。
- 提交钩子通过 `vp staged` 检查并修复暂存文件，并通过 `pnpm sa git-commit-verify` 检查提交消息格式。提交前核对暂存内容。

## 上游参考

- [SoybeanAdmin 代码规范](https://docs.soybeanjs.cn/zh/standard/)
- [SoybeanAdmin 官方指南](https://docs.soybeanjs.cn/zh/guide/intro.html)
- [路由创建](https://docs.soybeanjs.cn/zh/guide/router/create.html)、[路由权限](https://docs.soybeanjs.cn/zh/guide/router/dynamic.html)
- [请求使用](https://docs.soybeanjs.cn/zh/guide/request/usage.html)、[对接后端](https://docs.soybeanjs.cn/zh/guide/request/backend.html)
