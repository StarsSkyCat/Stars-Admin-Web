# Stars Admin Web

Stars Admin Web 是基于 SoybeanAdmin 2.3（Naive UI 版）的后台管理前端。项目使用 Vue 3、TypeScript、Vite 8（通过 Vite+）、Pinia、Vue Router 和 UnoCSS，依赖由 pnpm workspace 管理。

## 本地开发

建议使用 Node.js 24.11 或更新的 24.x 版本，pnpm 使用 `package.json` 锁定的 `12.23.0`。

```bash
pnpm install --frozen-lockfile
pnpm dev
```

开发服务器默认地址为 `http://localhost:9527`。`pnpm dev` 加载 `.env.test`，`pnpm dev:prod` 加载 `.env.prod`。开发代理将 `/api` 转发到 Stars-Admin 后端 `http://127.0.0.1:8080`，保留 `/api` 前缀。联调时可在 `.env.test.local` 中覆盖 `VITE_SERVICE_BASE_URL`。生产默认访问同源 `/api`，由部署服务器转发。

启动后端后，用 `curl -fsS http://localhost:9527/api/health/ready` 验证代理。用户登录、验证码和菜单权限均来自后端接口。

## 常用命令

| 命令                    | 用途                                                         |
| ----------------------- | ------------------------------------------------------------ |
| `pnpm exec vp test run` | 运行表格与认证回归测试                                       |
| `pnpm typecheck`        | 检查 TypeScript 和 Vue 类型                                  |
| `pnpm lint`             | 检查并自动修复代码                                           |
| `pnpm fmt`              | 格式化项目文件                                               |
| `pnpm build`            | 生成生产构建                                                 |
| `pnpm build:test`       | 生成测试环境构建                                             |
| `pnpm preview`          | 在 `http://localhost:9725` 预览 `dist/` 中的最近一次构建结果 |

## 列表与权限刷新

业务页面使用 `src/hooks/business/table.ts` 复用框架的表格 hooks。提交查询后，分页、刷新和导出共用已提交的筛选条件。更换结果集时清空勾选，批量操作限当前结果集。

登录和恢复会话时获取本人信息。后续导航最多复用 15 秒，窗口重新聚焦、令牌轮换、用户或权限变更、接口返回 403 后，下次进入受保护页面会重新读取。菜单编辑成功后立即刷新导航。实际操作权限由后端逐次校验。

## 开发文档

- [项目开发约定](./AGENTS.md)
- [SoybeanAdmin 官方指南](https://docs.soybeanjs.cn/zh/guide/intro.html)
- [SoybeanAdmin 代码规范](https://docs.soybeanjs.cn/zh/standard/)

项目使用 [MIT 许可证](./LICENSE)。
