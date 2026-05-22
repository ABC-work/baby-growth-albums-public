# 稚光 App Store 提交完整交接记录

日期：2026-05-23  
项目：`稚光` iOS App  
仓库：`baby-album-company`

## 一、这次工作的目标

这次推进的目标不是单纯把 App 传上去，而是把它整理到一个可以进入 App Store 审核流程的正式提交状态。

最开始的判断是准确的：这个项目不是原生 Swift iOS App，而是一个 Expo / React Native 的 iOS-only 工程。  
因此这次工作的核心不是“重写成原生 iOS”，而是把现有工程收敛成可以被 Apple 视作正式产品的提交形态，并把上架所需的素材、配置、截图、文案和 App Store Connect 状态全部补齐。

## 二、最开始是怎么开始的

这次工作不是从代码改起的，而是先从产品流程和展示材料开始。

最早做的是把宝宝相册这个 App 的整体流程理顺，先写了流程图，再根据流程图去重新做 App 的页面和交互。这个顺序很重要，因为最初项目里的状态更像 Demo / MVP，页面、文案、功能边界都还没有围绕“正式上架”收敛。

那一阶段主要做了这些事：

1. 先梳理产品流程
2. 画出核心流程图
3. 重新整理页面结构
4. 根据流程图重做 App 的主要页面
5. 再把产品文档、截图、上架素材一起补齐

对应落地的内容主要在这些地方：

- `docs/product-v1/` 下的产品文档
- `assets/review-mockups/` 下的高保真页面和功能框架图
- `code/baby-photo-demo/docs/` 下的 App Store 说明和流程记录

也就是说，文档、流程图、视觉稿和代码不是分开的四件事，而是同一轮重做的不同产物。

也就是说，这次不是“在原来 App 上补一点提交信息”，而是先把产品逻辑重做了一轮，再把它推到可上架的形态。

## 三、最初的工程状态

刚开始看项目时，结论比较明确：

1. 代码主体在 `code/baby-photo-demo/`
2. 没有传统的 `ios/` 原生工程目录
3. 主要入口是 `App.js`
4. 文档里同时出现了 TestFlight build 和 “仍是 Expo Demo / MVP，不具备 App Store 上架条件” 这两种表述
5. 这说明工程可以用于测试和演示，但还没有被收敛到正式上架版本

与此同时，App Store Connect 侧也不是空白状态，而是已经有历史提交、build、截图和拒审记录，只是状态并不完整。

## 四、这几天具体做了什么

### 1. 先确认项目和提交链路

先把仓库结构、文档、提交脚本和 App Store Connect 状态都盘了一遍，确认几个关键点：

- 这是公司仓库，不是临时 demo
- App Store Connect 已经有 App
- build 已经上传过
- 截图集和 review submission 也已经存在
- 真正阻塞的不是“没东西可提”，而是旧状态没有收口干净

这一步的作用是避免在错误的方向上浪费时间。

### 2. 把产品定位收窄成可审核版本

为了降低审核风险，把首版定位统一成：

```text
父母 / 监护人使用的本机私密宝宝相册
```

并把不适合首版出现的内容处理掉：

- 假微信登录
- 验证码登录
- 云同步承诺
- 家庭邀请 / 社交扩展叙事
- 面向儿童直接使用的表达

这部分改动的重点不是“做更多功能”，而是让 App 的行为、文案、截图和审核备注保持一致。

### 3. 固定原生 iOS 工程

项目后来被补成了固定的原生 iOS 工程文件，主要包括：

- `ios/app.xcodeproj`
- `ios/Podfile`
- `ios/app/Info.plist`
- `ios/app/PrivacyInfo.xcprivacy`

这样做的意义是：

- 让项目不再只是 Expo Demo 的外壳
- 让 iOS 构建和打包链路更清楚
- 让隐私声明、权限说明和 target 资源能落到原生工程里

同时也对齐了：

- App 名称：`稚光`
- Bundle ID：`com.zhangshuhui.babygrowthalbums`
- 版本号：`1.0.0`
- Build number：`13`

### 4. 收敛权限和隐私表达

首版只保留必要的照片读取权限说明，其他无关权限不再保留。

同时补了隐私政策页和支持页，并把它们放在公开可访问的 HTTPS 地址上。

隐私表达的核心点被统一成：

- 用户主动选择照片
- 照片只用于本机整理
- 不自动上传宝宝照片
- 不追踪
- 不收集账号信息
- 不面向儿童直接使用

这部分不是单独的法务装饰，而是要和 App 的实际功能、截图、审核备注完全一致。

### 5. 准备 App Store 文案和审核材料

App Store Connect 里需要的中文文案和审核信息也都整理过：

- App Info
- description
- keywords
- review notes
- support URL
- privacy policy URL
- 定价为免费
- Accessibility Declaration 草稿

审核备注里明确写了这些信息：

- 面向父母 / 监护人
- 不面向儿童直接使用
- 不自动扫描相册
- 不自动上传宝宝照片
- 首版没有云同步、微信登录、家庭邀请

### 6. 更新截图

截图这一步花了不少时间，因为它直接影响审核判断。

一开始的截图看起来还是旧版本，不像正式提交图，所以重新整理了 App Store 截图素材，最后替换成当前版本对应的中文界面。

截图内容覆盖了四个核心页面：

1. 创建宝宝档案
2. 选择照片并本机整理
3. 成长节点结果
4. 全部相册列表 / 成长相册详情

