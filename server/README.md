# star-guestbook-server

星语留言后端（Phase 0 骨架）。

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

    npm run dev

## 验证

- curl http://localhost:3000/health
- curl http://localhost:3000/health/db

## 常用命令

- npm run dev        开发模式（tsx watch）
- npm run build      编译到 dist/
- npm start          运行编译产物
- npm run typecheck  类型检查
- npm test           单元测试
- npm run db:studio  Prisma Studio 可视化

## 目录结构

    server/
    ├── src/
    │   ├── index.ts           入口，启动服务
    │   ├── app.ts             app 组装
    │   ├── config/env.ts      环境变量校验
    │   ├── db/client.ts       Prisma 单例
    │   ├── middleware/        错误处理、日志
    │   ├── routes/health.ts   健康检查
    │   └── lib/response.ts    统一响应格式
    ├── prisma/schema.prisma   数据模型
    ├── docker-compose.yml     PostgreSQL
    └── test/health.test.ts    单元测试
