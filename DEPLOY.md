# 🌸 nflorist_ 免费上线指南（GitHub Pages + 姐姐手机直接上传）

这套网页完全免费托管在 **GitHub Pages**，不需要买服务器、不需要数据库，也无需顾客登录。姐姐只需在手机打开后台页面，就能拍照/从相册上传花束并改价，自动发布给所有顾客！

---

## 第一步：把网页免费发布到 GitHub Pages（约 2 分钟）

1. 登录 [GitHub](https://github.com)（没有账号可免费注册）。
2. 点击右上角 **+** → **New repository**，仓库名填 `nflorist`（选 **Public** 公开仓库），点击 **Create repository**。
3. 把整个 `nflorist-web` 文件夹里的**所有文件与子文件夹**上传到这个仓库的根目录（直接用 GitHub 网页的 `uploading an existing file` 或用 `git push`）：
   ```bash
   cd nflorist-web
   git init
   git add .
   git commit -m "🌸 Initial nflorist_ website"
   git branch -M main
   git remote add origin https://github.com/<你的GitHub用户名>/nflorist.git
   git push -u origin main
   ```
4. 打开仓库的 **Settings** → 左侧 **Pages**：
   - **Source** 选 `Deploy from a branch`
   - **Branch** 选 `main`，文件夹选 `/ (root)`，点 **Save**。
5. 等 30–60 秒刷新页面，就会看到免费网址：
   - **顾客访问网址（放进 Instagram / Threads 简介）**：`https://<你的GitHub用户名>.github.io/nflorist/`
   - **姐姐手机管理后台**：`https://<你的GitHub用户名>.github.io/nflorist/admin.html`

---

## 第二步：创建专属发布密钥（仅允许修改这个花店仓库）

为了让姐姐的手机可以直接把花束照片和价格存进 GitHub，你需要生成一个最小权限的 Token：

1. 点击 GitHub 右上角头像 → **Settings** → 最下方 **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**。
2. 填写：
   - **Token name**：`nflorist-mobile-admin`
   - **Expiration**：选最长有效期（例如 1 年，到期后再换一个新的即可）
   - **Repository access**：选 **Only select repositories** → 只勾选 `nflorist`
   - **Permissions → Repository permissions → Contents**：改为 **Read and write**（其余全部保持 No access）
3. 点击 **Generate token**，复制生成的 `github_pat_...` 密钥。

---

## 第三步：一键配置姐姐的手机（以后拍照就能上架！）

1. 你先在电脑打开 `https://<你的GitHub用户名>.github.io/nflorist/admin.html`。
2. 切到 **☁️ 云端同步** 标签页，填入 GitHub 用户名、仓库名 `nflorist`、分支 `main` 和刚才复制的 Token，点 **测试连接并启用云端同步**。
3. 成功后会出现 **「📱 一键配置姐姐的手机」**，点 **生成并复制手机专属链接**，通过 WhatsApp / 微信私发给姐姐。
4. 姐姐在手机浏览器点开这条链接，就会自动完成绑定（地址栏的密钥会自动清除，非常安全）。
5. **强烈建议**：让姐姐在手机浏览器里点击「分享 → 添加到主屏幕」，这样桌面就会多出一个像 App 一样的 **nflorist_后台** 图标，以后随时点开就能拍照、选图、定价、上架！

> 💡 **小贴士**：
> - 每次姐姐在手机点击「保存并发布」后，GitHub Pages 通常需要 **30–60 秒** 完成自动部署，之后所有顾客刷新网页即可看到新花束。
> - 如果顾客只打开 `index.html`，他们没有任何 Token，完全无法修改网站数据，既免登录又安全。
> - 姐姐在后台的 **🏡 店铺设置** 中还可以随时切换货币（`RM`、`S$`、`HK$`、`NT$`、`¥`、`$`）、公告文字、分类和可选的 WhatsApp 咨询号码。