截图的要求不是“好看”，而是：

- 版本一致
- 中文界面
- 功能真实
- 不展示云同步、登录引导或试用版语气

### 7. 调整截图上传脚本

为了避免 ASC 里一直残留旧图，把截图上传脚本改成了更稳的流程：

- 先上传新截图
- 等待状态完成
- 再删除旧截图

这样可以保证 App Store Connect 里最后留下的是当前版本的 4 张图，而不是上一轮残留内容。

### 8. 做提审和状态检查

在 build 处理完成后，开始走 App Store Connect 提审流程。

当前实际确认到的关键状态是：

- App Store 版本：`1.0`
- 最新 build：`1.0.0 (13)`
- 最新 build ID：`09d38df3-1d25-411f-80c6-25ec462150fb`
- 截图集：`APP_IPHONE_67`
- 当前截图数量：`4`
- 新的 review submission：`648a9968-d621-4a6f-8ada-385b9983fe63`

不过在真正提交 `reviewSubmissionItems` 的时候，ASC 返回了：

```text
409 STATE_ERROR.ENTITY_STATE_INVALID: This resource cannot be reviewed, please check associated errors to see why.
```

这说明 build、截图、版本关联本身不是问题，问题在 ASC 侧还有审核状态没有完全清掉。

### 9. 处理历史拒审

历史上有一条拒审记录：

- submission：`c7a4c5a9-43c0-430f-8cc1-fa32bcdb7338`
- 状态：`UNRESOLVED_ISSUES`
- Apple 的意思是当时版本看起来像 pre-release / test / trial version，触发了 Guideline 2.2

这条旧记录一直没彻底结束，所以现在新 submission 虽然能创建，但仍然会受到旧状态影响。

## 五、当前已经确认好的东西

### 1. App 版本和构建

- App Name：`稚光`
- Version：`1.0.0`
- Build：`13`
- iOS-only
- Bundle ID：`com.zhangshuhui.babygrowthalbums`

### 2. App Store Connect

- ASC App ID：`6765923442`
- App Store Version ID：`5545c0d2-f47c-4b29-92f2-4361737113e9`
- 中文本地化 ID：`dbe80477-51a5-421c-98d0-7a3e972bf325`
- Review detail ID：`180ab73f-140a-4687-920e-b0a4f829fc50`

### 3. 素材和文案

- 截图已更新
- 隐私政策已准备
- 支持页已准备
- 审核备注已写明
- 中文 App Info 已更新

### 4. 工程和脚本

- iOS 原生工程文件已固定
- 提审脚本已存在
- 截图上传脚本已存在并修正路径
- 状态检查脚本已存在

## 六、目前真正卡住的地方

现在不是“还要再做一轮开发”，而是“ASC 网页侧还有两个必须人工收口的点”：

### 1. App Privacy 问卷

这个需要在 App Store Connect 网页里补完，API 侧没完全替代掉。

需要确认的内容就是：

- 不追踪
- 不自动上传宝宝照片
- 不收集账号信息
- 照片仅用于用户主动选择后的本机整理

### 2. Resolution Center 的历史拒审

需要把旧拒审回复好，或者按 ASC 要求做完处理。

旧拒审的核心信息是：

- Apple 认为此前版本像测试版 / 试用版
- 当前要证明它已经是正式发布版本

## 七、提审过程中的实际结果

这次不是没有尝试提交，而是已经做到这一步：

1. build 已关联到 App Store version
2. 新的 review submission 已创建
3. 截图已换成当前版本
4. 文案和审核备注已对齐
5. 但在添加 reviewSubmissionItems 时被 ASC 拒绝

所以当前的准确结论是：

```text
已接近可审核，但还没有完成最终提交。
```

## 八、后续收尾顺序

如果后面继续推进，顺序应该是：

1. 在 App Store Connect 网页补完 App Privacy 问卷
2. 在 Resolution Center 处理旧拒审
3. 保持 `1.0.0 (13)` 作为当前审核 build
4. 再次进入 Review 提交
5. 如果 ASC 放行，再继续等审核结果

## 九、相关文件

- [App Store 准备清单](../code/baby-photo-demo/docs/app-store-readiness-checklist.md)
- [App Store 提交状态](../code/baby-photo-demo/docs/app-store-roadmap.md)
- [截图上传脚本](../code/baby-photo-demo/scripts/upload-asc-screenshots.js)
- [提审脚本](../code/baby-photo-demo/scripts/associate-build-and-submit-review.js)
- [状态检查脚本](../code/baby-photo-demo/scripts/check-asc-status.js)
- [隐私政策页](../code/baby-photo-demo/docs/site/privacy.html)
- [支持页](../code/baby-photo-demo/docs/site/support.html)

## 十、可以直接拿去复制的简短结论

如果你只想在飞书里写一句话版，可以直接用这段：

```text
这次已经把稚光从 Expo Demo / MVP 收敛成了正式的 iOS 上架提交形态：统一为 1.0.0 (13)，补齐了原生 iOS 工程、隐私政策、支持页、审核备注和 App Store 中文文案，更新了 4 张 App Store 截图，并把 build 09d38df3-1d25-411f-80c6-25ec462150fb 关联到 App Store 版本 1.0。当前卡点不在代码，而在 App Store Connect 网页侧的 App Privacy 问卷和历史拒审 Unresolved Issues，没有把这两个点处理完之前，提交会继续被 409 STATE_ERROR.ENTITY_STATE_INVALID 拦住。
```
