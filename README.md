# Wan 1.3B × AEON · 运镜对比

**[打开三路同步回放](https://japetus8.github.io/wan-aeon-camera/)　·　[English viewer](https://japetus8.github.io/wan-aeon-camera/#d00/en)**

20 个开发场景，60 段 AI 生成的原始视频。横移、前推和后拉各有同种子的对照。选择缩略图切换场景，按空格同步播放或暂停，用方向键逐帧查看。每个画面右上角都可以直接打开 MP4。

| Wan 原版 | AEON 四维引导 | 轻量蒸馏 |
|---|---|---|
| [![Wan](clips/d00/wan.jpg)](https://japetus8.github.io/wan-aeon-camera/#d00) | [![AEON](clips/d00/aeon.jpg)](https://japetus8.github.io/wan-aeon-camera/#d00) | [![Distilled](clips/d00/lite.jpg)](https://japetus8.github.io/wan-aeon-camera/#d00) |
| 完整提示词输入 | 在去噪过程中重建场景并投影 | 读取 Wan 特征，预测深度并修正潜变量 |

### 建议从这四组开始

- [旧书店走廊 · 前推](https://japetus8.github.io/wan-aeon-camera/#d02)　观察近处书架与远处座椅的相对变化。
- [河岸行人 · 右移](https://japetus8.github.io/wan-aeon-camera/#d05)　观察前景栏杆、人物和背景石桥的相对位移。
- [牧羊犬 · 后拉](https://japetus8.github.io/wan-aeon-camera/#d03)　观察主体跑动与背景后退的关系。
- [溪边的熊 · 左移](https://japetus8.github.io/wan-aeon-camera/#d11)　检查镜头移动时主体被裁切的情况。

### 实验范围

原版和两个实验方案共用场景描述、随机种子、负面提示词、30 步 UniPC、CFG 6 和 flow shift 8。原版直接使用运镜文字。两种实验方案采用固定机位提示与显式运镜指令，在第 13 次预测时调整生成过程。页面的「查看输入」列出了两种实际输入。四个方向各有 5 个场景。原版和实验方案使用的 GPU 型号有差异。这批样片参与了方法选择，展示中保留构图裁切、局部变形和动作偏差。

本仓库仅提供播放页面、样片和展示用数据。下载后解压并打开 `index.html` 可离线观看。每段视频为 832 × 480、81 帧、16 fps。默认播放 `stream/` 的同分辨率压缩预览。勾选「原始码率」切换到 `clips/` 中的原始生成文件。

### About

Compare the original [Wan 2.1 T2V 1.3B](https://github.com/Wan-Video/Wan2.1), a pipeline that uses [AEON](https://github.com/weiqi-zhang/AEON) during denoising, and a distilled camera controller with 727,009 additional parameters. The distilled version runs without AEON at inference. The viewer includes the original MP4s, prompts and seeds for all 20 development scenes. Results are illustrative and include failure cases. Comparing these pipelines alone does not isolate the effect of 4D motion.
