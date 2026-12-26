# HMCL-docs

[![Build Status](https://drone.hmcl.net/api/badges/huanghongxun/HMCL-docs/status.svg)](https://drone.hmcl.net/huanghongxun/HMCL-docs)

Hello Minecraft! Launcher 帮助文档仓库，使用 [VitePress](https://vitepress.dev/) 和 Node.js 构建静态网站。文章使用 Markdown 编写，网站由 Nginx 提供静态文件。

您可以通过对本仓库提交 Pull Request 的方式来为 HMCL 帮助文档贡献自己的力量！
本仓库内容使用 Attribution-NonCommercial 4.0 International (CC BY-NC 4.0) 协议（附带额外条款）开放，协议内容请参见 [LICENSE](LICENSE) 文件。

## 相关链接

[Hello Minecraft! Launcher 帮助文档仓库网站](https://docs.hmcl.net)

## Markdown

每篇文章由 Markdown 编写。如果你不知道什么是 Markdown，我们推荐你先大概了解一下这个排版工具。

我们推荐你使用 Typora 编写 Markdown 文章，该软件的使用方法和 Word 等传统文字排版软件相似，易于使用。

请注意，你在使用 Typora 时，请在 `文件 -> 偏好设置 -> 图像` 中，将 `插入图片时...` 选项修改为复制到指定路径 `/assets/img/docs/${filename}` 目录。

## 贡献

文档按集合组织，文章放在 `_<collection>/` 中，图片放在对应的资源目录中。如果你要提交 PR，请沿用现有集合，不要将新文章的 md 文件直接放在根目录下。

每篇文章结构如下：

```
_<collection>/<article>.md

assets
 * img
   * docs
     * <article>
       * img1.png
       * img2.png
       * ...
```

其中，`<collection>` 表示集合，如 `multiplayer` 表示多人游戏、`modpack` 表示整合包，`<article>` 表示你的文章的英文唯一标识（尖括号表示占位符，不要直接提交 `<article>`，请确保其唯一且简短）。请仅使用英文字母、数字、中划线、下划线字符作为唯一标识，不要使用空格、英文句点、中文字符。请确保资源文件夹名和 md 文件名一致，具体可以参考已有文章目录格式。

每篇文章由 Markdown 编写的 `<article>.md` 文件及附带图片组成（文章的图片请放置到 `/assets/img/docs/<article>` 目录中）。Markdown 文件开头应包含由 `---` 包围的 YAML Front Matter，提供标题 `title`、简介 `excerpt`、日期 `date`、作者 `author` / `authors` 等元数据。

原图继续放在 `assets/`。构建时会为 PNG、JPEG、TIFF 生成额外 WebP，并让页面优先加载 WebP、以原图回退。自动生成的 WebP 只写入 `_site/`，不需要提交到仓库。

### 添加新文章

添加新文章时，请确保将内容按照上述格式要求存放。你也可以参考已经写好的文章格式。

- 侧边栏目录以及供 HMCL 启动器读取的 `/index.json` 会在构建时**自动根据各集合目录生成**，无需手动维护。
- 切记不要在一个添加新文章的 PR 里修改其他文章的内容。

### 修改已有文章

修改已有文章时，请确保你的 PR 仅修改一个文章内容，并在该文章 Front Matter 的 `author` / `authors` 中署名。

### PR 预览

仓库维护者可通过在 PR 下评论 `/preview create`、`/preview watch`、`/preview remove`，或添加对应 `preview/*` 标签触发 GitHub Pages PR 预览构建（配置见 [.github/workflows/pr-preview.yml](.github/workflows/pr-preview.yml)）。

### 本地开发与构建

项目使用 VitePress 构建，不需要安装 Ruby 或 Bundler。

#### 前置条件

- Node.js 20.10+ / 22 / 24（CI 使用版本见 [.nvmrc](.nvmrc)）。
- pnpm，版本由 [package.json](package.json) 的 `packageManager` 固定。

#### 下载源码

> 以 `git` 为例，您也可以通过 GitHub 下载源码压缩包或其它方式下载源码。

```shell
# 克隆项目到本地
git clone https://github.com/HMCL-dev/HMCL-docs.git
# 进入项目根目录
cd HMCL-docs
```

#### 安装依赖

```shell
corepack enable
pnpm install --frozen-lockfile
```

仓库的 [.npmrc](.npmrc) 默认使用腾讯云 npm 镜像源。

#### 启动本地开发服务器

```shell
pnpm dev
```

默认访问 <http://localhost:5173>（可通过 `pnpm dev --port 5174` 指定端口）。修改文章、组件或 [.vitepress/theme/style.css](.vitepress/theme/style.css) 后支持热更新。

#### 本地构建与预览产物

```shell
pnpm build
pnpm preview
```

构建产物位于 `_site/`，预览地址默认为 <http://localhost:4173>（可通过 `pnpm preview --port 4174` 更换端口）。本地验证若想跳过 `sharp` 的 WebP 转码以加快构建，可设置 `DISABLE_WEBP=1`。`_site/`、`.vitepress/cache/` 和 `node_modules/` 不应提交到仓库。

运行构建兼容性测试：

```shell
pnpm test
```

### Docker 部署

先安装依赖并构建静态文件，再构建和启动 Nginx 镜像：

```shell
pnpm build
docker build -t hmcl-docs:local .
DOCS_IMAGE=hmcl-docs:local docker-compose up -d
```

默认访问地址为 <http://127.0.0.1:3005>。使用 Compose 插件的环境可将 `docker-compose` 替换为 `docker compose`。

如果 3005 已被现有站点占用，可以在另一个端口并行预览：

```shell
DOCS_PORT=13005 DOCS_IMAGE=hmcl-docs:local \
  docker-compose -p hmcl-docs-preview up -d
```

此时访问 <http://127.0.0.1:13005>。镜像基于官方 Nginx，包含静态产物和 Nginx 配置，使用非 root 用户及只读文件系统，不挂载宿主机网页目录。

### Drone 发布

[.drone.yml](.drone.yml) 在 `main` 分支推送后依次安装依赖、运行 `pnpm build`、使用 Kaniko 构建并推送镜像到 `registry.hmcl.net/image/hmcl-docs:latest`，最后通过受限 SSH 更新服务器上的 Compose 服务（`/data/docs.hmcl.net/docker-compose.yml`）。镜像构建不需要特权模式或 Docker socket。

所需 Drone Secrets：
- `docs_registry_username`、`docs_registry_password`：镜像仓库认证凭据。
- `docs_deploy_host`、`docs_deploy_key`、`docs_deploy_fingerprint`：部署主机地址、受限 SSH 密钥与主机公钥指纹。
