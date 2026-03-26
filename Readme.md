# Cookie Plus 🍪

一个现代化的 Chrome 浏览器扩展，用于轻松管理浏览器的 Cookie、LocalStorage 和 SessionStorage。

## ✨ 功能特性

- **全面管理**：支持查看、编辑、复制、删除 Cookie、LocalStorage 和 SessionStorage。
- **当前域名聚焦**：自动过滤并仅显示当前标签页域名的存储数据，避免干扰。
- **现代化界面**：采用 Google Material Design 3 风格，界面简洁美观。
- **快捷操作**：
  - 一键复制数据（键或值）
  - 快速编辑数据内容
  - 安全删除确认
- **隐私安全**：所有数据操作均在本地进行，不上传任何用户数据。

## 🛠️ 安装说明

由于本项目尚未发布到 Chrome 应用商店，您需要通过「加载已解压的扩展程序」方式安装：

1. **下载代码**：确保您已获取本项目代码到本地目录（例如 `d:\workspace\cookie-plus`）。
2. **打开扩展管理页**：在 Chrome 浏览器地址栏输入 `chrome://extensions/` 并回车。
3. **开启开发者模式**：点击页面右上角的「开发者模式」开关使其变为打开状态。
4. **加载扩展**：
   - 点击左上角的「加载已解压的扩展程序」按钮。
   - 选择本项目的根目录（即包含 `manifest.json` 的文件夹）。
5. **完成**：Cookie Plus 图标将出现在浏览器工具栏，点击即可使用。

## 📖 使用指南

1. 打开任意网页（例如 `https://www.google.com`）。
2. 点击浏览器工具栏上的 **Cookie Plus** 图标。
3. 在弹出的窗口中：
   - **Cookie** 标签页：管理当前网站的 Cookies。
   - **本地存储** 标签页：管理 LocalStorage 数据。
   - **会话存储** 标签页：管理 SessionStorage 数据。
4. 在数据表格中：
   - 点击 **编辑** (✏️) 图标修改数据。
   - 点击 **复制** (📋) 图标复制数据到剪贴板。
   - 点击 **删除** (🗑️) 图标删除该条数据。
   - 点击右上角 **刷新** (🔄) 按钮手动更新数据列表。

## 🧩 技术栈

- **Manifest V3**：遵循 Chrome 扩展最新规范。
- **原生技术**：纯 HTML / CSS / JavaScript 实现，无任何第三方重型依赖。
- **Material Design 3**：使用原生 CSS 变量实现现代化 UI 系统。

## 📂 目录结构

```
cookie-plus/
├── manifest.json       # 扩展配置文件
├── content.js          # 内容脚本 (访问页面存储)
├── popup/              # 弹出窗口
│   ├── popup.html      # 界面结构
│   ├── popup.css       # MD3 样式表
│   └── popup.js        # 交互逻辑
├── icons/              # 图标资源
└── generate-icons.js   # 图标生成脚本
```

## 📝 许可

MIT License