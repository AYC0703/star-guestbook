# 开发指南

## 环境要求

- 前端：Node.js 18+
- 后端：Node.js 20+，Docker（PostgreSQL）

## 常用命令

前端（根目录）：

    npm install
    npm run dev         # 开发服务器 http://localhost:5173
    npm run build       # 类型检查 + 生产构建 → dist/
    npm run preview     # 预览构建产物

后端（server/）：

    npm install
    npm run dev         # http://localhost:3000
    npm run build       # 编译 → dist/
    npm run typecheck
    npm test
    npm run db:generate
    npm run db:migrate  # 开发环境迁移（改动 schema 后运行）
    npm run db:studio   # Prisma Studio

## 本地全栈联调

1. 起后端：cd server && docker compose up -d && npm run dev
2. 起前端：根目录 npm run dev
3. 前端默认请求 http://localhost:3000，可用环境变量 VITE_API_BASE_URL 覆盖

## 代码约定

前端：

- 严格模式 TypeScript
- 着色器放 src/shaders/*.glsl，通过 ?raw 导入
- UI 组件不直接操作数据，通过回调与 main.ts 通信
- 用户输入一律用 textContent 渲染，避免 XSS

后端：

- 严格模式 TypeScript（NodeNext ESM，导入带 .js 后缀）
- 路由处理器：zod 校验 → 业务逻辑 → 统一响应（ok/fail）
- 数据库访问一律走 Prisma（参数化，防 SQL 注入）
- 环境变量统一在 config/env.ts 用 zod 校验

## 如何添加一个设置项（前端）

1. src/types.ts 的 Settings 加字段
2. src/data/settings.ts 的 defaultSettings 加默认值
3. src/ui/SettingsPanel.ts 加控件并接入 emit()
4. src/main.ts 的 applySettings 应用

## 如何新增一个后端接口

1. server/src/lib/validation.ts 加 zod schema
2. server/src/routes/ 新建或扩展路由
3. server/src/app.ts 挂载路由
4. 若涉及新表，改 prisma/schema.prisma 后 npm run db:migrate

## 如何扩展留言字段

1. 前端 types.ts 的 Message + 后端 schema.prisma 的 Message
2. 后端 validation.ts 的 schema + routes/messages.ts 的 DTO
3. 前端 store.ts、MessageForm.ts、MessageCard.ts 相关处理

## 测试

- 后端：npm test（vitest，覆盖校验/密码/JWT/健康检查）
- 前端：npm run build + 浏览器手工验证（旋转缩放、星移、留言增删改、登录、公开/反应/回复/通知/搜索、导出图片）

## 常见问题

问：为什么看不到有留言的金色星星？
答：有留言的星星为金色微光并缓慢脉动，可在设置中调高「闪烁强度」。

问：数据会不会丢失？
答：未登录时数据在 IndexedDB，清除站点数据会删除，可导出 JSON 备份；登录后数据在云端 PostgreSQL，本地只是离线缓存。

问：怎么在别的设备看到留言？
答：登录同一账号，留言会自动同步到云端，另一台设备登录后即可看到。

问：手机端如何操作？
答：单指旋转、双指缩放/平移、点按星星查看或留言。

问：如何关闭动画？
答：系统开启「减少动态」会自动生效，也可在设置面板手动打开「减少动态效果」。
