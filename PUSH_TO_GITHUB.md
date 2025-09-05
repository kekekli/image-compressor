# 🚀 推送到 GitHub 指南

## 🔑 使用 Personal Access Token 推送

您已经生成了 GitHub Personal Access Token：`ghp_NXUwRPsW5fTocry7Mz60kSWvI8Ve02opSeL`

### 📋 推送步骤

1. **首先确保在 GitHub 上创建了仓库**
   - 访问 https://github.com/new
   - 仓库名：`image-compressor`
   - 设置为公开仓库
   - 不要初始化任何文件

2. **推送代码到 GitHub**
   ```bash
   git push -u origin main
   ```
   
   当提示输入密码时，输入您的 Personal Access Token：
   `ghp_NXUwRPsW5fTocry7Mz60kSWvI8Ve02opSeL`

3. **推送版本标签**
   ```bash
   git push origin --tags
   ```

### 🔐 安全提示

**⚠️ 重要**：Personal Access Token 具有访问您 GitHub 账户的权限，请妥善保管：
- 不要在公开场所展示
- 不要提交到代码仓库
- 建议定期轮换 token

### 🎯 一键推送命令

您也可以直接运行我们准备的部署脚本：

```bash
./deploy.sh
```

脚本会引导您完成整个推送过程。

### 🌐 GitHub Pages 配置

推送成功后：

1. **进入仓库设置**
   - 在 GitHub 仓库页面点击 "Settings"

2. **启用 GitHub Pages**
   - 左侧菜单找到 "Pages"
   - Source: 选择 "Deploy from a branch"  
   - Branch: 选择 "main"
   - Folder: 选择 "/ (root)"
   - 点击 "Save"

3. **等待部署完成**
   - 几分钟后访问：`https://kekekli.github.io/image-compressor/`

### 🎉 预期结果

推送成功后，您将看到：
- ✅ 代码已上传到 GitHub 仓库
- ✅ GitHub Actions 自动部署工作流启动
- ✅ 几分钟后网站在 GitHub Pages 上线
- ✅ 全球用户可以访问您的图片压缩工具

---

**准备好了吗？运行 `git push -u origin main` 开始推送！**