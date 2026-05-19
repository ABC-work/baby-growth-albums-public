# App Store 上架路线图

日期：2026-04-29  
项目：宝宝照片整理 App

## 1. 当前阶段

当前仍是 Expo Demo / MVP 原型，已经具备：

1. 手机可运行 Demo。
2. 8 张母婴主题测试照片。
3. 统一图像识别 JSON。
4. mock provider。
5. 免费标签识别 provider。
6. OpenAI 可选 provider 骨架。
7. PRD 初稿。

还不具备 App Store 上架条件。

## 2. 上架目标

把当前 Demo 逐步推进成一个可提交 App Store 审核的 iOS App。

第一版上架建议定位：

```text
宝宝成长节点相册工具
```

不要定位为儿童直接使用的 App。目标用户是父母，核心功能是根据宝宝出生日期、照片拍摄日期和图像内容，自动生成成长节点相册。

## 3. 上架前必须完成

### 3.1 产品功能

1. 支持用户输入宝宝出生日期。
2. 接入真实手机相册选择。
3. 读取照片拍摄日期，优先从 EXIF 获取，读不到时通过 `expo-media-library` 的 `assetId` 获取系统相册 `creationTime`。
4. 自动计算照片拍摄时宝宝年龄，例如第 30 天、第 90 天、第 100 天、6 个月、1 岁。
5. 拍摄日期读取失败时，支持用户手动补充日期并重新计算成长节点。
6. 场景识别不确定时，支持用户手动校正为生日、吃饭、睡觉、出游、家庭合照。
7. 支持端侧识别照片场景，例如生日、吃饭、睡觉、出游、家庭合照。
8. 自动生成成长节点相册，例如“宝宝 100 天纪念”“宝宝 6 个月成长记录”“第一次出游”“一岁生日回顾”。
9. 支持本地保存整理结果。
10. 支持查看相册列表和单个相册。
11. 支持编辑 AI/标签识别结果。
12. 支持删除本地数据。
13. 图片加载失败时显示占位状态。

### 3.2 图像识别

免费优先路线：

1. 先接入端侧识别能力。
2. 将识别标签转换成统一 JSON。
3. 不默认上传用户照片。
4. OpenAI 只作为可选增强，且必须明确告知用户。

当前下一步：

```text
从 mock-free-labels 迁移到真实端侧识别标签，同时补齐真实照片拍摄日期读取
```

### 3.3 隐私

必须准备：

1. 隐私政策网页。
2. App 内隐私说明。
3. 照片权限用途说明。
4. 数据是否上传的说明。
5. 数据删除机制。
6. App Store Connect 隐私标签。

原则：

1. 默认本地处理。
2. 不识别真实身份。
3. 不输出姓名。
4. 不把宝宝照片用于训练。
5. 如果未来上传图片，必须在上传前明确提示。

### 3.4 iOS 权限文案

需要在原生配置中提供照片权限说明。

建议文案：

```text
需要访问照片，以便选择宝宝照片并生成本地整理结果。
```

如果后续支持保存图片到相册，还需要保存权限说明。

### 3.5 App Store 物料

需要准备：

1. App 名称。
2. Subtitle。
3. 关键词。
4. App 描述。
5. 隐私政策 URL。
6. 支持 URL。
7. App 图标。
8. iPhone 截图。
9. iPad 截图，如果支持 iPad。
10. 版本号和构建号。

### 3.6 构建和发布

建议使用 EAS Build：

```text
Expo project
  -> development build
  -> internal testing
  -> TestFlight
  -> App Store review
```

## 4. 技术路线

### v0.1 当前 Demo

状态：已完成基础能力。

1. Expo Go 跑通。
2. JSON 渲染跑通。
3. 免费 provider 模拟跑通。
4. 本地识别服务跑通。

### v0.2 代码结构整理

目标：

1. 拆分 `App.js`。
2. 增加 `src/services`。
3. 增加 `src/components`。
4. 保留 mock/free/openai 多 provider。

今日已完成第一步：

```text
src/services/recognitionService.js
```

### v0.3 相册页和编辑能力

目标：

1. 增加相册列表页。
2. 增加照片详情页。
3. 用户可以修改标题、标签、相册。
4. 用户可以撤销错误识别。

当前进展：

```text
已增加成长相册页
已支持从整理结果进入相册页
已支持查看单个相册的照片、标签、置信度和推荐原因
已支持编辑相册名称、照片标题和标签
已支持撤销单个相册的修改并恢复初始识别结果
```

### v0.4 真实照片选择

目标：

1. 接入图片选择器。
2. 读取用户选择的照片。
3. 生成本地预览。
4. 将本地照片送入识别 provider。

当前进展：

```text
已接入 expo-image-picker
已接入 expo-media-library
已支持从手机相册选择多张图片
已支持 EXIF 失败时使用系统相册 creationTime 作为拍摄日期 fallback
已支持手动补充拍摄日期后重新计算成长节点
已支持手动校正图像场景，适配微信、压缩图、WebP 等元数据或识别信息缺失的照片
已支持本地保存宝宝出生日期、整理结果和用户校正内容
已支持把本地照片加入待整理列表
已补充 iOS 照片权限文案
已新增端侧识别适配层 src/services/localLabelService.js
已新增出生日期 + 拍摄日期 + 图像内容的成长节点相册生成逻辑
当前 Expo Go 使用 fallback 标签，不上传用户照片
下一步接入端侧真实标签识别
```

对外自动演示：

```text
默认关闭，方便真实选择照片测试
如需宣传 Demo 自动播放，可设置 EXPO_PUBLIC_AUTO_DEMO=1
```

### v0.5 iOS development build

目标：

1. 从 Expo Go 迁移到 development build。
2. 接入需要原生能力的识别或相册模块。
3. 真机测试权限弹窗。

### v0.6 TestFlight

目标：

1. 创建 Apple Developer 账号。
2. 配置 bundle identifier。
3. 用 EAS Build 生成 iOS build。
4. 上传到 App Store Connect。
5. 邀请 TestFlight 内测。

### v1.0 App Store

目标：

1. 完成隐私政策。
2. 完成 App Store 截图和描述。
3. 完成审核信息。
4. 提交 App Review。

## 5. 近期优先级

接下来最应该做：

1. 真机验证 EXIF 和 `expo-media-library` creationTime 的读取稳定性。
2. 记录不同来源：EXIF、系统相册、未读取到日期。
3. 准备 iOS development build。
4. 接入 Apple Vision 端侧场景标签。
5. 准备隐私政策草稿。

暂不做：

1. 付费功能。
2. 云同步。
3. 家庭成员协作。
4. AI 视频生成。
5. 大规模账号系统。

## 6. 参考官方资料

App Store Review Guidelines：

```text
https://developer.apple.com/app-store/review/guidelines/
```

App privacy details：

```text
https://developer.apple.com/app-store/app-privacy-details/
```

App Store Connect Help：

```text
https://developer.apple.com/help/app-store-connect/
```
