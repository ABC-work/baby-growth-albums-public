# 图像识别 JSON 定义

日期：2026-04-28

目标：为母婴照片整理 App 定义稳定的图像识别结果结构。后续 App 页面只依赖这个 JSON 渲染，识别来源可以先用 mock 数据，再替换成 OpenAI 图像识别结果。

## 设计原则

1. 先服务照片整理，不追求识别所有细节。
2. 字段名保持英文，方便代码读取；展示文案使用中文。
3. 每张照片独立返回一个 `recognition` 对象。
4. 不做真实身份识别，只描述可见人物类型，例如 `baby`、`mother`、`father`、`family_member`。
5. 涉及年龄、关系、情绪都用 `confidence` 表示不确定性。

## 顶层结构

```json
{
  "schemaVersion": "1.0",
  "photoId": "birthday-001",
  "source": {
    "uri": "https://example.com/photo.jpg",
    "capturedAt": "2026-04-20T10:30:00+08:00"
  },
  "recognition": {},
  "organizing": {},
  "ui": {}
}
```

## 字段说明

`schemaVersion`

当前 JSON 结构版本。第一版固定为 `"1.0"`。

`photoId`

App 内部照片 ID。用于列表、详情、相册归类和后续更新。

`source`

照片来源信息。

- `uri`：本地或远程图片地址。
- `capturedAt`：拍摄时间，未知时为 `null`。

`recognition`

AI 对照片内容的识别结果。

- `summary`：一句话描述照片。
- `scene`：主要场景。
- `people`：识别到的人物类型列表。
- `baby`：宝宝相关信息。
- `objects`：关键物品。
- `activities`：正在发生的活动。
- `emotions`：可见情绪。
- `safetyFlags`：安全或隐私提醒。
- `confidence`：整体识别置信度，范围 `0-1`。

`organizing`

App 用来整理照片的结构化结果。

- `recommendedAlbum`：建议归入的相册。
- `secondaryAlbums`：可选备用相册。
- `tags`：用于搜索和筛选的标签。
- `milestone`：成长节点。
- `sortKey`：排序依据。

`ui`

页面展示需要的轻量文案。

- `title`：照片卡片标题。
- `description`：照片卡片描述。
- `primaryBadge`：主标签。

## 枚举建议

`scene.type`

```text
birthday
outdoor
home
meal
sleep
bath
play
travel
medical
unknown
```

`people.role`

```text
baby
mother
father
grandparent
sibling
family_member
other
unknown
```

`milestone.type`

```text
birthday
first_food
first_walk
first_words
outdoor_trip
family_time
daily_life
health_record
unknown
```

`safetyFlags.type`

```text
none
nudity_risk
medical_context
private_location
low_image_quality
uncertain_result
```

## 完整示例

```json
{
  "schemaVersion": "1.0",
  "photoId": "birthday-001",
  "source": {
    "uri": "https://images.unsplash.com/photo-1546015720-b8b30df5aa27",
    "capturedAt": "2026-04-20T10:30:00+08:00"
  },
  "recognition": {
    "summary": "宝宝在家人陪伴下庆祝生日。",
    "scene": {
      "type": "birthday",
      "label": "生日场景",
      "confidence": 0.91
    },
    "people": [
      {
        "role": "baby",
        "label": "宝宝",
        "count": 1,
        "confidence": 0.94
      },
      {
        "role": "family_member",
        "label": "家人",
        "count": 2,
        "confidence": 0.76
      }
    ],
    "baby": {
      "visible": true,
      "estimatedAgeStage": "toddler",
      "ageLabel": "约 1 岁左右",
      "confidence": 0.72
    },
    "objects": [
      {
        "type": "cake",
        "label": "蛋糕",
        "confidence": 0.88
      },
      {
        "type": "balloon",
        "label": "气球",
        "confidence": 0.7
      }
    ],
    "activities": [
      {
        "type": "celebrating_birthday",
        "label": "庆祝生日",
        "confidence": 0.9
      }
    ],
    "emotions": [
      {
        "type": "happy",
        "label": "开心",
        "confidence": 0.82
      }
    ],
    "safetyFlags": [
      {
        "type": "none",
        "label": "无明显风险",
        "severity": "low"
      }
    ],
    "confidence": 0.89
  },
  "organizing": {
    "recommendedAlbum": {
      "id": "growth-birthday",
      "title": "成长日记 / 生日",
      "reason": "识别到生日蛋糕、庆祝动作和家庭陪伴场景。"
    },
    "secondaryAlbums": [
      {
        "id": "growth-family",
        "title": "成长日记 / 家庭时光"
      }
    ],
    "tags": ["生日", "家庭", "成长", "宝宝"],
    "milestone": {
      "type": "birthday",
      "label": "生日记录",
      "confidence": 0.9
    },
    "sortKey": "2026-04-20"
  },
  "ui": {
    "title": "宝宝生日记录",
    "description": "系统识别到生日场景，并建议归入家庭成长相册。",
    "primaryBadge": "生日"
  }
}
```

## P2 使用方式

App 页面优先读取：

1. `ui.title`
2. `ui.description`
3. `source.uri`
4. `organizing.tags`
5. `recognition.scene.label`
6. `recognition.people[].label`
7. `organizing.recommendedAlbum.title`

这样页面可以先接 mock JSON。到 `P3` 接 OpenAI 时，只要把模型输出转换成同一份结构，页面不用大改。
