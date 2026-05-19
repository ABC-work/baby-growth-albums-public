# 稚光：上线 TestFlight 流程记录

更新时间：2026-05-16  
项目目录：`/Users/zhangshuhui/Desktop/baby-photo-demo`  
App 名称：稚光  
Bundle ID：`com.zhangshuhui.babygrowthalbums`  
App Store Connect App ID：`6765923442`

## 1. 当前状态

| 项目 | 状态 |
| --- | --- |
| Expo / EAS 登录 | 已登录账号 `jackshuhui` |
| EAS Project | 已绑定 `@jackshuhui/baby-growth-albums` |
| EAS Project ID | `426bb557-137d-4910-bd47-e540de8d81f4` |
| Apple Team | `R52CTWC8SA (Airacle Corporation)` |
| iOS Bundle ID | `com.zhangshuhui.babygrowthalbums` |
| 当前 App 版本 | `1.0.0` |
| 当前 iOS build number | `12` |
| 已上传构建 | `1.0.0 (12)` |
| App Store Connect build ID | `969d2315-3dc9-48c4-b980-858b63c7f0e8` |
| Build 处理状态 | `VALID` |
| 隐私政策 URL | `https://abc-work.github.io/baby-growth-albums-site/privacy.html` |
| 支持 URL | `https://abc-work.github.io/baby-growth-albums-site/support.html` |

当前已经完成 iOS production build，并通过 EAS Submit 上传到了 App Store Connect。后续重点是 TestFlight 测试、App Privacy 问卷和正式 App Review。

## 2. 上线 TestFlight 前置条件

1. Apple Developer 账号可用。
2. App Store Connect 中已经创建 App。
3. `app.json` 已配置 iOS Bundle ID、版本号、build number 和照片权限文案。
4. `eas.json` 已配置 production build 和 submit profile。
5. Apple Distribution certificate 和 App Store provisioning profile 已上传到 EAS。
6. App Store Connect API Key 已创建，并配置在 `eas.json` 的 submit profile 中。
7. 隐私政策页面和支持页面可公开访问。
8. 本地依赖版本检查通过。

## 3. 本地配置文件

### `app.json`

重点字段：

```json
{
  "expo": {
    "name": "稚光",
    "slug": "baby-growth-albums",
    "version": "1.0.0",
    "ios": {
      "bundleIdentifier": "com.zhangshuhui.babygrowthalbums",
      "buildNumber": "12",
      "supportsTablet": false,
      "infoPlist": {
        "NSPhotoLibraryUsageDescription": "需要访问照片，以便选择宝宝照片、读取拍摄日期并在本机生成成长节点相册。",
        "ITSAppUsesNonExemptEncryption": false
      }
    }
  }
}
```

每次重新上传 TestFlight build 时，需要确保 `ios.buildNumber` 增加。当前 EAS production profile 已配置 `autoIncrement: true`，正常情况下 EAS 会自动递增构建号。

### `eas.json`

重点字段：

```json
{
  "build": {
    "production": {
      "autoIncrement": true,
      "ios": {
        "simulator": false
      }
    }
  },
  "submit": {
    "production": {
      "ios": {
        "ascAppId": "6765923442",
        "ascApiKeyPath": "./credentials/ios/AuthKey_5W2GQR4KCS.p8",
        "ascApiKeyId": "5W2GQR4KCS",
        "ascApiKeyIssuerId": "ea892b9f-f40a-428e-a573-21e20166909c"
      }
    }
  }
}
```

注意：`AuthKey_5W2GQR4KCS.p8` 是本地敏感凭证，只用于上传，不要公开提交或外发。

## 4. 本地检查

进入项目目录：

```bash
cd /Users/zhangshuhui/Desktop/baby-photo-demo
```

检查 Expo 依赖版本：

```bash
npx expo install --check
```

检查 iOS 配置是否能正常解析：

```bash
npx expo config --type public
```

检查 npm 安全风险：

```bash
npm audit
```

当前记录：Expo SDK 依赖版本已对齐，npm audit 无 high / critical 漏洞。

## 5. 登录 EAS

```bash
npx eas-cli login
```

当前使用账号：

```text
jackshuhui
```

如需确认登录状态：

```bash
npx eas-cli whoami
```

## 6. 生成 iOS Production Build

执行：

```bash
npx eas-cli build --platform ios --profile production
```

构建完成后，EAS 会生成一个 IPA 文件。历史成功记录：

```text
EAS build ID: a1b9107b-1a1f-4a70-9d85-e11ee3c3c5ad
IPA: https://expo.dev/artifacts/eas/kYgSjpmdGHiZTE9shKXPRP.ipa
```

如果后续重新构建，以上 ID 和 IPA 地址会变化，以 EAS 最新输出为准。

## 7. 上传到 App Store Connect

执行：

```bash
npx eas-cli submit --platform ios --profile production
```

历史成功上传记录：

