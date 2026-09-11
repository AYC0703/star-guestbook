# 星语留言 · Star Guestbook

一款具有沉浸式 3D 星图交互效果的天文风格留言应用，前后端全栈。
在真实星空（5044 颗亮星）中漫游，点击星星查看或写下留言；支持账号注册登录、多设备云端同步，以及公开留言、emoji 反应、回复、通知、搜索等社区功能。

## 功能特性

前端：

- 3D 星图场景：基于耶鲁亮星星表（BSC5）的真实星空，约 5000 颗 ≤6 等恒星（全部可留言），叠加程序化星云与背景星
- 星座系统：星座连线、星座边界线（两者可独立开关）
- 视角控制：鼠标拖拽旋转、滚轮缩放、右键平移，键盘 WASD / 方向键漫游，触摸手势支持
- 星移动画 + 留言卡片淡入 + 文字逐行显示
- 状态标识：有留言的星星呈金色微光并缓慢脉动
- 视觉效果：亮度分级、随机闪烁（频率/强度可调）、星云、星空缓慢漂移
- 性能：实时 FPS 监控 + 自适应降级（画质档位 自动/低/中/高）
- 无障碍：prefers-reduced-motion、键盘导航、Escape 关闭、焦点管理
- 留言导出为图片（7 种比例 + 截断省略号可选）

后端（可选，登录后启用）：

- 账号系统：注册 / 登录 / 登出 / 会话恢复（JWT access + refresh）
- 留言 CRUD：创建 / 查看 / 编辑 / 删除
- 多端同步：登录后云端为主，本地留言自动合并上传
- 公开留言：可设为公开，供他人浏览
- 社区：emoji 反应、回复、通知、搜索

## 技术栈

前端：

- TypeScript + Vite
- Three.js（WebGL2，自定义 ShaderMaterial 着色器）
- IndexedDB（本地缓存）+ localStorage（设置）

后端（server/）：

- Node.js + TypeScript + Hono
- Prisma ORM + PostgreSQL
- jose（JWT）、bcryptjs（密码哈希）、zod（校验）

## 数据来源

- 恒星：耶鲁亮星星表 BSC5（d3-celestial 的 stars.6.json，5044 颗、≤6 等），按视星等排序
- 星座连线 / 边界：d3-celestial 星座数据（IAU 88 星座）
- 目录数据由 scripts/build-catalog.mjs 预处理生成，位于 public/catalog/，运行时懒加载

## 快速开始

### 仅前端（本地模式，无需账号）

环境要求：Node.js 18+，现代浏览器。

    npm install
    npm run dev          # http://localhost:5173

### 全栈（前端 + 后端）

1. 启动后端（需 Docker 起 PostgreSQL）：

    cd server
    docker compose up -d
    npm install
    cp .env.example .env
    npm run db:generate
    npm run db:migrate
    npm run dev          # http://localhost:3000

2. 另开终端启动前端：

    npm install
    npm run dev          # http://localhost:5173

前端默认请求 http://localhost:3000，可通过环境变量 VITE_API_BASE_URL 覆盖（在项目根目录建 .env 设置）。

### 生产构建

    npm run build                  # 前端产物在 dist/
    cd server && npm run build     # 后端产物在 server/dist/

## 操作说明

- 旋转视角：鼠标左键拖拽（触摸：单指拖拽）
- 缩放：鼠标滚轮（触摸：双指捏合）
- 平移：鼠标右键拖拽（触摸：双指移动）
- 漫游：键盘 W / A / S / D 或方向键，Q / E 上下，Shift 加速
- 点击星星：查看 / 写下留言
- 登录后：可公开留言、反应、回复、查看通知、搜索
- Escape：关闭当前弹层

## 目录结构

    star-guestbook/
    ├── src/                     # 前端源码
    │   ├── api/                 # API 客户端与认证状态
    │   ├── data/                # 数据层（星表、IndexedDB、存储、设置、导入导出）
    │   ├── scene/               # 3D 场景（星场、相机、交互、性能、降级）
    │   ├── shaders/             # GLSL 着色器
    │   ├── ui/                  # UI 组件
    │   └── utils/               # 工具函数
    ├── server/                  # 后端源码（见 server/README.md）
    ├── public/catalog/          # 预处理星表数据
    ├── scripts/                 # 构建脚本
    ├── docs/                    # 开发文档
    └── index.html

## 数据与隐私

- 未登录：留言仅保存在浏览器本地 IndexedDB，不上传服务器。
- 登录后：留言存储在服务端 PostgreSQL，本地 IndexedDB 作离线缓存；本地留言会自动合并上传到云端。
- 公开留言对所有人可见，私密留言仅自己可见。
- 可在设置面板导出留言 JSON 备份。

## 浏览器支持

Chrome、Firefox、Safari、Edge 最新版（需支持 WebGL2 与 IndexedDB）。

## 文档

产品与接口：

- docs/PRD.md —— 产品需求文档（目标、功能需求、验收标准）
- docs/API.md —— 后端 API 参考（鉴权、接口、示例、错误码）

架构与实现：

- docs/ARCHITECTURE.md —— 架构说明
- docs/DATA_MODEL.md —— 数据模型
- docs/PERFORMANCE.md —— 性能与优化
- docs/DEVELOPMENT.md —— 开发指南
- server/README.md —— 后端说明

运维与安全：

- docs/DEPLOYMENT.md —— 部署与运维（构建、反向代理、备份、升级）
- docs/SECURITY.md —— 安全设计说明（认证、注入防护、隐私、加固建议）
- docs/TROUBLESHOOTING.md —— 常见问题排查
- CHANGELOG.md —— 版本更新日志

## License

MIT
