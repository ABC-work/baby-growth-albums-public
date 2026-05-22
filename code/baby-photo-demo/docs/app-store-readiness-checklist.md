# App Store 上架检查清单

## 已完成

1. iOS bundle identifier：`com.zhangshuhui.babygrowthalbums`
2. iOS build number：`13`
3. EAS build 配置：`eas.json`
4. 宝宝出生日期输入。
5. 照片选择。
6. 拍摄日期读取：EXIF + 系统相册 creationTime 作为补充来源。
7. 拍摄日期手动补充。
8. 场景手动校正。
9. 成长节点相册生成。
10. 本地保存整理结果。
11. 清除本地整理结果。
12. 隐私政策草稿。
13. App Store 元数据草稿。
14. App 图标已替换为非 Expo 占位图，1024x1024，无 alpha 通道。
15. iOS-only Expo 配置可解析。
16. iOS bundle 静态导出通过。
17. Expo SDK 依赖版本已对齐：`npx expo install --check` 通过。
18. `eas.json` 已移除空的 submit 字段，避免 EAS 命令因空 `appleId` / `ascAppId` / `appleTeamId` 直接失败。
19. 本地 npm 安全审计无 high / critical 漏洞；剩余为 Expo 依赖链上的 moderate 漏洞，`npm audit fix --force` 会降级到旧 Expo，不建议在当前上架前执行。
20. 隐私政策和支持页静态文件已准备：`docs/site/privacy.html`、`docs/site/support.html`。
21. Expo / EAS 已登录：`jackshuhui`。
22. EAS project 已创建并绑定：`@jackshuhui/baby-growth-albums`，project ID `426bb557-137d-4910-bd47-e540de8d81f4`。
23. Apple Distribution certificate 和 App Store provisioning profile 已手动创建并上传到 EAS，团队为 `R52CTWC8SA (Airacle Corporation)`。
24. iOS production build 已成功：build `a1b9107b-1a1f-4a70-9d85-e11ee3c3c5ad`，IPA `https://expo.dev/artifacts/eas/kYgSjpmdGHiZTE9shKXPRP.ipa`。
25. App Store Connect App 已创建：ASC App ID `6765923442`。
26. App Store Connect API Key 已配置到 EAS submit profile。
27. IPA 已通过 EAS Submit 上传到 App Store Connect，submission `e593e277-acac-4a2b-be68-be814820104b`。
28. App Store Connect 已确认最新 build 处理完成：build ID `09d38df3-1d25-411f-80c6-25ec462150fb`，version/build `1.0.0 (13)`，processing state `VALID`，uploaded date `2026-05-18T10:40:56-07:00`。
29. iOS App Version `1.0` 当前状态：`PREPARE_FOR_SUBMISSION`，release type `AFTER_APPROVAL`。
30. iOS App Version `1.0` 已关联最新 build `09d38df3-1d25-411f-80c6-25ec462150fb`。
31. 已创建独立公开 GitHub Pages 仓库，仅发布隐私政策和支持页：`https://github.com/ABC-work/baby-growth-albums-site`。
32. 隐私政策 URL：`https://abc-work.github.io/baby-growth-albums-site/privacy.html`。
33. 支持 URL：`https://abc-work.github.io/baby-growth-albums-site/support.html`。
34. GitHub Pages 首次构建完成，隐私政策 URL 和支持 URL 已复查返回 HTTP 200。
35. App Store Connect 中文 App Info 已写入 subtitle 和隐私政策 URL。
36. App Store Connect 中文版本本地化已写入描述、关键词和支持 URL。
37. App Store Connect 截图集已检查：`APP_IPHONE_67` 当前有 4 张截图。
38. App Store Connect 已设置免费价格。
39. App Store Connect 已创建 iPhone Accessibility Declaration 草稿：`6ec0f94f-140c-4dcd-9c89-2f367d367996`。
40. 原生 iOS 工程已固定在仓库：`ios/app.xcodeproj`、`ios/Podfile`、`ios/app/Info.plist`。
41. 首版已收敛为本机私密宝宝相册：App 内已移除假微信登录、验证码登录、云同步和线上邀请承诺。
42. `Info.plist` 已移除首版未使用的相机、麦克风和照片写入权限说明，仅保留照片读取权限。
43. 已加入 `ios/app/PrivacyInfo.xcprivacy`，并添加到 iOS target resources。
44. App 名称已统一为 `稚光`，版本 `1.0.0`，本地新 build `13`。

## 上架前必须完成

1. 在 App Store Connect 网页完成无法通过公开 API 写入的 App Privacy 问卷。
2. 通过 TestFlight 真机测试最新 build。
3. App Privacy 问卷和 Resolution Center 处理完成后，重新提交 App Review。

## 当前提交阻塞

已尝试通过 App Store Connect API 提交 App Review，但 `reviewSubmissionItems` 返回：

```text
409 STATE_ERROR.ENTITY_STATE_INVALID: This resource cannot be reviewed, please check associated errors to see why.
```

已排除或补齐：新 build 关联、截图、定价、分类、年龄分级、审核联系人、审核备注、隐私政策 URL、支持 URL、Accessibility Declaration。

当前 ASC 已确认 `1.0` 版本关联 build `1.0.0 (13)`。剩余最可能阻塞项是 App Store Connect 网页里的 App Privacy 问卷或 Resolution Center 中的上一轮拒审问题。Safari 已打开：

```text
https://appstoreconnect.apple.com/apps/6765923442/appstore/privacy
```

## 后续命令

```bash
npx eas-cli login
npx eas-cli build --platform ios --profile production
npx eas-cli submit --platform ios --profile production
```

也可以使用 package scripts：

```bash
npm run eas:build:ios
npm run eas:submit:ios
```

当前本地已验证 EAS CLI 可运行，并已成功生成 iOS production build。重新上传新版本时执行：

```bash
npx eas-cli submit --platform ios --profile production
```

GitHub 账号已登录。源码仓库 `ABC-work/baby-photo-organizer-demo` 保持 private；隐私政策和支持页已改为通过独立 public 仓库 `ABC-work/baby-growth-albums-site` 发布。

## 当前主要风险

1. WebP、微信压缩图、截图可能没有原始拍摄日期。
2. Expo Go 对完整端侧识别和媒体库能力有限，真实验证应使用 development build。
3. 识别结果仍需继续真机核对，确保照片场景与相册建议稳定。
4. 审核备注需要继续强调本机处理、不会自动上传照片，以及面向父母使用。
