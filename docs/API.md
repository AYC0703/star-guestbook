# 后端 API 参考

默认地址：http://localhost:3000（可用环境变量 PORT 调整）。
前端通过 VITE_API_BASE_URL 指向该地址。

## 1. 通用约定

### 响应格式

所有接口返回统一结构。

成功：

    { "data": { ... } }

失败：

    { "error": { "code": "ERROR_CODE", "message": "人类可读的错误信息" } }

### 认证

除公开接口外，均需在请求头携带访问令牌：

    Authorization: Bearer <accessToken>

- accessToken 有效期默认 900 秒（15 分钟）
- refreshToken 有效期默认 30 天，用于换取新令牌（轮换）
- access 过期时接口返回 401，前端会自动用 refresh 换新令牌并重试一次

### 分页

列表类接口统一支持：

    limit    每页条数，1–100，默认 50
    offset   偏移量，≥0，默认 0

响应中带 total / limit / offset。

### 通用错误码

| code | HTTP | 说明 |
|------|------|------|
| VALIDATION_ERROR | 400 | 参数校验失败（message 含具体原因） |
| UNAUTHORIZED | 401 | 未登录或令牌失效 |
| INVALID_CREDENTIALS | 401 | 用户名或密码错误（不区分具体哪项） |
| INVALID_REFRESH_TOKEN | 401 | 刷新令牌失效，需重新登录 |
| FORBIDDEN | 403 | 无权操作（如改他人留言） |
| NOT_FOUND | 404 | 资源不存在 |
| USERNAME_TAKEN | 409 | 用户名已被占用 |
| RATE_LIMITED | 429 | 请求过于频繁 |
| INTERNAL_SERVER_ERROR | 500 | 服务器内部错误 |
| DB_UNAVAILABLE | 503 | 数据库不可用（健康检查） |

## 2. 认证接口

### POST /auth/register

注册并直接返回令牌对。

请求体：

    { "username": "alice", "password": "12345678" }

约束：username 3–32 位 [a-zA-Z0-9_]；password ≥8 位。
响应（201）：

    { "data": { "user": { "id": "uuid", "username": "alice" },
                "tokens": { "accessToken": "...", "refreshToken": "..." } } }

错误：400 校验失败；409 USERNAME_TAKEN。

### POST /auth/login

请求体：

    { "username": "alice", "password": "12345678" }

响应（200）：同 register 的 data 结构。
错误：401 INVALID_CREDENTIALS（用户不存在与密码错误返回同一提示，防止用户名枚举）。

### POST /auth/refresh

用刷新令牌换取新令牌对（旧的 refresh 立即失效，即轮换）。

请求体：

    { "refreshToken": "..." }

响应（200）：

    { "data": { "accessToken": "...", "refreshToken": "..." } }

错误：401 INVALID_REFRESH_TOKEN。

### POST /auth/logout

撤销刷新令牌。需登录。

请求体：

    { "refreshToken": "..." }

响应（200）：{ "data": { "loggedOut": true } }

### GET /auth/me

返回当前用户。需登录。

响应（200）：{ "data": { "user": { "id": "uuid", "username": "alice" } } }

## 3. 留言接口（需登录）

### GET /messages

我的留言列表。

查询参数：starId（可选，形如 star-3）、limit、offset。

响应（200）：

    { "data": { "messages": [ MessageDto ], "total": 12, "limit": 50, "offset": 0 } }

### MessageDto 结构

    {
      "id": "uuid",
      "starId": "star-3",
      "author": "匿名",
      "content": "...",
      "isPublic": false,
      "reactionCounts": { "❤️": 2 },        // 各 emoji 计数
      "myReaction": "❤️",                   // 我的反应，未反应为 null
      "createdAt": "2026-08-24T12:00:00.000Z",
      "updatedAt": "2026-08-24T12:00:00.000Z"
    }

### POST /messages

创建留言。

请求体：

    { "starId": "star-3", "content": "你好", "author": "小明", "isPublic": false }

author 可省略（默认"匿名"）；isPublic 可省略（默认 false）；content trim 后 1–500 字。
响应（201）：{ "data": { "message": MessageDto } }

