# 更新日志

本项目遵循 [语义化版本](https://semver.org/lang/zh-CN/)，格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。

## [Unreleased]

### 新增

- 移动端适配：窄屏隐藏次要按钮、放大触控区域、对话框支持滚动
- 文档：新增 PRD、API 参考、部署与运维、安全设计、故障排查、更新日志

## [1.0.0] - 2026-08-24

首个完整版本：前端三维星图 + 后端社区能力的完整闭环。

### 新增

- 后端（Hono + Prisma + PostgreSQL）
  - Phase 0：服务骨架、健康检查、统一响应与错误处理、请求日志
  - Phase 1：用户注册/登录/登出，bcrypt 密码哈希，JWT 访问令牌 + 可轮换刷新令牌，留言 CRUD 与归属校验
  - Phase 2：前端接入后端，登录注册界面，登录后云端同步与本地留言自动合并
  - Phase 3a：公开留言、多表情回应（❤️ 👍 ✨ 🌟 🔥 💫）
  - Phase 3b：单层回复、站内通知
  - Phase 3c：公开留言全文搜索
  - 限流、zod 参数校验、输入文本清理
- 文档：架构说明、数据模型、开发指南、性能说明、后端 README

### 变更

- 测试框架升级 vitest 到 v4

## [0.3.0] - 2026-08-24

社区功能阶段（对应 Phase 3a–3c）。

### 新增

- 公开留言：留言可标记为公开，所有访客（含未登录）可浏览
- 多种 emoji 回应，每人每条留言每种表情限一次（唯一约束）
- 回复功能：单层回复结构
- 站内通知：被回应/被回复时产生通知，前端 30 秒轮询展示未读角标
- 公开留言搜索接口与搜索对话框
- 数据库迁移：replies + notifications

## [0.2.0] - 2026-08-24

后端接入阶段（对应 Phase 0–2）。

### 新增

- 后端骨架：Hono + @hono/node-server、Prisma ORM、PostgreSQL
- 用户认证：注册、登录、登出、刷新令牌；bcryptjs 哈希；jose 签发 HS256 JWT
- 访问令牌 15 分钟、刷新令牌 30 天且入库只存 sha256 哈希，刷新时轮换
- 留言 CRUD 接口与 JWT 鉴权中间件、可选鉴权中间件
- 注册/登录限流（进程内固定窗口）
- 前端 API 客户端：统一 BASE_URL、ApiError、401 自动刷新重试
- 前端登录/注册对话框、会话恢复、云端同步
- 登录时把本地已有留言自动合并上传到云端
- 数据库迁移：users、messages + refresh_tokens

## [0.1.0] - 2026-08-23

纯前端三维星图留言板首个可用版本。

### 新增

- Three.js 沉浸式三维星图：单次 draw call 渲染星点（THREE.Points + 自定义 ShaderMaterial）
- 真实星表：BSC5（d3-celestial stars.6.json）中 ≤6 等星共 5044 颗，RA/Dec 映射到天球，B–V 色指数映射真实颜色
- 星点亮度与大小按真实星等缩放
- 星座连线与星座边界线（可开关）
- 星点闪烁效果（频率与强度可调）
- OrbitControls 环绕与缩放，星点拾取（Raycaster，阈值随距离缩放）
- 留言增删改查，本地持久化（IndexedDB）
- 点击星点锚定留言，留言卡片展示
- 导出留言卡片为图片，支持 7 种比例、文本截断省略号、实时预览
- 设置面板：显示选项、星空亮度、闪烁参数
- 导出/导入 JSON 备份、清空本地数据
- 音效与首次进入引导
- 输入与导入文本清理（移除控制字符与 Unicode 双向控制符）防注入

### 移除

- 星座命名功能（保留连线与边界，不显示星座名称）

[Unreleased]: https://gitee.com/an-yunchen/star-guestbook/compare/1.0.0...develop
[1.0.0]: https://gitee.com/an-yunchen/star-guestbook/releases/tag/1.0.0
[0.3.0]: https://gitee.com/an-yunchen/star-guestbook/releases/tag/0.3.0
[0.2.0]: https://gitee.com/an-yunchen/star-guestbook/releases/tag/0.2.0
[0.1.0]: https://gitee.com/an-yunchen/star-guestbook/releases/tag/0.1.0
