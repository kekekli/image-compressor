# ⚡ 快速部署指南

## 🎯 3分钟完成部署

### 第1步：创建 GitHub 仓库 (1分钟)

1. **打开新标签页** 访问：https://github.com/new
2. **填写信息**：
   - Repository name: `image-compressor`
   - Description: `纯前端图片压缩工具 - 保护隐私的本地图片处理`
   - ✅ Public (必须选择)
   - ❌ 不要勾选任何初始化选项
3. **点击** "Create repository"

### 第2步：推送代码 (1分钟)

在当前终端执行：

```bash
# 推送代码
git push -u origin main
```

**认证信息**：
- Username: `kekekli`
- Password: `ghp_NXUwRPsW5fTocry7Mz60kSWvI8Ve02opSeL`

```bash
# 推送标签
git push origin --tags
```

### 第3步：启用 GitHub Pages (1分钟)

1. **进入仓库** → **Settings** → **Pages**
2. **配置**：
   - Source: `Deploy from a branch`
   - Branch: `main`
   - Folder: `/ (root)`
3. **点击** "Save"

## 🎉 完成！

几分钟后访问：**https://kekekli.github.io/image-compressor/**

---

## 🚨 如果遇到问题

### 推送失败？
```bash
# 清除缓存重试
git config --unset credential.helper
git push -u origin main
```

### Token 失效？
1. 访问 https://github.com/settings/tokens
2. 点击您的 token
3. 点击 "Regenerate token"
4. 复制新的 token 使用

### Pages 404？
- 等待 2-5 分钟让部署完成
- 确保仓库是 Public
- 检查 Pages 设置是否正确

## 📱 验证功能

网站上线后测试：
- [x] 页面正常加载
- [x] 可以上传图片
- [x] 压缩功能正常
- [x] 可以下载结果
- [x] 移动端正常使用

---

**需要帮助？** 查看 `MANUAL_DEPLOY.md` 获取详细说明。