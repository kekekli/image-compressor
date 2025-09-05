# 纯前端图片压缩工具

一个完全在浏览器中运行的图片压缩工具，无需上传到服务器，保护用户隐私。

## ✨ 特性

- 🔒 **隐私保护** - 所有处理都在浏览器本地完成，不上传任何文件
- 🌐 **跨浏览器兼容** - 支持 Safari 14+、Chrome 90+、Firefox 88+、Edge 90+
- 📱 **响应式设计** - 完美适配桌面端和移动端
- 🎨 **现代UI** - 支持亮色/暗色主题切换
- ⚡ **高性能** - 使用 Web Workers 处理大文件，避免UI阻塞
- 🔧 **智能压缩** - 自动选择最佳输出格式和压缩参数

## 🚀 支持的功能

### 图片格式
- **输入格式**: JPEG、PNG、WebP、GIF、BMP、TIFF、HEIC（iOS）
- **输出格式**: JPEG、PNG、WebP、AVIF（根据浏览器支持）

### 压缩选项
- 📊 **质量调节** - 1%-100% 可调节压缩质量
- 📐 **尺寸调整** - 预设尺寸或自定义宽高
- 🎯 **智能优化** - 基于图片内容自动优化
- 🗂️ **批量处理** - 支持同时处理多个文件
- 📦 **批量下载** - 自动打包为ZIP文件下载

### 高级功能
- 🧠 **内存监控** - 智能内存管理，避免浏览器崩溃
- 🔍 **文件验证** - 自动检测文件类型和完整性
- 📈 **进度跟踪** - 实时显示压缩进度
- ⚙️ **设置保存** - 自动保存用户偏好设置
- 🎹 **快捷键** - 支持键盘快捷操作

## 🛠️ 技术架构

### 核心技术
- **纯JavaScript** - 无框架依赖，原生实现
- **Canvas API** - 图片处理和渲染
- **Web Workers** - 后台处理，避免UI阻塞
- **FileReader API** - 本地文件读取
- **Blob API** - 二进制数据处理

### 兼容性设计
- **渐进增强** - 基础功能在所有浏览器中可用
- **功能检测** - 动态检测并启用高级功能
- **Polyfills** - 为旧版浏览器提供兼容性补丁
- **降级处理** - 优雅处理不支持的功能

## 📂 项目结构

```
image-compressor/
├── index.html              # 主页面
├── css/
│   └── style.css           # 样式文件
├── js/
│   ├── main.js             # 主应用程序
│   ├── utils/              # 工具模块
│   │   ├── browser-detect.js    # 浏览器能力检测
│   │   ├── memory-monitor.js    # 内存监控
│   │   └── file-validator.js    # 文件验证
│   ├── compressor/         # 压缩引擎
│   │   └── core-engine.js       # 核心压缩引擎
│   ├── workers/            # Web Workers
│   │   └── compress-worker.js   # 压缩Worker
│   └── polyfills/          # 兼容性补丁
│       ├── canvas-polyfill.js   # Canvas兼容性
│       └── blob-polyfill.js     # Blob兼容性
└── README.md               # 项目说明
```

## 🚀 快速开始

### 本地运行

1. **下载项目**
   ```bash
   git clone <repository-url>
   cd image-compressor
   ```

2. **启动本地服务器**
   ```bash
   # 使用Python
   python3 -m http.server 8000
   
   # 或使用Node.js
   npx http-server -p 8000
   ```

3. **打开浏览器**
   访问 `http://localhost:8000`

### 直接使用

也可以直接双击 `index.html` 文件在浏览器中打开使用。

## 📖 使用指南

### 基本操作

1. **上传图片**
   - 点击"选择文件"按钮
   - 拖拽图片到上传区域
   - 从剪贴板粘贴图片（支持的浏览器）

2. **调整设置**
   - 滑动质量滑块调节压缩质量
   - 选择输出尺寸（原始/预设/自定义）
   - 选择输出格式（自动/JPEG/PNG/WebP）

3. **开始压缩**
   - 点击"压缩全部"按钮
   - 等待处理完成
   - 下载压缩后的图片

### 高级功能

- **批量处理**: 一次选择多个文件进行批量压缩
- **设置保存**: 应用会自动记住您的压缩偏好
- **主题切换**: 点击右上角月亮图标切换暗色主题
- **快捷键**: 
  - `Ctrl/Cmd + O`: 打开文件
  - `Ctrl/Cmd + Enter`: 开始压缩
  - `Escape`: 取消操作或关闭弹窗

## 🌐 浏览器支持

| 浏览器 | 最低版本 | 支持程度 |
|--------|----------|----------|
| Chrome | 90+ | 完整支持 |
| Safari | 14+ | 完整支持 |
| Firefox | 88+ | 完整支持 |
| Edge | 90+ | 完整支持 |

### 功能支持矩阵

| 功能 | Chrome | Safari | Firefox | Edge |
|------|--------|--------|---------|------|
| 基础压缩 | ✅ | ✅ | ✅ | ✅ |
| WebP输出 | ✅ | ✅ | ✅ | ✅ |
| AVIF输出 | ✅ | ❌ | ✅ | ✅ |
| 剪贴板粘贴 | ✅ | ⚠️ | ✅ | ✅ |
| Web Workers | ✅ | ✅ | ✅ | ✅ |
| OffscreenCanvas | ✅ | ❌ | ✅ | ✅ |

## ⚡ 性能优化

### 内存管理
- 自动监控内存使用情况
- 智能分块处理大图片
- 及时释放不需要的资源
- Safari移动端特殊优化

### 处理策略
- 小文件直接处理
- 大文件使用Web Workers
- 超大文件分块处理
- 批量处理时序列化执行

## 🔧 配置选项

### 压缩设置
```javascript
{
  quality: 0.8,              // 压缩质量 (0.1-1.0)
  maxWidth: 1920,            // 最大宽度
  maxHeight: 1080,           // 最大高度
  outputFormat: 'auto',      // 输出格式
  maintainAspectRatio: true, // 保持宽高比
  stripMetadata: false,      // 移除元数据
  progressiveJPEG: true      // 渐进式JPEG
}
```

### 系统设置
```javascript
{
  maxFileSize: 100 * 1024 * 1024, // 最大文件大小
  workerCount: 2,                  // Worker数量
  debugMode: false                 // 调试模式
}
```

## 🛡️ 隐私与安全

- **本地处理**: 所有图片处理都在您的设备上完成
- **无网络传输**: 不会向任何服务器发送您的图片
- **无数据收集**: 不收集任何个人信息或使用数据
- **开源透明**: 所有代码开源，可以审查和验证

## 🤝 贡献

欢迎提交问题报告、功能请求和代码贡献！

### 开发环境

1. Fork 项目
2. 创建功能分支
3. 提交更改
4. 发起 Pull Request

### 测试

在不同浏览器中测试：
- 基本功能测试
- 大文件处理测试
- 批量处理测试
- 兼容性测试

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

## 🙏 致谢

- [Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
- [Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API)
- [JSZip](https://stuk.github.io/jszip/) - 用于批量下载
- [FileSaver.js](https://github.com/eligrey/FileSaver.js/) - 文件下载

---

**如有问题或建议，请提交 Issue 或联系开发者。**