# TianshanOS 界面演示

本演示沿用 [TianshanOS 0.7.1](https://github.com/RMinte-AI/TianshanOS/tree/14dbf49075f19027d8bb9eccd92dabd682e0c47c/components/ts_webui/web) 的导航、配色、图表和布局。首页弹窗和独立入口默认英文，可在演示内切换中英文与明暗。独立入口可用 `/tianshanos-demo/?lang=zh` 直接打开中文。七个页签及 OTA 页面均可直达，移动端入口显示电脑体验提示。

系统页供电（28 V、5 A）、风扇占空比（15%）和温度（47.3°C）来自上游公开设备截图，其余为 RM-01 示例数据。访客可打开风扇设置、运行记录和系统日志。终端显示示例输出，设备设置与操作控件为只读。

`interface.html` 随首屏提供系统页。其余页签从 `pages/` 读取同源 HTML 片段，每个片段带本页所需的中英文标签。样式、图标、字体和交互脚本在 `assets/guide-071/`。改动可长期缓存的共享资源时同步更新版本路径与 `website/_headers`。上游来源见 `source.json`，原许可见 `UPSTREAM-LICENSE` 和 `PHOSPHOR-LICENSE`。

用 `npm run preview:ci` 启动本地 Pages 预览。对照七个页签和 OTA、语言与主题切换、弹窗与 Escape、移动端提示和官网入口进行验证。
