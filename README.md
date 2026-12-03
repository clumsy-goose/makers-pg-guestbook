# Makers PostgreSQL · Next.js Starter

基于 **Next.js App Router** 与 **EdgeOne Makers PostgreSQL** 的全栈示例模板：

- **部署自动建表**：通过 `edgeone.json` 声明 `db/migrations`，绑定数据库后由 CI 自动执行幂等建表与行级安全策略（RLS）。
- **统一注册与登录**：`POST /api/auth` 自动识别邮箱——未注册则创建账号并登录，已注册则校验密码登录；成功后在本页展示登录态并通过 `GET /api/auth` 做 RLS 会话核验。
- **中英文切换**：顶栏支持一键切换中文 / English，无刷新实时生效。
- **保留扩展接口**：后端完整保留 `/api/register`、`/api/login` 与受 RLS 约束的 `/api/messages` CRUD 路由。

- 在线体验：<https://makers-pg-guestbook.edgeone.cool>
- 客户端 SDK：[`@edgeone/makers-pg`](https://www.npmjs.com/package/@edgeone/makers-pg)

## 架构概览

```text
Browser ──(email + password)──▶ POST /api/auth ──(sk_)──▶ Data API ──▶ users / credentials
   │                                  │  (auto sign-up if new, verify password if existing)
   │◀──────────── User JWT ───────────┘  (minted via accessToken(), sub = user.id)
   │
   ├──(Bearer JWT)──▶ GET /api/auth     ──(pk_ + JWT)──▶ users    (in-place RLS verification)
   └──(Bearer JWT)──▶ /api/messages     ──(pk_ + JWT)──▶ messages (retained RLS-protected API)
```

| 凭证 | 数据库角色 | 用途 | 存放位置 |
| --- | --- | --- | --- |
| 私钥 `sk_` (`MY_PG_SECRET_KEY`) | `service_role`，绕过 RLS | 查询邮箱、写入密码哈希、核验登录、签发 JWT | 仅限服务端环境变量，绝不下发浏览器 |
| 公钥 `pk_` (`MY_PG_PUBLISHABLE_KEY`) + JWT | `authenticated`，受 RLS 约束 | `GET /api/auth` 会话核验与 `/api/messages` 读写 | `pk_` 可公开；JWT 随请求头携带 |

## 快速开始

前置条件：Node.js 20.6+、[EdgeOne CLI](https://www.npmjs.com/package/edgeone)（`npm i -g edgeone`）。

### 1. 安装依赖并开通数据库

```bash
npm install
MAKERS_API_TOKEN='<你的 Token>' npm run provision
```

`scripts/provision.mjs` 会自动完成建库、执行 `db/migrations/*.sql`（幂等建表、GRANT 与 RLS）、获取密钥、绑定项目并生成本地 `.env`：

```bash
MY_PG_URL=https://makers-xxxxxxxx.ap-guangzhou.pg.edgeone.site/rest/v1
MY_PG_PUBLISHABLE_KEY=pk_...
MY_PG_SECRET_KEY=sk_...
```

可选环境变量：`MAKERS_API`、`DB_NAME`、`DB_DISPLAY_NAME`、`DB_REGION`、`PROJECT_ID`、`ALIAS`（默认 `MY_PG`）。

### 2. 本地启动与验证

```bash
npm run dev
```

打开 <http://localhost:3000> 即可体验统一注册登录与中英文切换。另开终端可运行全链路回归测试：

```bash
npm run e2e
# 或对线上已部署地址验证：
# BASE_URL=https://<your-site> npm run e2e
```

### 3. 部署到 EdgeOne Makers

在 EdgeOne Makers 控制台导入本仓库（框架自动识别为 Next.js），创建并绑定 PostgreSQL 数据库后触发部署；或使用 CLI：

```bash
edgeone makers deploy -n <你的项目名>
```

绑定数据库后，平台会自动注入 `MY_PG_*` 环境变量，并由 CI 按 `edgeone.json` 自动执行 `db/migrations/*.sql` 完成初始化，无需提交或上传 `.env`。

## 目录结构

| 路径 | 说明 |
| --- | --- |
| `edgeone.json` | 声明 PostgreSQL 迁移目录 `db/migrations`，部署时由 CI 自动执行 |
| `db/migrations/0001_init.sql` | 幂等表结构（`users` / `credentials` / `messages`）、GRANT 与 RLS 策略 |
| `src/app/api/auth/route.ts` | 统一认证（`POST` 注册/登录）与会话核验（`GET` RLS） |
| `src/app/api/register/route.ts` | 兼容保留：独立注册接口 |
| `src/app/api/login/route.ts` | 兼容保留：独立登录接口 |
| `src/app/api/messages/route.ts` | 兼容保留：受 RLS 约束的留言 CRUD 接口 |
| `src/lib/pg.ts` `src/lib/i18n.ts` | Makers PG 客户端封装、scrypt 哈希与中英文词典 |
| `src/components/` | 页面壳层、统一认证卡片与代码预览组件 |
| `public/fonts/` | 自托管 Geist 字体（SIL OFL 1.1，见 `public/fonts/OFL.txt`） |
| `scripts/provision.mjs` `scripts/e2e.mjs` | 数据库开通脚本与端到端回归脚本 |

## 开源协议

源码采用 [MIT License](./LICENSE)；`public/fonts/` 下的 Geist 字体遵循 [SIL Open Font License 1.1](./public/fonts/OFL.txt)。
