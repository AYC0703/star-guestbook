# 数据模型

## 类型定义（src/types.ts）

    interface Star {
      id: string;                     // 'star-0' ... 'star-1599'
      index: number;                  // 在缓冲中的索引
      position: [number, number, number];
      magnitude: number;              // 亮度分级 0..1
      color: [number, number, number];
      size: number;                   // 点大小基数
      twinklePhase: number;           // 闪烁相位
      twinkleSpeed: number;           // 闪烁速度
      twinkleAmp: number;             // 闪烁幅度
    }

    interface Message {
      id: string;                     // UUID
      starId: string;                 // 关联星星
      author: string;                 // 作者（空则存 '匿名'）
      content: string;                // 内容，≤ 500 字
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
    }

## IndexedDB（留言持久化）

数据库名：star-guestbook，版本 1，对象仓库 messages（keyPath: 'id'）。

索引：

- starId（非唯一）
- createdAt（非唯一）

## localStorage（设置）

键名：star-guestbook:settings，JSON 序列化整个 Settings 对象。

## 真实星表目录（public/catalog/）

由 scripts/build-catalog.mjs 预处理 d3-celestial 数据生成，运行时懒加载：

- stars.json：[ra, dec, mag, bv] 四元组数组，按视星等升序（亮 → 暗），共 5044 颗（≤6 等）
- lines.json：星座连线折线数组（[ra, dec] 点序列）
- bounds.json：星座边界环数组
- names.json：[ra, dec, 中文名] 三元组数组（88 星座）

恒星坐标经 raDecToDir 换算到半径 5000 的天球；B-V 色指数经 bvToRGB 映射为 RGB，星等经 magToSize 映射为点大小。

## 种子星表生成（程序化回退）

星表加载失败时回退到该程序化星场：

- 使用 mulberry32 伪随机数生成器，固定种子（CONFIG.seed），保证每次生成同一片星空
- 方向在单位球上均匀分布，半径在 120..2200 之间向外偏置
- 亮度按幂律分布（少数亮星、多数暗星），颜色按恒星光谱类型加权采样

## 校验规则（src/utils/validation.ts）

- 内容 trim 后非空
- 内容按 Unicode 码点计数，不超过 500
- 作者名按码点计数，不超过 50，空则归一化为 '匿名'

## 导出 / 导入格式

导出为 JSON：

    {
      "app": "star-guestbook",
      "version": 1,
      "exportedAt": "ISO 时间",
      "messages": [ ...Message... ]
    }

导入兼容两种：直接数组，或含 messages 字段的对象。每条记录会归一化：内容/作者截断、starId 越界则对 starCount 取模、缺失字段回退默认值，非法记录被丢弃。
