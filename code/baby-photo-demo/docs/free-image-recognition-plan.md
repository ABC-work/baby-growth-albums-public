# 免费图像识别方案

日期：2026-04-28  
目标：在不依赖 OpenAI 付费调用的情况下，实现母婴照片整理 App 的图像识别能力。

## 1. 结论

免费优先路线：

```text
Phase 1：mock JSON + 规则映射
Phase 2：端侧 ML Kit / Apple Vision 标签识别
Phase 3：标签结果转换成 App 统一 JSON
Phase 4：必要时再接本地开源视觉模型
```

OpenAI 保留为可选 provider，不作为默认方案。

## 2. 方案对比

### 2.1 Mock JSON

适合阶段：

1. 产品流程验证。
2. UI 和交互开发。
3. PRD 和演示。

优点：

1. 完全免费。
2. 稳定。
3. 不依赖网络。
4. 适合当前 Demo。

缺点：

1. 不是真实识别。
2. 不能处理用户新照片。

当前状态：已完成。

### 2.2 Google ML Kit Image Labeling

适合阶段：

1. Android 端真实照片识别。
2. 常见物体、地点、活动、人物大类识别。
3. 免费优先的 MVP。

能力：

1. 可识别图片中的物体、地点、活动等实体。
2. 默认模型覆盖 400+ 常见类别。
3. 每个标签带 confidence。
4. 支持自定义 TensorFlow Lite 模型。

优点：

1. 端侧运行。
2. 不需要 OpenAI API key。
3. 不需要每次识别付费。
4. 对隐私更友好。

缺点：

1. 语义理解弱于 OpenAI。
2. 输出是标签，不是自然语言 JSON。
3. 需要我们把标签转换成业务 JSON。
4. 需要 Expo development build，不能只依赖 Expo Go。

参考：

```text
https://developers.google.com/ml-kit/vision/image-labeling
```

### 2.3 Apple Vision

适合阶段：

1. iOS 端真实照片识别。
2. 本地图片分析。
3. 不想上传用户照片的场景。

优点：

1. iOS 原生能力。
2. 端侧运行。
3. 隐私好。

缺点：

1. Android 不可用。
2. React Native / Expo 接入需要原生模块或 development build。
3. 和 Android ML Kit 需要做结果统一。

### 2.4 本地开源视觉模型

候选方向：

1. Ollama + LLaVA 类模型。
2. Qwen-VL 类模型。
3. 其他可本地运行的视觉语言模型。

优点：

1. 能输出更接近 OpenAI 的自然语言和 JSON。
2. 可以在 Mac 本地跑，不按 API 次数付费。
3. 适合高级 demo。

缺点：

1. 对电脑配置要求更高。
2. 手机端不能直接轻量运行。
3. 速度和稳定性取决于本地机器。
4. 部署复杂度高于 ML Kit。

## 3. 推荐架构

```text
App
  -> recognition provider
      -> mock provider
      -> mlkit provider
      -> apple vision provider
      -> local model provider
      -> openai provider optional
  -> unified recognition JSON
  -> render UI
```

统一原则：

1. App 页面只认 `docs/image-recognition-json.md`。
2. 每个 provider 都要输出同一份 JSON。
3. 端侧标签结果先进入 `free-label-mapper`，再变成业务 JSON。
4. OpenAI 不是默认路径，只作为对比或付费增强。

## 4. 免费识别到 JSON 的转换逻辑

ML Kit 通常返回类似：

```json
[
  { "text": "Baby", "confidence": 0.91 },
  { "text": "Birthday", "confidence": 0.86 },
  { "text": "Cake", "confidence": 0.8 },
  { "text": "Smile", "confidence": 0.7 }
]
```

需要转换成：

```text
recognition.scene
recognition.people
recognition.objects
recognition.activities
organizing.recommendedAlbum
organizing.tags
organizing.milestone
ui.title
ui.description
```

项目中已新增规则转换器：

```text
server/free-label-mapper.js
```

这个文件不调用 OpenAI，只根据标签规则生成统一 JSON。

## 5. P3-Free 实施计划

### P3-Free-1：规则转换器

状态：已完成基础版。

目标：

1. 输入免费识别标签。
2. 输出 App 统一 JSON。
3. 支持 birthday、outdoor、home、meal、play、sleep 等场景。

### P3-Free-2：App provider 抽象

状态：基础版已完成。

当前 App 支持：

1. 把 mock/OpenAI/free label provider 抽成统一接口。
2. App 不关心识别来源。
3. 配置 `EXPO_PUBLIC_RECOGNITION_PROVIDER=free-labels` 后，App 会调用 `/recognize-labels`。
4. 当前标签来源是 `data/mock-free-labels.json`，后续替换为 ML Kit 输出。

启动方式：

```sh
npm run recognition:server
EXPO_PUBLIC_RECOGNITION_API_URL="http://192.168.31.231:8787" EXPO_PUBLIC_RECOGNITION_PROVIDER="free-labels" npm run start -- --lan
```

### P3-Free-3：Expo development build

目标：

1. 从 Expo Go 迁移到 development build。
2. 支持加入原生 ML Kit 模块。
3. 真机测试端侧识别。

参考：

```text
https://docs.expo.dev/develop/development-builds/introduction/
```

### P3-Free-4：ML Kit 接入

目标：

1. Android 先接 ML Kit Image Labeling。
2. 获取标签和 confidence。
3. 调用 `free-label-mapper` 生成统一 JSON。
4. App 按现有页面渲染。

## 6. 风险

1. ML Kit 的标签是通用标签，可能不够懂母婴场景。
2. “妈妈/爸爸/宝宝”的关系很难靠免费标签准确识别。
3. Expo Go 无法承载新增原生 ML Kit 能力，需要 development build。
4. 免费方案更依赖规则和后续样本调参。

## 7. 当前建议

下一步不要直接上 OpenAI 真实调用，先做：

1. 完成 provider 抽象。
2. 用 `free-label-mapper` 模拟 ML Kit 标签输入。
3. 再决定是否进入 development build。

这样可以继续保持免费，同时不推翻现有 Demo。
