# 端侧图像标签识别计划

日期：2026-04-29

## 当前状态

已新增端侧识别适配层：

```text
src/services/localLabelService.js
```

当前运行在 Expo Go 时，真实端侧识别不可用，因此使用 fallback 标签：

```json
[
  {
    "text": "baby",
    "confidence": 0.55,
    "source": "fallback"
  }
]
```

这些标签会继续走现有免费标签转换链路：

```text
localLabelService
  -> photo.freeLabels
  -> recognitionService
  -> /recognize-labels
  -> unified recognition JSON
  -> App 渲染
```

## 为什么不能直接在 Expo Go 完成真实识别

Apple Vision / ML Kit 属于原生能力。Expo Go 只能运行 Expo Go 已内置的原生模块，无法动态加入新的原生识别模块。

因此真实端侧识别需要：

```text
development build
```

或：

```text
prebuild + 原生 iOS/Android 工程
```

## 下一步实现路线

### 方案 A：Apple Vision，iOS 优先

适合第一版 iOS / App Store 路线。

计划：

1. 创建 development build。
2. 增加本地 Expo module。
3. iOS 侧使用 Vision 生成 image labels。
4. JS 侧继续调用 `recognizeLocalLabels(asset)`。
5. 输出格式保持：

```json
{
  "labels": [
    {
      "text": "baby",
      "confidence": 0.82,
      "source": "apple-vision"
    }
  ]
}
```

### 方案 B：ML Kit，iOS + Android

适合后续跨平台。

计划：

1. 使用 development build。
2. 接入 ML Kit Image Labeling 原生模块。
3. iOS / Android 输出统一 label list。
4. 复用现有 `free-label-mapper`。

## 保持不变的 App 侧契约

无论未来使用 Apple Vision、ML Kit，还是 OpenAI，App 层都继续接收统一字段：

```text
photo.freeLabels
```

这样后续替换真实识别模块时，不需要重写 UI、相册页或编辑能力。
