# meting-api-deploy

基于 `ghcr.io/metowolf/meting-api:latest` + `nginx:1.27-alpine` 的 Docker Compose 部署配置、前端静态页与网易云 HTTPS 持久化补丁。

## 目录结构

```text
.
├── compose.yaml              # Docker Compose 编排（含 Bun --preload 补丁挂载）
├── nginx.conf                # Nginx 反向代理与静态页面路由（监听容器 80 -> 宿主 3000）
├── patches/
│   └── netease-https.js      # 网易云 HTTP -> HTTPS 升级及 Bun idleTimeout 补丁
└── site/
    ├── index.html            # 首页说明页
    ├── style.css             # 样式表
    ├── test.html             # APlayer 试听测试页
    └── test.js               # 测试页示例脚本
```

## 补丁说明（`patches/netease-https.js`）

针对使用 `ghcr.io/metowolf/meting-api:latest`（内置 `@meting/core` 1.6.2）时网易云接口频繁超时 / 502 的问题，通过 Bun `--preload` 只读挂载方式持久化修复（镜像升级不丢失）：

1. **网易云接口强制走 HTTPS**：拦截 `globalThis.fetch`，将发往 `music.163.com`、`interface.music.163.com`、`interface3.music.163.com` 的 `http://` 请求自动升级为 `https://`（支持 `string`、`URL` 和 `Request`），规避部分网络/TUN 环境下明文 HTTP `eapi` POST 超时问题。
2. **对齐 Bun 与 Nginx 超时**：为 `Bun.serve` 默认补充 `idleTimeout: 65`，与 `nginx.conf` 中的 `proxy_read_timeout 60s` 对齐，避免慢请求被提前断开导致 Nginx 返回 `502 Bad Gateway`。

## 部署方式

1. 按需修改域名配置（当前默认为 `https://meting.yuk1.org`）：
   - `compose.yaml` 中的 `METING_URL`
   - `nginx.conf` 中的 `X-Forwarded-Host` 与 `X-Forwarded-Url`
2. 启动服务：

```bash
docker compose up -d
```

若重建了 `meting-api` 容器，建议同步重载 Nginx 以刷新上游容器 IP 解析：

```bash
docker exec meting-proxy nginx -s reload
```

3. 验证：

```bash
curl -sS "http://127.0.0.1:3000/api?server=netease&type=song&id=473403185"
curl -sS "http://127.0.0.1:3000/api?server=tencent&type=song&id=002Rnpvi058Qdm"
```

访问 `http://127.0.0.1:3000/` 查看首页，访问 `http://127.0.0.1:3000/test` 打开试听测试页。

> 说明：如在上游启用了自定义 `METING_TOKEN`，请在前端测试页覆盖 `window.METING_TOKEN`，不要将真实密钥提交到仓库。
