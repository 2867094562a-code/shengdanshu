# Noël · 星河圣诞

Three.js / WebGL 2 静态贺卡，可直接部署到 GitHub Pages 的项目子路径。

## 预览

在仓库根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，再用 Chrome 或 Edge 打开 <http://127.0.0.1:8000/>。源码通过 ES 模块加载，双击 index.html 会遇到浏览器的本地文件限制。定制面板导出的 Noel.html 则可以直接双击播放。

- 点击跳过开场可直接看成树效果。拖动旋转，滚轮或双指缩放，长按聚星，双击烟花。
- 定制面板可调主题、形态、粒子姓名、画质、音乐、文案及照片。画质自动模式根据帧间隔调整主体粒子绘制数、像素比与辉光采样。
- 开启手势需要 HTTPS 或 localhost 和摄像头权限。比心切换爱心，伸掌切换星形，握拳回树，双手间距控制缩放。识别使用 MediaPipe，优先读取仓库中的资源，失败后尝试 CDN。切到后台会关闭摄像头。
- 在链接后加 `?a=0` 可静音进入。浏览器可能要求首次轻触后才允许有声播放。

## 分享

链接包含明文祝福与主题等参数，支持旧版 cfg 和 ln。请勿在链接里填写私密信息。照片和自选音乐仅在当前页面使用，刷新后清空。导出离线贺卡会携带选定曲目和压缩照片，建议仅向预期收件人分享。离线模式保留定制、动画和当前曲目，隐藏摄像头、文件导入、重新导出与链接分享。请确保有权分享使用的音乐和图片。

## 发布和回滚

将分支合并到 Pages 的发布分支，站点根目录保留 .nojekyll、index.html、style.css、app.js、src、vendor 和 music。若需要回滚，在发布分支用 git revert 撤销发布提交。原版提交为 `8f707313afeb95f81457a919eb511b8dfba08407`。

## 代码结构

app.js 初始化场景、镜头与时间轴。src/particles.js 处理粒子目标和运动，light.js 与 shaders.js 处理材质和光效，effects.js 处理屏幕特效，music.js 与 hands.js 分别控制音乐和手势，studio.js 管理相册和离线导出，config.js 和 math.js 提供配置与数学工具。

Great Vibes 字体来自 Google Fonts，授权文件见 vendor/GreatVibes-OFL.txt。
