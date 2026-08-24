# 架构说明

## 总体设计

前后端分离的全栈应用：

- 前端（根目录 src/）：Vite + TypeScript + Three.js。3D 场景渲染在底层 canvas，UI 是叠加其上的 DOM；未登录时数据存本地 IndexedDB，登录后走后端 API。
- 后端（server/）：Node.js + TypeScript + Hono + Prisma + PostgreSQL，提供账号、留言、社区等 REST API。

## 前端模块划分

    src/
    ├── main.ts          组装各模块、接线 UI 与场景、会话状态、云端同步
    ├── api/             API 客户端（client.ts）与认证状态（auth.ts）
    ├── config.ts        所有可调参数
    ├── types.ts         Star / Message / Settings 类型
    ├── data/            数据层
    │   ├── stars.ts     程序化星场（回退）
    │   ├── catalog.ts   星表加载、坐标/色温/星等换算
    │   ├── db.ts        IndexedDB 封装
    │   ├── store.ts     留言内存缓存 + 订阅 + 本地持久化
    │   ├── settings.ts  localStorage 设置
    │   └── exportImport.ts JSON 导入导出
    ├── scene/           3D 场景
    │   ├── SceneManager.ts    渲染器/场景图/主循环/星移编排
    │   ├── StarField.ts       可交互星星（Points + ShaderMaterial）
    │   ├── BackgroundStars.ts 远处背景星
    │   ├── Nebula.ts          程序化星云
    │   ├── CameraController.ts OrbitControls + WASD + 飞行
    │   ├── HeroStar.ts        星移动画精灵
    │   ├── Interaction.ts     射线拾取/悬停/点击
    │   ├── PerformanceMonitor.ts FPS 采样
    │   ├── QualityManager.ts  自适应降级
    │   └── Constellation*.ts  星座连线/边界
    ├── shaders/        GLSL 着色器（?raw 导入）
    ├── ui/             DOM 组件（卡片/表单/列表/登录/搜索/通知/导出/设置…）
    └── utils/          随机数/缓动/时间/校验/音频

## 后端模块划分

    server/src/
    ├── index.ts        入口，启动服务
    ├── app.ts          组装：logger、CORS、限流、路由挂载、错误处理
    ├── config/env.ts   zod 校验环境变量
    ├── db/client.ts    Prisma 单例
    ├── lib/            password（bcrypt）/ token（JWT）/ validation（zod）/ response / message-dto
    ├── middleware/     auth（必登录）/ optional-auth / rate-limit / error-handler
    └── routes/         auth / messages / stars / notifications / search / health

## 后端分层

    HTTP 请求
      → Hono 路由
      → 中间件（CORS → 限流 → 认证/可选认证）
      → 路由处理器（校验 + 业务逻辑）
      → Prisma ORM
      → PostgreSQL

- 认证：JWT access（15 分钟）+ refresh（30 天，只存 sha256 哈希，可撤销/轮换）
- 密码：bcrypt 哈希（成本 10）
- 校验：zod 服务端强制
- 统一响应：{ data } / { error: { code, message } }
- 通知：有人回复或首次反应时，给留言作者生成通知

## 渲染管线（前端）

1. 星场用单个 THREE.Points，一次 draw call 绘制全部星星，顶点属性含 position/aSize/aColor/aPhase/aSpeed/aAmp/aBrightness/aState。
2. 闪烁在顶点着色器用 uTime 与每星相位/速度计算，并同步调制 gl_PointSize 与透明度。
3. 有留言/悬停/隐藏通过整数属性 aState 在片元着色器区分着色。
4. 背景星用更简单着色器单独绘制，数量随画质档位变化。
5. 星云是挂在相机上的大球体，片元着色器用 FBM 噪声生成。
6. 星移用独立 Sprite（径向渐变光晕贴图）飞向相机再飞回。

## 交互流程

点击星星：拾取 → 锁定相机与交互 → HeroStar 飞向相机 → 显示卡片（我的留言 / 空状态 + 公开留言列表）→ 可编辑/删除/导出/公开切换/反应/回复 → 星移返回。

列表定位 / 搜索定位 / 通知定位：相机 flyTo 该星附近 → 触发正常星移 + 卡片流程。

## 会话状态机

main.ts 用 session 记录：{ index, starId, messageId }。

- 无会话：相机与拾取可用
- 有会话：相机锁定、拾取禁用，展示卡片/表单
- 关闭会话：星移返回，恢复相机与拾取

## 数据流

未登录：

    store（内存 + IndexedDB）→ emit → SceneManager 更新星场 + MessageList 刷新

登录后：

    增删改 → API 客户端 → 后端 → 成功后 syncCloud() 拉云端 → store.replaceAll → UI 刷新
    登录/恢复会话 → 本地留言自动合并上传 → syncCloud

设置变更：SettingsPanel → onChange → applySettings → SceneManager（闪烁/画质/减少动态/漂移/星座开关）。

## 扩展指南

- 新增星星类型：修改 src/data/stars.ts 与 src/shaders/stars.*.glsl
- 新增留言字段：前端 types.ts + 后端 schema.prisma + validation + 相关 UI
- 新增设置项：types.ts 的 Settings + settings.ts 默认值 + SettingsPanel 控件 + main.ts 的 applySettings
- 新增后端接口：server/src/routes 下新建路由并在 app.ts 挂载