### POST /messages/import

批量导入（用于本地留言迁移）。

请求体：

    { "messages": [ { "starId": "star-3", "content": "...", "author": "...", "createdAt": "ISO" } ] }

单次最多 2000 条，事务写入（全成功或全失败），保留原始 createdAt。
响应（201）：{ "data": { "imported": 12 } }

### PATCH /messages/:id

修改自己的留言。请求体可含 content / author / isPublic 任一或多个。
响应（200）：{ "data": { "message": MessageDto } }
错误：403 FORBIDDEN（非本人）。

### DELETE /messages/:id

删除自己的留言。响应（200）：{ "data": { "deleted": true } }

### POST /messages/:id/reactions

设置/更换我对该留言的 emoji 反应。

请求体：

    { "emoji": "❤️" }

emoji 必须属于白名单：❤️ 👍 ✨ 🌟 🔥 💫。
响应（200）：{ "data": { "message": MessageDto } }（该留言的最新状态）

### DELETE /messages/:id/reactions

取消我的反应。响应（200）：{ "data": { "message": MessageDto } }

### GET /messages/:id/replies

回复列表（按时间正序）。需登录。

响应（200）：

    { "data": { "replies": [ { "id": "uuid", "content": "...", "authorUsername": "alice", "createdAt": "ISO" } ] } }

### POST /messages/:id/replies

发表回复。

请求体：

    { "content": "赞同" }

content trim 后 1–500 字。若留言作者不是自己，会为其生成一条通知。
响应（201）：{ "data": { "reply": ReplyDto } }

### DELETE /messages/:id/replies/:replyId

删除自己的回复。响应（200）：{ "data": { "deleted": true } }

## 4. 公开接口（无需登录）

### GET /stars/:starId/messages

某颗星上的公开留言。

查询参数：limit、offset。

响应（200）：{ "data": { "messages": [ MessageDto ], "total": 3, "limit": 50, "offset": 0 } }

说明：若携带有效 accessToken，返回的每条留言会带上 myReaction；未登录则为 null。

### GET /search

搜索公开留言（内容或作者模糊匹配，大小写不敏感）。

查询参数：q（必填，1–100 字）、limit、offset。

响应（200）：同公开留言列表结构（MessageDto 含 starId，便于前端定位到星星）。

## 5. 通知接口（需登录）

### GET /notifications

我的通知（按时间倒序）。查询参数：limit、offset。

响应（200）：

    { "data": { "notifications": [
        { "id": "uuid", "type": "reply", "messageId": "uuid",
          "read": false, "createdAt": "ISO", "actorUsername": "alice" }
      ], "total": 5, "limit": 50, "offset": 0 } }

type 取值：reply（被回复）、reaction（被首次反应）。

### GET /notifications/unread-count

响应（200）：{ "data": { "count": 3 } }

### POST /notifications/read-all

全部标记已读。响应（200）：{ "data": { "read": true } }

## 6. 健康检查

### GET /health

响应（200）：{ "data": { "status": "ok", "uptime": 123.45 } }

### GET /health/db

连库执行常量查询。

响应：200 { "data": { "database": "connected" } }；数据库不可用返回 503 DB_UNAVAILABLE。

## 7. 完整调用示例

    # 注册
    curl -X POST http://localhost:3000/auth/register \
      -H 'Content-Type: application/json' \
      -d '{"username":"alice","password":"12345678"}'

    # 用返回的 accessToken 写留言
    curl -X POST http://localhost:3000/messages \
      -H 'Content-Type: application/json' \
      -H 'Authorization: Bearer <accessToken>' \
      -d '{"starId":"star-3","content":"你好，星空","isPublic":true}'

    # 公开浏览某颗星的留言（无需登录）
    curl 'http://localhost:3000/stars/star-3/messages?limit=20'

    # 搜索公开留言
    curl 'http://localhost:3000/search?q=%E6%98%9F%E7%A9%BA'

## 相关文档

- 数据模型：docs/DATA_MODEL.md
- 安全设计：docs/SECURITY.md
- 后端说明：server/README.md
