# 数据模型

## 前端类型（src/types.ts）

    interface Star {
      id: string;                     // 'star-0' ... 'star-5043'
      index: number;
      position: [number, number, number];
      magnitude: number;              // 视星等
      color: [number, number, number]; // B-V 色指数映射
      size: number;
      brightness: number;             // 星等映射的发光强度
      twinklePhase: number;
      twinkleSpeed: number;
      twinkleAmp: number;
    }

    interface Message {
      id: string;                     // UUID
      starId: string;                 // 关联星星
      author: string;                 // 作者（空则 '匿名'）
      content: string;                // ≤ 500 字
      isPublic?: boolean;             // 是否公开
      createdAt: number;              // 毫秒时间戳
      updatedAt: number;
    }

    interface Settings {
      twinkleFreq: number;
      twinkleAmp: number;
      quality: 'auto' | 'low' | 'medium' | 'high';
      reducedMotion: boolean;
      sound: boolean;
      showHint: boolean;
      onboarded: boolean;
      constellationLines: boolean;
      constellationBounds: boolean;
    }

## 后端数据模型（server/prisma/schema.prisma）

PostgreSQL 表：users / messages / reactions / replies / notifications / refresh_tokens。

    User：id, username(唯一), password_hash, created_at, updated_at
    Message：id, user_id→users, star_id, author, content, is_public(默认 false), created_at, updated_at
    Reaction：id, message_id→messages, user_id→users, emoji, created_at，唯一(message_id, user_id)
    Reply：id, message_id→messages, user_id→users, content, created_at
    Notification：id, user_id(接收者), actor_id(触发者), type('reply'|'reaction'), message_id, read, created_at
    RefreshToken：id, user_id, token_hash(唯一，sha256), expires_at, revoked_at, created_at

删除策略：message/reaction/reply/refresh_token 随 user 级联删除；reaction/reply 随 message 级联删除。

## 浏览器本地存储

IndexedDB：数据库 star-guestbook，对象仓库 messages（keyPath: 'id'），索引 starId、createdAt。登录后作为云端数据的离线缓存。

localStorage：

- star-guestbook:settings —— Settings 对象
- star-guestbook:auth —— 登录态（accessToken + refreshToken + user）

## 真实星表目录（public/catalog/）

由 scripts/build-catalog.mjs 预处理 d3-celestial 数据生成：

- stars.json：[ra, dec, mag, bv] 按星等升序，5044 颗（≤6 等）
- lines.json：星座连线折线
- bounds.json：星座边界环

恒星坐标经 raDecToDir 换算到半径 5000 的天球；B-V 经 bvToRGB 映射 RGB，星等经 magToSize 映射点大小、经 magToBrightness 映射发光强度。

## 校验规则

前端（src/utils/validation.ts）与后端（server/src/lib/validation.ts）各有一份：

- 内容 trim 后非空，≤500 字
- 作者 ≤50 字，空归一化为 '匿名'
- 用户名 3-32 位 [a-zA-Z0-9_]
- 密码 ≥8 位
- starId 格式 star-\d+，数值 < STAR_COUNT
- 回复 ≤500 字
- emoji 白名单：❤️ 👍 ✨ 🌟 🔥 💫

## 导出 / 导入格式（前端本地）

导出 JSON：

    {
      "app": "star-guestbook",
      "version": 1,
      "exportedAt": "ISO 时间",
      "messages": [ ...Message... ]
    }

导入兼容直接数组或含 messages 字段的对象；记录会归一化（截断/starId 取模/回退默认值），非法记录丢弃。
