# 图像识别接入

日期：2026-04-28

## 免费优先策略

当前项目默认优先考虑免费识别：

```text
mock JSON
  -> 免费端侧标签识别
  -> 标签转换成统一 JSON
  -> App 渲染
```

OpenAI 保留为可选增强方案，不作为默认方案。免费路线详见：

```text
docs/free-image-recognition-plan.md
```

## 当前接入方式

App 不直接调用 OpenAI。原因是手机 App 里不能放 `OPENAI_API_KEY`。如果使用 OpenAI，只通过本地或服务端代理调用。

当前结构：

```text
Expo App
  -> 本地识别服务
  -> /recognize-labels 免费标签转 JSON
  -> /recognize 可选 OpenAI
  -> 返回 image-recognition-json.md 定义的 JSON
  -> App 按 JSON 渲染整理结果
```

## 启动本地识别服务

在项目目录运行：

```sh
npm run recognition:server
```

默认服务地址：

```text
http://localhost:8787
```

健康检查：

```sh
curl http://localhost:8787/health
```

## 免费标签识别接口

这个接口不需要 `OPENAI_API_KEY`。它接收 ML Kit、Apple Vision 或本地模型产出的标签，然后转换成 App 统一 JSON。

请求：

```http
POST /recognize-labels
Content-Type: application/json
```

Body：

```json
{
  "photoId": "birthday-001",
  "imageUrl": "https://example.com/photo.jpg",
  "capturedAt": null,
  "labels": [
    { "text": "Baby", "confidence": 0.91 },
    { "text": "Cake", "confidence": 0.86 },
    { "text": "Birthday", "confidence": 0.8 }
  ]
}
```

返回：

```text
docs/image-recognition-json.md 定义的 JSON
```

## 让手机 App 调用识别服务

手机不能访问 Mac 上的 `localhost`，需要使用 Mac 的局域网 IP。

例如今天 Expo 使用的是：

```text
192.168.31.231
```

启动 Expo 时传入：

```sh
EXPO_PUBLIC_RECOGNITION_API_URL="http://192.168.31.231:8787" npm run start -- --lan
```

使用免费标签 provider 时：

```sh
EXPO_PUBLIC_RECOGNITION_API_URL="http://192.168.31.231:8787" EXPO_PUBLIC_RECOGNITION_PROVIDER="free-labels" npm run start -- --lan
```

如果不设置 `EXPO_PUBLIC_RECOGNITION_API_URL`，App 会继续使用 mock JSON，Demo 仍然可跑。

## 可选 OpenAI 识别接口

OpenAI 不是免费方案。只有需要更强图像理解时才启用。

启动前需要设置：

```sh
export OPENAI_API_KEY="你的 OpenAI API Key"
```

请求：

```http
POST /recognize
Content-Type: application/json
```

Body：

```json
{
  "photoId": "birthday-001",
  "imageUrl": "https://example.com/photo.jpg",
  "capturedAt": null
}
```

返回：

```text
docs/image-recognition-json.md 定义的 JSON
```

## 当前模型

OpenAI 可选 provider 默认使用：

默认使用：

```text
gpt-4.1-mini
```

可以通过环境变量覆盖：

```sh
OPENAI_VISION_MODEL="gpt-4.1-mini" npm run recognition:server
```

## 已知限制

1. 当前 demo 使用网络图片 URL 做识别。
2. 后续如果要识别手机相册里的本地图片，需要先上传图片，或把图片转成可被服务端读取的格式。
3. OpenAI 真实调用依赖 `OPENAI_API_KEY` 和网络环境。
4. ML Kit / Apple Vision 等免费端侧识别通常先返回标签，需要通过 `server/free-label-mapper.js` 转换成业务 JSON。
5. 图像识别结果仍应视为建议，不应当用于真实身份确认。
