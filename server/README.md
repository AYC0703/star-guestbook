# star-guestbook-server

星语留言后端：账号认证、留言 CRUD、公开留言、emoji 反应、回复、通知、搜索。

## 技术栈

- Node.js + TypeScript + Hono
- Prisma ORM + PostgreSQL
- jose（JWT）、bcryptjs（密码哈希）、zod（校验）

## 环境要求

- Node.js >= 20
- Docker（本地运行 PostgreSQL）

## 快速开始

1. 启动数据库：

    docker compose up -d

2. 安装依赖：

    npm install

3. 准备环境变量：

    cp .env.example .env

4. 生成 Prisma 客户端并建表：

    npm run db:generate
    npm run db:migrate

5. 启动开发服务：

    npm run dev            # http://localhost:3000

## API 一览

统一响应格式：成功 { data: ... }，失败 { error: { code, message } }。

认证（/auth）：

    POST /auth/register    注册
    POST /auth/login       登录，返回 access + refresh token
    POST /auth/refresh     刷新 token（轮换）
    POST /auth/logout      登出（撤销 refresh）
    GET  /auth/me          当前用户

留言（/messages，需登录）：

    GET    /messages                       我的留言（分页，可按 starId 过滤）
    POST   /messages                       写留言（可带 isPublic）
    POST   /messages/import                批量导入（本地留言迁移）
    PATCH  /messages/:id                   改（content / author / isPublic）
    DELETE /messages/:id                   删
    POST   /messages/:id/reactions         反应（body: { emoji }）
    DELETE /messages/:id/reactions         取消反应
    GET    /messages/:id/replies           回复列表（需登录）
    POST   /messages/:id/replies           发回复（需登录）
    DELETE /messages/:id/replies/:replyId  删回复（需登录）

公开（无需登录）：

    GET /stars/:starId/messages   某颗星的公开留言（登录后带"我的反应"）
    GET /search?q=                搜索公开留言（内容/作者模糊匹配）

通知（/notifications，需登录）：

    GET  /notifications              我的通知（分页）
    GET  /notifications/unread-count 未读数
    POST /notifications/read-all     全部已读

健康检查：

    GET /health
    GET /health/db

## 环境变量（.env）

- NODE_ENV：development / test / production
- PORT：默认 3000
- DATABASE_URL：PostgreSQL 连接串
- JWT_SECRET：JWT 签名密钥（生产必须设置，≥32 字符）
- ACCESS_TOKEN_TTL_SECONDS：默认 900（15 分钟）
- REFRESH_TOKEN_TTL_DAYS：默认 30
- STAR_COUNT：星星数量上限（默认 5044）
- CORS_ORIGIN：允许的来源，默认 *

## 常用命令

- npm run dev          开发（tsx watch）
- npm run build        编译到 dist/
- npm start            运行编译产物
- npm run typecheck    类型检查
- npm test             单元测试
- npm run db:generate  生成 Prisma 客户端
- npm run db:migrate   开发环境迁移
- npm run db:deploy    生产环境迁移
- npm run db:studio    Prisma Studio

## 目录结构

    server/
    ├── src/
    │   ├── index.ts                 入口，启动服务
    │   ├── app.ts                   app 组装与中间件（CORS/限流/路由挂载）
    │   ├── config/env.ts            环境变量校验
    │   ├── db/client.ts             Prisma 单例
    │   ├── lib/                     密码/token/校验/统一响应/DTO
    │   ├── middleware/              认证/可选认证/限流/错误处理
    │   └── routes/                  auth/messages/stars/notifications/search/health
    ├── prisma/schema.prisma         数据模型
    ├── prisma/migrations/           数据库迁移
    ├── docker-compose.yml           PostgreSQL
    └── test/                        单元测试
