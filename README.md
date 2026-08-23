# 星语留言 · Star Guestbook

一款具有沉浸式 3D 星图交互效果的天文风格留言记录网页应用。
在 1600 颗可交互的星星中漫游，点击星星查看或写下留言，所有数据保存在本地浏览器。

## 功能特性

- 3D 星图场景：基于耶鲁亮星星表（BSC5）的真实星空，约 5000 颗 ≤6 等恒星（全部可留言），叠加程序化星云与背景星
- 星座系统：星座连线、星座命名、星座边界线（三者可独立开关）
- 视角控制：鼠标拖拽旋转、滚轮缩放、右键平移，键盘 WASD / 方向键漫游，触摸设备手势支持
- 星移动画：点击星星后，星星平滑飞向视角（0.8–1.2 秒），随后留言卡片淡入（0.3–0.5 秒），文字逐行显示
- 留言系统：创建 / 查看 / 编辑 / 删除，含作者、时间戳与内容，本地持久化
- 状态标识：有留言的星星呈金色微光并缓慢脉动，无留言的星星保持原色
- 数据验证：内容非空且不超过 500 字，作者名不超过 50 字
- 视觉效果：亮度分级、随机闪烁（频率/强度可调）、星云背景、星空缓慢漂移
- 性能：实时 FPS 监控 + 自适应降级（画质档位 自动/低/中/高）
- 无障碍：prefers-reduced-motion、键盘导航、Escape 关闭、焦点管理
- 数据管理：留言列表、搜索过滤、JSON 导出/导入、清空数据
- 氛围音效：Web Audio 合成的低沉环境声（默认关闭，可开关）

## 技术栈

- TypeScript + Vite
- Three.js（WebGL2，自定义 ShaderMaterial 着色器）
- IndexedDB（留言持久化）+ localStorage（设置）

## 数据来源

- 恒星：耶鲁亮星星表 BSC5（d3-celestial 的 stars.6.json，5044 颗、≤6 等），按视星等排序
- 星座连线 / 边界 / 命名：d3-celestial 星座数据（IAU 88 星座）
- 目录数据由 scripts/build-catalog.mjs 预处理生成，位于 public/catalog/，运行时懒加载

## 快速开始

环境要求：Node.js 18+，现代浏览器（Chrome / Firefox / Safari / Edge 最新版）。

安装依赖：

    npm install

开发模式（热更新）：

    npm run dev

生产构建（产物输出到 dist/ 目录）：

    npm run build

本地预览构建产物：

    npm run preview

## 操作说明

- 旋转视角：鼠标左键拖拽（触摸：单指拖拽）
- 缩放：鼠标滚轮（触摸：双指捏合）
- 平移：鼠标右键拖拽（触摸：双指移动）
- 漫游：键盘 W / A / S / D 或方向键，Q / E 上下移动，Shift 加速
- 点击星星：查看或写下留言
- Escape：关闭当前弹层

## 目录结构

    star-guestbook/
    ├── src/
    │   ├── main.ts              # 应用入口与接线
    │   ├── config.ts            # 全局配置常量
    │   ├── types.ts             # 核心数据类型
    │   ├── style.css            # 全局样式
    │   ├── data/                # 数据层（星表、IndexedDB、存储、设置、导入导出）
    │   ├── scene/               # 3D 场景（星场、相机、交互、性能、降级）
    │   ├── shaders/             # GLSL 着色器
    │   ├── ui/                  # UI 组件
    │   └── utils/               # 工具函数
    ├── docs/                    # 开发文档
    ├── index.html
    └── package.json

## 数据与隐私

所有留言仅保存在你浏览器的 IndexedDB 中，不上传任何服务器。可通过设置面板导出为 JSON 文件备份或迁移。

## 浏览器支持

Chrome、Firefox、Safari、Edge 最新版本（需支持 WebGL2 与 IndexedDB）。

## 文档

- docs/ARCHITECTURE.md —— 架构说明
- docs/DATA_MODEL.md —— 数据模型
- docs/PERFORMANCE.md —— 性能与优化
- docs/DEVELOPMENT.md —— 开发指南

## License

MIT
