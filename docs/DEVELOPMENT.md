# 开发指南

## 环境要求

- Node.js 18+
- npm 8+

## 常用命令

    npm install        # 安装依赖
    npm run dev        # 启动开发服务器（默认 http://localhost:5173）
    npm run build      # 类型检查 + 生产构建，产物在 dist/
    npm run preview    # 本地预览构建产物

## 代码约定

- 全部 TypeScript 严格模式（strict: true）
- 着色器放在 src/shaders/*.glsl，通过 ?raw 后缀导入为字符串
- UI 组件不直接操作数据，通过回调与 main.ts 通信
- 用户输入一律用 textContent 渲染，避免 XSS

## 如何添加一个设置项

1. 在 src/types.ts 的 Settings 里加字段
2. 在 src/data/settings.ts 的 defaultSettings 里加默认值
3. 在 src/ui/SettingsPanel.ts 里加控件并接入 emit()
4. 在 src/main.ts 的 applySettings 里把设置应用到场景

## 如何新增一类星星

1. 修改 src/data/stars.ts 的生成逻辑（颜色/尺寸/分布）
2. 需要新的着色表现时修改 src/shaders/stars.*.glsl
3. 状态扩展可在 StarField 中新增 aState 取值并同步着色器分支

## 如何扩展留言字段

1. 修改 types.ts 的 Message 接口
2. 修改 db.ts（如需要新索引）、store.ts 的 add/update
3. 修改 validation.ts 的校验
4. 修改 MessageForm.ts 与 MessageCard.ts 的表单/展示

## 测试建议

- 存储与校验逻辑（db / store / validation / exportImport）可抽离为纯函数做单元测试
- 交互与渲染建议用浏览器手工验证：旋转缩放、点击星移、留言增删改、导入导出、降级

## 常见问题

问：为什么看不到有留言的金色星星？
答：有留言的星星为金色微光并缓慢脉动，可在设置中调高「闪烁强度」使其更明显。

问：数据会不会丢失？
答：数据存在 IndexedDB，清除浏览器站点数据会删除。建议定期用设置面板导出 JSON 备份。

问：手机端如何操作？
答：单指旋转、双指缩放/平移、点按星星查看或留言。

问：如何关闭动画？
答：系统开启「减少动态」会自动生效，也可在设置面板手动打开「减少动态效果」。
