# TianshanOS 界面演示

官网演示运行 [TianshanOS 上游 WebUI](https://github.com/RMinte-AI/TianshanOS/tree/14dbf49075f19027d8bb9eccd92dabd682e0c47c/components/ts_webui/web)，界面版本为 0.7.1。新版导航、明暗主题、图表、表格和弹窗沿用设备端实现。官网弹窗、独立入口和各页面的直达入口均默认以英文打开，可在界面内切换中文。独立入口 `/tianshanos-demo/?lang=zh` 可以直接从中文开始。原有七个页面网址及 OTA 网址仍可直达，手机入口提示使用电脑体验。

设备面板显示一份 RM-01 示例配置。初始供电（28 V、5 A）、风扇占空比（15%）和温度（47.3°C）取自上游公开的设备面板截图，其余遥测及后续变化为本地样例。两张模型卡片保留旧演示的名称，初始分别为就绪和停止。启停、日志、风扇调速、灯光、目录、预设终端命令、自动化规则和 OTA 使用浏览器内的数据。设备地址来自示例网段，OTA 使用保留的 `demo.invalid` 域名。真实网络连接、密钥和账号写入仅供查看。关闭首页弹窗即结束本次演示。

## 加载与维护

首屏以实际 WebUI 渲染的设备面板作为占位，显示样例读数。主程序就绪后自动换成交互面板。浏览器首开只取所选语言，xterm 在进入终端页时加载。带内容指纹的资源可缓存一年。HTML 每次重新校验，静态资源可由 CDN 压缩。手机提示页不请求演示资源。

构建前运行 `npm ci`，随后在官网仓库根目录运行：

```sh
python3 scripts/tianshanos-demo/build.py /path/to/TianshanOS
```

生成文件位于此目录。模拟数据和设备响应在 `scripts/tianshanos-demo/device.js`，打包脚本固定上游提交、接入本地 API 与 WebSocket 模拟，并保留上游与第三方许可证。更新读数或上游版式后，以 `website/` 为根启动本地服务，重新生成两个语言的首屏片段，再构建一次：

```sh
node scripts/tianshanos-demo/capture.mjs http://127.0.0.1:8000
python3 scripts/tianshanos-demo/build.py /path/to/TianshanOS
```

官网本地 Pages 预览用 `npm run preview:ci`。修改后验证首页入口、独立端点、语言与外观、主要交互、无设备请求和弱网下的首屏交付。界面和许可证的对应源码见 `source.json` 和仓库内的构建脚本。
