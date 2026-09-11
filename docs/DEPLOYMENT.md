# 部署与运维

## 1. 部署架构

    浏览器 ──HTTPS──> [静态托管：前端 dist/]
                     └──HTTPS──> [反向代理 Nginx] ──> [后端 Node :3000] ──> [PostgreSQL]

- 前端：纯静态产物（dist/），可放 Nginx / 对象存储 + CDN / 各类静态托管
- 后端：常驻 Node 进程（server/dist/），需反向代理
- 数据库：PostgreSQL（托管或自建）

## 2. 环境要求

| 组件 | 要求 |
|------|------|
| Node.js | 前端 18+；后端 20+ |
| PostgreSQL | 14+（推荐 16） |
| Docker | 可选，用于本地或简单部署数据库 |
| Nginx | 推荐，用于反向代理与 HTTPS |

## 3. 后端部署

### 3.1 环境变量

    NODE_ENV=production
    PORT=3000
    DATABASE_URL=postgresql://user:pass@host:5432/star_guestbook?schema=public
    JWT_SECRET=<至少32位随机字符串，务必修改>
    CORS_ORIGIN=https://your-domain.com
    ACCESS_TOKEN_TTL_SECONDS=900
    REFRESH_TOKEN_TTL_DAYS=30
    STAR_COUNT=5044

说明：NODE_ENV=production 时若 JWT_SECRET 仍是默认值，服务会拒绝启动（防误上生产）。

生成随机密钥：

    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

### 3.2 构建与启动

    cd server
    npm ci
    npm run db:generate
    npm run db:deploy      # 生产迁移：只应用已有迁移，不生成新的
    npm run build
    npm start              # node dist/index.js

### 3.3 常驻运行

systemd（/etc/systemd/system/star-guestbook.service）：

    [Unit]
    Description=star-guestbook-server
    After=network.target

    [Service]
    WorkingDirectory=/srv/star-guestbook/server
    EnvironmentFile=/srv/star-guestbook/server/.env
    ExecStart=/usr/bin/node dist/index.js
    Restart=always
    User=www-data

    [Install]
    WantedBy=multi-user.target

或 pm2：

    pm2 start dist/index.js --name star-guestbook
    pm2 save

### 3.4 反向代理（Nginx）

    server {
      listen 443 ssl http2;
      server_name api.your-domain.com;

      ssl_certificate     /etc/letsencrypt/live/api.your-domain.com/fullchain.pem;
      ssl_certificate_key /etc/letsencrypt/live/api.your-domain.com/privkey.pem;

      location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
      }
    }

注意：后端限流按 x-forwarded-for 取客户端 IP，反向代理必须正确传递该头，否则限流会误判。

## 4. 前端部署

### 4.1 构建

    npm ci
    npm run build          # 产物在 dist/

后端不在同域时，先在项目根目录建 .env：

    VITE_API_BASE_URL=https://api.your-domain.com

### 4.2 静态托管（Nginx）

    server {
      listen 443 ssl http2;
      server_name your-domain.com;
      root /srv/star-guestbook/dist;
      index index.html;

      location / { try_files $uri $uri/ /index.html; }

      location /catalog/ { expires 7d;  add_header Cache-Control "public"; }
      location /assets/  { expires 30d; add_header Cache-Control "public, immutable"; }
    }

注意：
- 构建产物用相对路径（base: './'），可部署在任意子路径。
- 必须通过 HTTP(S) 访问，不要用 file:// 直接打开（星表是运行时 fetch 的）。

## 5. HTTPS

    certbot --nginx -d your-domain.com -d api.your-domain.com

前后端都只走 HTTPS，建议开启 HSTS。

## 6. 数据库备份与恢复

备份：

    pg_dump -U user -h host star_guestbook > backup-$(date +%F).sql

恢复：

    psql -U user -h host star_guestbook < backup-2026-08-24.sql

建议：定时任务每日备份，保留最近 30 天。

## 7. 升级流程

1. 备份数据库
2. 拉取新代码
3. 后端：npm ci → db:generate → db:deploy → build → 重启进程
4. 前端：npm ci → build（覆盖静态目录）
5. 验证：/health、/health/db、首页与登录流程

回滚：切回上一个 tag 的代码重新构建；数据库如需回滚，用备份恢复。

## 8. 部署检查清单

- [ ] JWT_SECRET 已改为强随机值
- [ ] CORS_ORIGIN 已限制为前端域名
- [ ] NODE_ENV=production
- [ ] 数据库迁移已应用（db:deploy）
- [ ] 前端 VITE_API_BASE_URL 指向正确后端
- [ ] 前后端均为 HTTPS
- [ ] /health 与 /health/db 返回正常
- [ ] 反向代理已传 X-Forwarded-For
- [ ] 数据库定时备份已配置
- [ ] 注册 / 登录 / 留言 / 公开浏览 全流程验证通过
