# 停车练习：2D / 3D

手机横屏练习倒车入库和侧方停车。两张地图各三个关卡，逐步加入立柱、护栏、停放车辆和更窄的操作空间。

## 直接运行

网页版：https://parking-lab-xiaohan.shady-tapir-6933.chatgpt.site

运行下面的构建命令后会生成 `dist/parking-offline.html`，它是独立的离线文件，包含游戏代码、3D 引擎、样式和车辆图片。在支持 JavaScript / WebGL 的桌面浏览器中打开即可。iOS 文件预览不一定执行 HTML 中的脚本，手机推荐使用已发布的网页版。

## 操作

- 拖动方向盘连续转向，左右各 1.5 圈。点击回正归零。
- D 前进 / R 倒车 / P 停车。行驶时须先踩刹车停稳才能换挡。
- 油门与刹车按住生效；自动挡松刹车会低速蠕行。
- 2D / 3D 可随时切换，保留车辆与关卡状态。
- 3D：单指拖动 / 鼠标拖动旋转；双指捏合 / 滚轮缩放；视角复位回到默认观察位置。
- 键盘：左右箭头转向、上箭头油门、下箭头或空格刹车；D / R / P 挡位，C 回正。

## 编辑与构建

Node.js 20 或更高版本：

```sh
npm ci
npm run build
npm test
npm run serve
```

浏览器访问本机 `http://localhost:8080`。`dist/index.html`、`style.css`、`app.mjs`、`physics.mjs` 和 `render3d.mjs` 是可编辑源码。构建生成 `game.js` 和独立 `parking-offline.html`。

## 模型与外观

天云灰 Audi A4L 风格车辆。车长 4.858 m、车宽 1.847 m、轴距 2.908 m，参考奥迪车型资料。使用低速单轨运动学，实际绘制内外前轮转角。方向盘转向比、最大前轮转角 35°、油门、制动和蠕行速度是游戏设定，未实车标定。碰撞采用车身矩形，不包含后视镜。

2D 车辆图片是生成并编辑的独立素材；3D 是使用这张素材和简化车身几何的游戏模型，不是厂商提供的精确三维 CAD。练习场和完成判定不是官方考场尺寸及扣分标准。

## 验证与限制

`npm test` 检查六关碰撞无交叉的可行轨迹、停入车位、直行与转弯几何、蠕行及制动。构建完成且单文件资源已内嵌。制作环境的自动浏览器预览未能启动，因此尚未完成浏览器点击、触控和画面验证，不宣称无 Bug。3D 不支持时自动回退到 2D。

参考：
- https://www.mathworks.com/help/nav/ref/bicyclekinematics.html
- https://www.audi.cn/zh/models/a/a4/a4l.html
- https://szjj.sz.gov.cn/ZTLM/ZT_JDJSZSB/CCLCT/content/post_11738826.html

Three.js 使用 MIT 许可，打包中保留其许可说明。车辆素材按用户指定的车型方向制作；项目与奥迪官方没有关联。
