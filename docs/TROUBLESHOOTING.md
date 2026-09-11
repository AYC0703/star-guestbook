# 故障排查

## 前端

### 画面全黑 / 看不到星星

- 确认浏览器支持 WebGL2（Chrome 可看 chrome://gpu；Firefox 看 about:support）
- 打开控制台，检查是否有着色器编译错误
- 星表加载失败会自动回退程序化星场；若两者都没有，看网络面板里 catalog/*.json 是否 200

### 星表 404（catalog/*.json 加载失败）

- 确认用 HTTP(S) 访问，而不是 file:// 直接打开 index.html
- 确认 public/catalog/{stars,lines,bounds}.json 存在且已随构建产物部署
- 前端部署在子路径时，构建产物用的是相对路径（base: './'），无需额外配置

### 刷新后留言没了（未登录状态）

- 未登录时留言存 IndexedDB；清除站点数据、无痕模式会导致丢失
- 登录后留言会同步到云端；登录时本地已有留言会自动合并上传

### 登录后看不到之前的留言

- 先确认确实登录成功（右上角显示用户名）
- 私密留言只有本人可见，公开留言才出现在公开列表
- 打开网络面板看 GET /messages 是否 200

### 反复提示未登录 / 一直 401

- 检查后端是否在运行、VITE_API_BASE_URL 是否指对
- 检查后端 CORS_ORIGIN 是否包含前端来源
- 刷新令牌失效后要求重新登录，属正常行为

### 手机端顶栏拥挤 / 按钮难点

- 已在 ≤600px 隐藏「帮助/音效」两个次要按钮，音效可在设置面板开关
- 关闭按钮触控区已放大到 36×36
- 若仍有具体位置拥挤，可继续调整 src/style.css 的移动端媒体查询

## 后端

### docker compose up -d 报 permission denied（docker.sock）

把当前用户加入 docker 组后重新登录：

    sudo usermod -aG docker $USER

或临时 sudo（不推荐长期，会产生 root 属主文件）。

### 启动报 "Database is uninitialized and superuser password is not specified"

容器没有拿到 POSTGRES_PASSWORD，常见于：

1. 用了 docker run 而不是 compose（compose 文件里已内置密码）
2. 之前留下半初始化的数据卷，清掉重建：

    docker compose down -v && docker compose up -d

注意 -v 会删除数据卷（库数据会丢），先备份。

### prisma migrate 报找不到 DATABASE_URL

    cd server
    cp .env.example .env

Prisma CLI 会自动读取 server/.env。

### 改了 schema 后代码报类型错误

    npm run db:generate     # 重新生成 Prisma 客户端
    npm run typecheck

### 端口占用（EADDRINUSE）

    lsof -i :3000

或修改 server/.env 的 PORT。

### 登录/注册返回 429

触发限流（注册 10 次/分、登录 20 次/分），稍后再试。

### 生产启动即退出，提示必须设置 JWT_SECRET

NODE_ENV=production 时不允许用默认密钥，设置强随机 JWT_SECRET 即可。

## 数据库

### 数据卷清空后需要重新迁移

    cd server
    npm run db:deploy

### 想可视化查看数据

    cd server
    npm run db:studio

## 版本控制 / 部署

### SSH 到 GitHub 报 "Bad owner or permissions on /etc/ssh/..."

容器环境里系统 ssh 配置权限异常导致 OpenSSH 拒绝运行，临时绕过：

    GIT_SSH_COMMAND='ssh -F /dev/null -o StrictHostKeyChecking=accept-new -o UserKnownHostsFile=/dev/null' git push github main

### 推送到 GitHub 时需要指定分支映射

本地 master 推到远端 main：

    git push github master:main

## 通用排查顺序

1. 浏览器控制台 + 网络面板
2. 后端日志（hono/logger 输出请求日志）
3. 健康检查：GET /health、GET /health/db
4. 数据可视化：server 下 npm run db:studio
