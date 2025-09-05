# 部署指南 - GitHub Pages

这份文档将指导您如何将图片压缩工具部署到 GitHub Pages。

## 📋 部署步骤

### 1. 创建 GitHub 仓库

1. **登录 GitHub** - 访问 [github.com](https://github.com) 并登录您的账户

2. **创建新仓库**
   - 点击右上角的 "+" 按钮，选择 "New repository"
   - 仓库名称：`image-compressor` 
   - 描述：`纯前端图片压缩工具 - 在浏览器中本地压缩图片，支持多种格式，保护隐私`
   - 设为公开仓库（Public）
   - 不要初始化 README、.gitignore 或 License（因为我们已经有了）
   - 点击 "Create repository"

### 2. 连接本地仓库到 GitHub

在项目目录中执行以下命令：

```bash
# 添加 GitHub 远程仓库（替换 YOUR_USERNAME 为您的 GitHub 用户名）
git remote add origin https://github.com/YOUR_USERNAME/image-compressor.git

# 推送代码到 GitHub
git push -u origin main

# 推送标签
git push origin --tags
```

### 3. 启用 GitHub Pages

1. **进入仓库设置**
   - 在 GitHub 仓库页面，点击 "Settings" 选项卡
   
2. **配置 Pages**
   - 在左侧菜单中找到 "Pages"
   - 在 "Source" 下拉菜单中选择 "Deploy from a branch"
   - 选择 "main" 分支
   - 文件夹选择 "/ (root)"
   - 点击 "Save"

3. **等待部署**
   - GitHub 会自动构建和部署您的站点
   - 几分钟后，您的站点将在 `https://YOUR_USERNAME.github.io/image-compressor/` 可访问

### 4. 自定义域名（可选）

如果您有自己的域名，可以配置自定义域名：

1. 在仓库根目录创建 `CNAME` 文件
2. 在文件中写入您的域名（如：`compressor.yourdomain.com`）
3. 在您的 DNS 提供商处配置 CNAME 记录

## 🛠️ 自动化部署脚本

创建一个部署脚本来简化流程：

```bash
#!/bin/bash
# deploy.sh

echo "🚀 开始部署到 GitHub Pages..."

# 添加所有更改
git add .

# 提交更改
read -p "请输入提交信息: " commit_message
git commit -m "$commit_message"

# 推送到 GitHub
git push origin main

# 推送标签
git push origin --tags

echo "✅ 部署完成！"
echo "🌐 您的站点将在几分钟后可访问："
echo "   https://YOUR_USERNAME.github.io/image-compressor/"
```

使用方法：
```bash
chmod +x deploy.sh
./deploy.sh
```

## 🔧 GitHub Actions 自动部署（高级）

如果您想要更高级的自动化部署，可以创建 GitHub Actions 工作流：

创建 `.github/workflows/deploy.yml` 文件：

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
      
      - name: Setup Pages
        uses: actions/configure-pages@v4
      
      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: '.'
      
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

## 📋 部署检查清单

部署前请确保：

- [ ] 所有文件都已提交到 git
- [ ] 项目在本地正常运行
- [ ] README.md 文档完整
- [ ] 版本标签已创建
- [ ] GitHub 仓库已创建
- [ ] 远程仓库已配置
- [ ] 代码已推送到 GitHub
- [ ] GitHub Pages 已启用
- [ ] 在线访问测试通过

## 🌐 访问地址

部署成功后，您的图片压缩工具将在以下地址可访问：

- **GitHub Pages**: `https://YOUR_USERNAME.github.io/image-compressor/`
- **自定义域名**: `https://your-custom-domain.com`（如果配置了）

## 🚨 注意事项

1. **HTTPS 安全** - GitHub Pages 默认启用 HTTPS，确保图片压缩工具的安全性
2. **跨域问题** - 由于工具完全在前端运行，不会有跨域问题
3. **文件大小限制** - GitHub 仓库有 1GB 限制，但对于这个项目足够了
4. **CDN 缓存** - GitHub Pages 使用 CDN，全球访问速度较快

## 🔄 更新部署

当您更新代码时：

```bash
# 添加更改
git add .

# 提交更改
git commit -m "feat: 添加新功能"

# 推送到 GitHub（会自动触发重新部署）
git push origin main

# 如果是新版本，添加标签
git tag v1.1.0
git push origin v1.1.0
```

---

**祝您部署顺利！如有问题，请检查 GitHub 仓库的 Actions 选项卡查看部署状态。**