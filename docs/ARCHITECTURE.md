# 架构说明

## 总体设计

应用采用「渲染循环 + 数据存储 + DOM 覆盖层」三层结构。3D 场景由 Three.js 渲染在底层 canvas 上，所有 UI（卡片、表单、列表、设置）都是叠加在其上的 DOM 元素，便于无障碍与文字动画。

## 模块划分

    src/
    ├── main.ts          组装各模块、接线 UI 与场景、处理会话状态
    ├── config.ts        所有可调参数（星数、半径、时长、长度上限等）
    ├── types.ts         Star / Message / Settings 类型定义
    ├── data/            数据层
    │   ├── stars.ts     程序化生成种子星表（可复现）
    │   ├── db.ts        IndexedDB 封装（Promise 风格）
    │   ├── store.ts     留言内存缓存 + 订阅通知 + 持久化
    │   ├── settings.ts  localStorage 设置读写
    │   └── exportImport.ts  JSON 导出 / 导入 / 归一化
    ├── scene/           3D 场景层
    │   ├── SceneManager.ts    渲染器、场景图、主循环、星移编排
    │   ├── StarField.ts       可交互星星（Points + ShaderMaterial）
    │   ├── BackgroundStars.ts 远处背景星（非交互）
    │   ├── Nebula.ts          程序化星云（相机随动球体）
    │   ├── CameraController.ts  OrbitControls + WASD 漫游 + 相机飞行
    │   ├── HeroStar.ts        星移动画的精灵（Sprite）
    │   ├── Interaction.ts     射线拾取 / 悬停 / 点击判定
    │   ├── PerformanceMonitor.ts FPS 采样
    │   └── QualityManager.ts  自适应画质降级
    ├── shaders/        GLSL 着色器（经 ?raw 导入）
    ├── ui/             DOM 组件（卡片/表单/列表/设置/引导/确认/Toast）
    └── utils/          随机数 / 缓动 / 时间 / 校验 / 音频

## 渲染管线

1. 星场使用单个 THREE.Points，通过 BufferGeometry 携带 position / aSize / aColor / aPhase / aSpeed / aAmp / aState 七组顶点属性，一次 draw call 绘制全部星星。
2. 闪烁在顶点着色器里用 uniform uTime 与每星相位/速度计算，不更新 CPU 缓冲。
3. 有留言 / 悬停 / 隐藏三种状态通过整数属性 aState 在片元着色器里区分着色。
4. 背景星用更简单的着色器单独绘制，数量随画质档位变化。
5. 星云是一个挂在相机上的大球体，片元着色器用 FBM 噪声生成，保证任意视角下都环绕相机。
6. 星移使用一个独立 Sprite（径向渐变光晕贴图），飞向相机后再反向飞回原世界坐标。

## 交互流程

点击星星（无留言）：

    拾取到星星索引 → 锁定相机与交互 → 原星隐藏、HeroStar 飞向相机
    → 到达后显示空状态卡片 → 点「写下留言」→ 打开表单 → 提交
    → 星移返回原位置 → 解除锁定，该星星变为金色有留言状态

点击星星（有留言）：

    同上飞行 → 显示留言卡片（淡入 + 逐行文字）→ 可编辑 / 删除 / 关闭

列表定位：

    留言列表点击条目 → 相机 flyTo 该星附近 → 触发正常的星移 + 卡片流程

## 会话状态机

main.ts 中用 session 记录当前打开状态：{ index, starId, messageId }。

- 无会话：相机与拾取可用
- 有会话：相机锁定、拾取禁用，正在飞行或展示卡片/表单
- 关闭会话：星移返回，恢复相机与拾取

## 数据流

    store（内存 + IndexedDB）
      ├─ 变更后 emit
      ├─ SceneManager.setMessageStars(starIdSet) 更新星场状态
      └─ MessageList.refresh(all) 刷新列表

设置变更：SettingsPanel → onChange → applySettings → SceneManager（闪烁/画质/减少动态/漂移）

## 扩展指南

- 新增星星类型：修改 src/data/stars.ts 的生成逻辑与 src/shaders/stars.*.glsl
- 新增留言字段：修改 types.ts、db.ts、store.ts、validation.ts、MessageForm.ts、MessageCard.ts
- 新增设置项：修改 types.ts 的 Settings、config.ts 默认值、SettingsPanel.ts 的控件、main.ts 的 applySettings