```text
EAS Submit submission ID: e593e277-acac-4a2b-be68-be814820104b
App Store Connect build: 1.0.0 (12)
Processing state: VALID
Uploaded date: 2026-05-15T12:44:53-07:00
```

上传后，App Store Connect 通常需要等待一段时间处理 build。处理完成后，build 才会出现在 TestFlight 或 App Review 可选择列表里。

## 8. App Store Connect 配置

进入 App Store Connect：

```text
https://appstoreconnect.apple.com/apps/6765923442
```

需要确认以下内容：

1. App 信息已填写：名称、subtitle、分类、隐私政策 URL。
2. 版本信息已填写：描述、关键词、支持 URL、审核备注。
3. 定价已设置为免费。
4. iPhone 截图已上传。
5. build `1.0.0 (12)` 已关联到 iOS App Version `1.0`。
6. App Privacy 问卷已完成。
7. 如有 Resolution Center 问题，需要先处理。

当前已完成：

1. 中文 App Info 已写入 subtitle 和隐私政策 URL。
2. 中文版本本地化已写入描述、关键词和支持 URL。
3. 截图集 `APP_IPHONE_67` 当前有 4 张截图。
4. 免费价格已设置。
5. iPhone Accessibility Declaration 草稿已创建。
6. iOS App Version `1.0` 已关联 build `969d2315-3dc9-48c4-b980-858b63c7f0e8`。

## 9. 开启 TestFlight 测试

在 App Store Connect 中操作：

1. 打开 App。
2. 进入 TestFlight。
3. 等待 build 处理完成并显示在 TestFlight 列表。
4. 选择 build `1.0.0 (12)`。
5. 填写测试信息。
6. 添加内部测试员或测试组。
7. 邀请测试员安装 TestFlight App 并接受邀请。
8. 用真机安装测试 build。

内部测试一般不需要 Apple Beta App Review；外部测试需要提交 Beta App Review。

## 10. TestFlight 真机测试清单

重点验证：

1. 首次启动是否正常。
2. 照片权限弹窗文案是否正确。
3. 用户是否可以选择手机相册照片。
4. EXIF 拍摄日期是否可以读取。
5. EXIF 读取失败时，是否能用系统相册 `creationTime` 补充。
6. 读取不到日期时，是否可以手动补充拍摄日期。
7. 是否能输入宝宝出生日期。
8. 是否能计算宝宝年龄节点。
9. 是否能生成成长节点相册。
10. 是否能查看相册列表和相册详情。
11. 是否能手动校正照片场景。
12. 是否能保存本地整理结果。
13. 是否能清除本地整理结果。
14. 断网情况下是否仍能完成核心整理流程。
15. App 是否不会自动上传宝宝照片。
16. 删除 App 后重新安装是否符合预期。

## 11. 隐私和审核口径

审核备注建议保持以下重点：

```text
本 App 面向父母或监护人使用，不面向儿童直接使用，也不是儿童内容或儿童社交应用。

照片权限仅用于用户主动选择照片、读取拍摄日期，并在本机生成成长节点相册。应用不会自动扫描相册，也不会在未经用户操作的情况下上传照片。
```

App Privacy 问卷建议按当前功能如实填写：

1. 照片默认本机处理。
2. 不自动上传用户照片。
3. 不收集宝宝真实身份信息。
4. 不把宝宝照片用于训练。
5. 当前版本没有账号系统。
6. 当前版本没有广告追踪。

如果未来加入云端识别、OpenAI 增强识别、账号、同步或分析埋点，需要重新更新隐私政策和 App Privacy 问卷。

## 12. 常见问题

### 上传后 TestFlight 看不到 build

原因通常是 App Store Connect 还在处理 build。等待处理完成后刷新 TestFlight 页面。

### build 被拒绝或无法提交审核

当前曾遇到 App Review 提交返回：

```text
409 STATE_ERROR.ENTITY_STATE_INVALID: This resource cannot be reviewed, please check associated errors to see why.
```

已排除或补齐：新 build 关联、截图、定价、分类、年龄分级、审核联系人、审核备注、隐私政策 URL、支持 URL、Accessibility Declaration。

剩余最可能的阻塞项：

1. App Store Connect 网页里的 App Privacy 问卷未完成。
2. Resolution Center 中有上一轮拒审问题未处理。

优先检查：

```text
https://appstoreconnect.apple.com/apps/6765923442/appstore/privacy
```

### 重新上传新 build

如果代码有更新，需要重新构建并上传：

```bash
npx eas-cli build --platform ios --profile production
npx eas-cli submit --platform ios --profile production
```

注意确认 build number 已递增，否则 App Store Connect 会拒绝同构建号上传。

## 13. 后续待办

1. 在 App Store Connect 网页完成 App Privacy 问卷。
2. 在 TestFlight 中添加内部测试员。
3. 使用真机完整跑一遍照片选择、整理、保存、清除流程。
4. 记录 TestFlight 发现的问题并修复。
5. 重新构建并上传新 build。
6. 确认所有 App Store 元数据、截图、隐私信息无误。
7. 提交正式 App Review。
