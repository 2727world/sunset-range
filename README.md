# 暮野牧场 · Sunset Range

[**在线试玩**](https://gamesvibe.app/play/VvFoJXPNTBBlbgAAUZ_oC)　·　[作品页](https://gamesvibe.app/works/VvFoJXPNTBBlbgAAUZ_oC)　·　[课程演示与源码导读](docs/course.md)　·　[持续集成](https://github.com/2727world/sunset-range/actions)

![黄昏公路边的霓虹招牌和皮卡](public/posters/cover.webp)

早上七点，黑莓在红谷仓旁等你。她快要产犊了。西边围场的草还够吃几天，冷库里有两批待分割的牛肉。傍晚五点，夜班司机进店，想要一份边缘酥脆的芝士汉堡。

在这款 3D 网页经营游戏里，你要决定把时间花在谁身上、把哪批牛肉送上今晚的菜单，最后亲手把它煎好。

| 巡栏与刷毛 | 驾车送货 |
| --- | --- |
| ![牛只护理](public/posters/brush.webp) | ![皮卡](public/posters/drive.webp) |
| **手动煎烤** | **查看试煎切面** |
| ![铁板与炭烤](public/posters/griddle.webp) | ![试煎后观察夹心与粗绞颗粒](docs/slice.webp) |
| **装配与出餐** | **客人评价** |
| ![汉堡](public/posters/burger.webp) | ![公路餐厅](public/posters/counter.webp) |

## 第一天可以这样玩

1. **巡栏。** 点「围场」或者走近按 E。选择日粮，喂水，试试给一头牛亲手刷毛。注意换料、草量、气温、清洁和拥挤对健康与生长的影响。
2. **备肉。** 「绞肉台」里可以用肩胛、牛胸、牛小排、西冷、侧腹和牛脂调配肉馅。绞盘孔径可调至 3–10 毫米。鲜绞肉只保留两天，整块牛肉可以继续熟成。另有十种产地牛肉可选。
3. **开店。** 点「餐厅」选主推、定价、试煎或直接开门。首夜备有两款肉馅。点小票上的食材即可拿取，在煎台上观察焦边、油脂、蒸汽和芝士。想知道中心温度就手动插探针。
4. **出餐。** 把肉移到面包底上，按客人要求加料、盖上面包、配好边餐。客人会评价成品。点「看切面」可回看这块肉两面接触烤台的时间、内部纹理和夹心。
5. **留住熟客。** 第二晚班尼想吃店主推荐。做出他满意的招牌后，他会记住配料。复购时备好同品种、同部位比例和同绞盘的肉馅，他愿意多付 4 美元。

缺现金时可以在车库接一趟送货委托。进入收货圈后刹车停车。经营中可随时按 H 查看手册。生长、交易、烹饪和时间都经过简化，游戏数据仅用于模拟。

## 操作

| 场景 | 键鼠 | 触控 |
| --- | --- | --- |
| 牧场 | WASD 移动，拖动转向，Shift 奔跑，E 交互，V 换视角，M 看地图 | 左侧摇杆移动，拖动画面转向，点场景按钮 |
| 皮卡 | W/S 前进与倒车，A/D 转向，空格制动 | 摇杆与刹车键 |
| 煎制 | 1/2/3 选烤位，F 下肉或翻面，P 压肉，L 加盖，T 测温，R 装盘 | 长按压肉，上划翻面，拖到空位换炉或拖到装配盘 |
| 调味和装盘 | S 海盐，B 黑胡椒，Shift 加数字键换炉，Z 撤一层，C 盖面包，Enter 出餐 | 点小票或切换「煎台」「配菜」「装配盘」 |
| 观察 | Q 拉近烤位，V 近看汉堡，Esc 返回 | 点放大镜或汉堡图标，拖动旋转 |

双人对决从主菜单进入。房主把六位房间码给朋友，双方准备后同时开灶。四分钟内各做两份相同订单，按成交质量与速度计分。对决不消耗单人库存，离场会结束比赛。建议使用两个浏览器档案或两台设备。

## 独立版快速启动

需要支持 WebGL 2 的现代浏览器和 Node.js 22.13 以上版本，推荐 Node.js 24。仓库已包含可用的模型、贴图与字体。运行游戏无需安装 Blender。

```sh
npm ci
npm start
```

打开 <http://127.0.0.1:4250>。启动时会自动构建独立网页并在 `data/sunset.db` 建立 SQLite 数据库。关闭前可从「存档与账号」导出备份。主机、端口和浏览器档案共同影响本机身份，清除浏览器数据前请先备份。跨平台迁移使用游戏内导出与恢复。

| 版本 | 构建 | 保存 | 双人对决 |
| --- | --- | --- | --- |
| VibeHub | `npm run build` 生成 `dist/` | 游客本机保存，登录后可手动读写 SDK 云存档 | VibeHub SDK v3 房间，房主模拟 |
| 独立课程版 | `npm run build:local` 生成 `exports/site/`，配套 Node.js 服务 | 本机与 SQLite 或 MySQL，带版本冲突检查 | 原生 WebSocket 客户端连接 Node.js 裁判 |

两种版本共享经营、烹饪、评分、画面与操作。它们的房间和在线存储彼此独立。独立版默认只在回环地址监听。详见 [部署、MySQL 与自测](docs/course.md) 和 [联机架构](docs/architecture.md)。

## Windows 免安装包

在已安装官方签名版 Node.js x64 的 Windows 电脑上，用 PowerShell 运行 `./tools/windows/package.ps1`。脚本将独立版、生产依赖和本机 Node.js 运行时放入 `exports/` 下的 ZIP。完整解压后双击 `Start.cmd` 打开游戏，`Stats.cmd` 可查看本机 SQLite 统计。发布包固定使用本机回环地址，使用 MySQL 或局域网时请从源码启动独立版。

## 构建与验证

```sh
npm ci
npm run build:all
npm test
npx playwright install chromium
node test/release.js
npm run test:browser
npm run db:inspect
```

[Blender 源文件](art)　·　[建模脚本](tools/blender)　·　[游戏规则](public/core)　·　[WebGL 渲染](public/render)　·　[服务端](server)　·　[美术与依赖授权](CREDITS.md)
