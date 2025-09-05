#!/bin/bash

echo "🚀 图片压缩工具 - GitHub 部署脚本"
echo "=================================="
echo ""

# 检查 Git 状态
echo "📋 检查项目状态..."
echo "当前分支: $(git branch --show-current)"
echo "提交数量: $(git rev-list --count HEAD)"
echo "最新提交: $(git log -1 --oneline)"
echo ""

# 显示远程仓库信息
echo "📡 远程仓库配置:"
git remote -v
echo ""

# 提示用户
echo "🎯 准备推送到 GitHub..."
echo ""
echo "📝 请确保您已经:"
echo "   1. ✅ 在 GitHub 创建了 'image-compressor' 仓库"
echo "   2. ✅ 仓库设为 Public（公开）"
echo "   3. ✅ 没有初始化任何文件"
echo ""

# 询问是否继续
read -p "是否继续推送? (y/N): " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ 推送取消"
    exit 1
fi

echo ""
echo "📤 开始推送代码..."
echo ""
echo "⚠️  认证提示:"
echo "   Username: kekekli"
echo "   Password: ghp_NXUwRPsW5fTocry7Mz60kSWvI8Ve02opSeL"
echo ""

# 推送主分支
echo "📤 推送主分支..."
if git push -u origin main; then
    echo "✅ 主分支推送成功!"
else
    echo "❌ 主分支推送失败"
    echo ""
    echo "💡 可能的解决方案:"
    echo "   1. 检查网络连接"
    echo "   2. 确认 GitHub 仓库已创建"
    echo "   3. 验证 Personal Access Token 有效"
    echo "   4. 尝试运行: git config --unset credential.helper"
    exit 1
fi

echo ""

# 推送标签
echo "🏷️  推送版本标签..."
if git push origin --tags; then
    echo "✅ 标签推送成功!"
else
    echo "⚠️  标签推送失败（可能没有标签）"
fi

echo ""
echo "🎉 推送完成！"
echo ""
echo "📋 接下来的步骤:"
echo "   1. 访问 GitHub 仓库页面"
echo "   2. 进入 Settings > Pages"
echo "   3. 配置 Pages 设置:"
echo "      - Source: Deploy from a branch"
echo "      - Branch: main"
echo "      - Folder: / (root)"
echo "   4. 点击 Save"
echo ""
echo "🌐 预期访问地址:"
echo "   https://kekekli.github.io/image-compressor/"
echo ""
echo "⏰ 部署通常需要 2-5 分钟完成"
echo ""
echo "✨ 感谢使用图片压缩工具！"