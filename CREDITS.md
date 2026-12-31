# 画面与素材许可

以下 [Poly Haven](https://polyhaven.com/license) 摄影材质与全景图使用 CC0 许可。tools/materials.py 下载源文件并在本地缩放、调整曝光、压缩成 WebP。

- [Wood Table](https://polyhaven.com/a/wood_table) · Dimitrios Savva
- [Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks) · Dimitrios Savva, Rico Cilliers
- [Oak Wood Planks](https://polyhaven.com/a/oak_wood_planks) · Dimitrios Savva
- [Wood Plank Wall](https://polyhaven.com/a/wood_plank_wall) · Dimitrios Savva
- [Red Brick](https://polyhaven.com/a/red_brick) · Rob Tuytel
- [Grass Ground](https://polyhaven.com/a/grass_ground) · Charlotte Baglioni
- [Dirt](https://polyhaven.com/a/dirt) · Charlotte Baglioni
- [Gravel Road](https://polyhaven.com/a/gravel_road) · Amal Kumar
- [Asphalt 01](https://polyhaven.com/a/asphalt_01) · Dario Barresi, Charlotte Baglioni
- [Leather Red 02](https://polyhaven.com/a/leather_red_02) · Rob Tuytel
- [Metal Plate](https://polyhaven.com/a/metal_plate) · Rob Tuytel
- [Dirty Concrete](https://polyhaven.com/a/dirty_concrete) · Rob Tuytel
- [Rock Wall 02](https://polyhaven.com/a/rock_wall_02) · Rob Tuytel
- [Brown Leather](https://polyhaven.com/a/brown_leather) · Rob Tuytel
- [Worn Planks](https://polyhaven.com/a/worn_planks) · Dimitrios Savva
- [Box Profile Metal Sheet](https://polyhaven.com/a/box_profile_metal_sheet) · Amal Kumar
- [Fabric Leather 01](https://polyhaven.com/a/fabric_leather_01) · Rob Tuytel
- [Golden Gate Hills](https://polyhaven.com/a/golden_gate_hills) · Dimitrios Savva, Jarod Guest
- [Belfast Sunset (Pure Sky)](https://polyhaven.com/a/belfast_sunset_puresky) · Greg Zaal, Dimitrios Savva, Jarod Guest

网页英文字体 Anton、Bevan、DM Mono、Rye 来自 Fontsource，按 SIL OFL 1.1 随包保留授权文件，见 public/fonts。中文使用同为 SIL OFL 1.1 的 Noto Sans SC，缺字由系统字体补足。构建脚本将中文字体及授权原文复制到输出包的 fonts 目录。

网页使用 Three.js、Lucide、meshoptimizer。授权原文随构建产物的 licenses.txt 提供。牛只、人物、厨房、皮卡、餐厅、牧场与牛舍的网格和美术由本项目脚本生成。牧犬麦粒、牧马栗风、棉尾兔、绿头鸭、白尾鹿和赤狐的原创 Blender 工程保存在 art/sheepdog.blend、art/horse.blend 和 art/wildlife.blend。人物及熟客配饰来自 art/rancher.blend，建模脚本在 tools/blender 目录。马甲绣章、手编牛项圈、牛舍器具、餐厅纪念柜与八件微缩礼物由 public/render 内的脚本绘制。远景角色由 tools/trail-models.js 从项目原有模型生成。七号街、牧站、风泵、收牛栏、外送货站和随风飘动的招牌旗使用原创几何和着色器。文档配图来自实机，部分画面使用带进度的演示存档或近景观察镜头。游戏的风、雨、脚步、铃铛、厨房和机械声为 Web Audio 实时合成。

## 角色配音

八位街坊和三位雇工均为虚构角色。中文对白为本作编写，在本地使用 Qwen3-TTS-12Hz-1.7B-VoiceDesign 和 Qwen3-TTS-12Hz-1.7B-Base（Qwen，Apache 2.0）设计虚构音色并合成，参考样片也由本作从文字描述生成，未经真人演员录制。成品按台词剪辑、调平、复听，用 FFmpeg 和 libmp3lame 编码。发行包只含成品音频，不含模型权重，游戏无需语音合成服务或麦克风权限。

- [Qwen3-TTS VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign)
- [Qwen3-TTS Base](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-Base)
