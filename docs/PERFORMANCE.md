# 性能与优化

## 目标

以 60fps 为目标；当设备性能不足时自动降级以维持流畅，而非硬性保证。

## 渲染优化

- 全部星星合并为单个 THREE.Points，一次 draw call 完成
- 闪烁在 GPU 顶点着色器计算，CPU 侧不逐帧更新顶点
- 使用 AdditiveBlending + 关闭 depthWrite，避免透明排序与深度开销
- 星云、背景星、光晕贴图均程序化生成，零外部资源加载
- 关闭 frustum culling（星场包裹相机，避免错误的剔除）

## 拾取优化

- 仅在指针移动/抬起时做 raycast，不做逐帧拾取
- 射线阈值随相机距离自适应（约 1.5% 视角），兼顾远近星的可点性

## 自适应降级（QualityManager）

三个画质档位：

    low    像素比 0.9、背景星 1200、关闭星云、星点尺寸 0.7x
    medium 像素比 1.4、背景星 2200、开启星云、星点尺寸 0.85x
    high   像素比 2.0、背景星 3000、开启星云、星点尺寸 1.0x

自动模式逻辑：

- FPS 持续低于 42 达 2 秒 → 降一档（冷却 3 秒）
- FPS 持续高于 55 达 8 秒 → 升一档（冷却 8 秒）
- 像素比始终不超过设备 devicePixelRatio

## 性能监控

- rAF 帧间隔采样（滚动平均 90 帧）计算 FPS
- 右下角实时显示 FPS 与当前档位

## 移动端

- canvas 设置 touch-action: none，viewport 禁止缩放
- OrbitControls 原生支持单指旋转 / 双指缩放与平移
- 像素比上限随档位收缩，降低发热降频风险
- 页面隐藏时 rAF 自动暂停（浏览器行为）

## 浏览器兼容

- 需 WebGL2（Three.js r160 默认）。Chrome / Firefox / Safari / Edge 最新版均支持
- 仅用指针事件，统一鼠标与触摸
- 尊重 prefers-reduced-motion，并允许手动开启「减少动态效果」

## 后端性能

- Prisma 连接池（默认即可，生产可调连接数）
- 列表 / 公开留言 / 搜索 / 通知均分页（limit/offset，单页上限 100）
- 关键查询建索引：messages(starId, isPublic)、messages(userId, createdAt)、replies(messageId, createdAt)、notifications(userId, read, createdAt)
- 登录 / 注册接口有内存版限流（防暴力破解）
- 密码 bcrypt（成本 10），JWT 无状态校验
