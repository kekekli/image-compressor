#!/bin/bash

# 图片压缩工具 - GitHub Pages 部署脚本
# 使用方法: ./deploy.sh

echo "🚀 开始部署图片压缩工具到 GitHub Pages..."
echo ""

# 检查是否有未提交的更改
if ! git diff-index --quiet HEAD --; then
    echo "📝 发现未提交的更改，正在添加..."
    git add .
    
    # 提示输入提交信息
    echo ""
    read -p "请输入提交信息 (回车使用默认信息): " commit_message
    
    if [ -z "$commit_message" ]; then
        commit_message="chore: 更新项目文件"
    fi
    
    echo "提交信息: $commit_message"
    git commit -m "$commit_message"
    echo "✅ 更改已提交"
else
    echo "✅ 没有待提交的更改"
fi

echo ""

# 检查远程仓库配置
if ! git remote get-url origin > /dev/null 2>&1; then
    echo "❌ 错误: 未配置 GitHub 远程仓库"
    echo "请先运行以下命令配置远程仓库:"
    echo "git remote add origin https://github.com/YOUR_USERNAME/image-compressor.git"
    echo "将 YOUR_USERNAME 替换为您的 GitHub 用户名"
    exit 1
fi

# 获取远程仓库信息
REMOTE_URL=$(git remote get-url origin)
echo "📡 远程仓库: $REMOTE_URL"

# 推送到 GitHub
echo ""
echo "📤 推送代码到 GitHub..."
if git push origin main; then
    echo "✅ 主分支推送成功"
else
    echo "❌ 推送失败，可能需要先在 GitHub 创建仓库"
    echo "请访问 https://github.com/new 创建名为 'image-compressor' 的公开仓库"
    exit 1
fi

# 推送标签
echo ""
echo "🏷️ 推送版本标签..."
if git push origin --tags; then
    echo "✅ 标签推送成功"
else
    echo "⚠️ 标签推送失败（可能没有标签）"
fi

echo ""
echo "🎉 部署完成！"
echo ""
echo "📋 后续步骤:"
echo "1. 访问您的 GitHub 仓库"
echo "2. 进入 Settings > Pages"
echo "3. 在 Source 中选择 'Deploy from a branch'"
echo "4. 选择 'main' 分支和 '/ (root)' 文件夹"
echo "5. 点击 Save"
echo ""
echo "⏰ GitHub Pages 通常需要几分钟时间构建和部署"
echo ""

# 尝试提取用户名并显示预期的 URL
if [[ $REMOTE_URL =~ github\.com[/:]([^/]+)/([^/.]+) ]]; then
    USERNAME=${BASH_REMATCH[1]}
    REPO=${BASH_REMATCH[2]}
    echo "🌐 预期的访问地址:"
    echo "   https://$USERNAME.github.io/$REPO/"
else
    echo "🌐 您的站点将在以下地址可访问:"
    echo "   https://YOUR_USERNAME.github.io/image-compressor/"
fi

echo ""
echo "✨ 感谢使用图片压缩工具！"