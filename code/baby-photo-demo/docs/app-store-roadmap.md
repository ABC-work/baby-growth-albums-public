# App Store 提交状态

日期：2026-05-22
项目：稚光 iOS App

## 当前结论

当前工程已经不是仅能用 Expo Go 跑的 Demo。仓库内已固定原生 iOS 工程：

1. `ios/app.xcodeproj`
2. `ios/Podfile`
3. `ios/app/Info.plist`
4. `ios/app/PrivacyInfo.xcprivacy`
5. EAS production build / submit 配置

第一版上架定位为：

```text
本机私密宝宝成长相册与育儿记录工具
```

目标用户是父母或监护人，不面向儿童直接使用。首版不做账号、云同步、微信邀请、家庭社交和付费功能。

## 已达到的首版能力

1. 创建宝宝档案，保存昵称、性别、生日或预产期。
2. 从系统相册主动选择照片或视频。
3. 读取 EXIF 拍摄日期；读不到时尝试用系统相册 `creationTime`。
4. 拍摄日期缺失时可手动补充。
5. 根据宝宝生日自动计算拍摄时年龄。
6. 根据文件信息做本机场景初分组，并允许手动校正。
7. 生成本机时光轴和相册筛选。
8. 支持日记、喂养、睡眠、身高体重等成长记录。
9. 支持编辑日期、场景和删除本地记录。
10. 使用 AsyncStorage 本地保存，不自动上传宝宝照片。
11. App 内有清除本地数据入口。
12. 隐私政策和支持页已发布到公开 HTTPS URL。

## iOS 上架配置

1. App 名称：`稚光`
2. Bundle ID：`com.zhangshuhui.babygrowthalbums`
3. Version：`1.0.0`
4. Build：`13`
5. 平台：iPhone only
6. 照片权限文案：已在 `app.json` 和 `ios/app/Info.plist` 中写入中文说明。
7. Camera / Microphone / Photo Add 权限：首版未使用，已从 `Info.plist` 移除，避免审核和隐私问卷出现无关权限。
8. Privacy Manifest：`ios/app/PrivacyInfo.xcprivacy` 已加入原生 target resources。
9. 非豁免加密：`ITSAppUsesNonExemptEncryption=false`。

## 构建和提交

EAS production 配置已存在：

```bash
npm run eas:build:ios
npm run eas:submit:ios
```

本地原生归档脚本已加入：

```bash
npm run ios:pods
npm run ios:archive
```

已有 App Store Connect 信息：

1. ASC App ID：`6765923442`
2. EAS project：`@jackshuhui/baby-growth-albums`
3. 上一个有效 build：`1.0.0 (12)`
4. 当前本地准备提交的新 build：`1.0.0 (13)`

## 今天提交前必须人工确认

这些不是代码能完全替代的网页操作：

1. App Store Connect 的 App Privacy 问卷必须与首版能力一致：不跟踪、不自动上传照片、不收集账号信息。
2. App Review build 选择最新处理完成的 `1.0.0 (13)`。
3. 截图必须只展示 App 内真实可用的功能，不展示云同步、微信邀请或线上家庭共享。
4. 审核备注继续强调：父母使用、本机处理、不会自动扫描相册、不会自动上传宝宝照片。
5. TestFlight 至少在真机跑通：首次启动、创建宝宝、授权照片、导入照片、编辑日期/场景、清除本地数据。

## 暂不进入首版范围

1. 微信登录、手机号验证码登录。
2. 云同步。
3. 真实家庭邀请链接或二维码。
4. 服务端权限校验。
5. AI 视频生成。
6. 付费订阅。

以上功能后续做时，需要同步更新 App Privacy、审核备注、权限文案和商店截图。
