# 改几行字，出一条粉笔黑板短视频

![左边是剧本，右边是出来的视频](docs/images/chalkboard.gif)

不用会编程，不用剪辑软件。在记事本里改几行中文，运行一条命令，就得到一条带音效的视频：写字、画框、换镜头、配音效都是自动的，竖屏横屏都能出。

- [第一次安装](#第一次安装)
- [做你自己的视频](#做你自己的视频)
- [六种镜头怎么写](#六种镜头怎么写)
- [仓库里的其他画风](#仓库里的其他画风)（要写代码）

## 改这几行字，出来就是这样

下面两条视频用的是同一套程序，一行代码都没改，只换了剧本。

**[溏心蛋.txt](styles/chalkboard/剧本/溏心蛋.txt)**，竖屏，23.7 秒

```text
片名：溏心蛋煮几分钟
画面：竖屏

[大标题]
字：溏心蛋到底*煮几分钟*？
小字：不用猜，看表就行

[数字跳出来]
数字：6 分半
字：水开了再下锅，*中火*煮
小字：冰箱里刚拿出来的鸡蛋

[清单]
标题：想不翻车，记住三步
- 用勺子*轻轻*放进去
- 到点马上捞出来
- 泡进冰水再剥壳

[结尾一句话]
字：想要蛋黄全熟，*再煮 4 分钟*
小字：今天早饭就试试
```

![溏心蛋的四个镜头](docs/images/chalkboard-egg.jpg)

**[雷有多远.txt](styles/chalkboard/剧本/雷有多远.txt)**，横屏，19.6 秒

```text
片名：雷离你有多远
画面：横屏

[大标题]
字：雷离你*有多远*？
小字：数几秒就知道

[左右对比]
左标题：闪电
左：*一眨眼*就到
右标题：雷声
右：3 秒才走 1 公里

[箭头流程]
标题：几公里？这样算
- 看见闪电
- 数到雷响
- *除以 3*

[结尾一句话]
字：数不到 *30 秒*，赶紧进屋
小字：雷就在 10 公里以内
```

![雷有多远的四个镜头](docs/images/chalkboard-thunder.jpg)

## 第一次安装

只用做一次。下面按 Windows 10 / 11 写，Mac 看这一节最后。

**1. 装两个免费软件。** 按键盘上的 Win 键，输入 `cmd`，回车，会打开一个黑色窗口。把下面两行一行一行粘贴进去，每行按一次回车，等它跑完：

```bat
winget install -e --id OpenJS.NodeJS.LTS
winget install -e --id Gyan.FFmpeg
```

Node.js 负责运行程序，FFmpeg 负责把画面合成视频。中间如果问你是否同意，输入 `y` 回车。装完**把黑色窗口关掉**，不然它找不到刚装的软件。

> 提示找不到 `winget`：到 [nodejs.org](https://nodejs.org/) 下载 LTS 版安装；FFmpeg 到 [ffmpeg.org](https://ffmpeg.org/download.html) 下载，并把里面的 `bin` 文件夹加进系统的 Path。

**2. 下载这个仓库。** 点本页上方绿色的 **Code** 按钮，再点 **Download ZIP**。下载完右键“全部解压缩”。

**3. 在文件夹里打开黑色窗口。** 进到解压出来的文件夹，要能看到 `chalk.mjs` 这个文件。点一下窗口上方的地址栏，把里面的字删掉，输入 `cmd`，回车。

**4. 装这个工具自己要用的东西。** 一行一行粘贴，等上一行跑完再贴下一行：

```bat
npm install
npm run setup
```

第二行会下载一个专门用来画画面的浏览器，装好后占 280 MB 左右，不影响你平时用的浏览器。

**5. 出第一条视频：**

```bat
node chalk.mjs 出片 溏心蛋
```

看到“视频在：……”就成功了。照它写的位置打开文件夹，双击里面的 mp4。

<details>
<summary>Mac 怎么装</summary>

先装 [Homebrew](https://brew.sh/zh-cn/)，然后在“终端”里运行 `brew install node ffmpeg`。第 2、4、5 步一样；第 3 步换成在“终端”里输入 `cd ` 加一个空格，把解压出来的文件夹拖进窗口，回车。Mac 上还没有实际测试过。

</details>

<details>
<summary>装的时候出问题了</summary>

- **“npm.ps1，因为在此系统上禁止运行脚本”**：你打开的是蓝色的 PowerShell。关掉，按第 3 步用 `cmd` 打开。
- **“node 不是内部或外部命令”**或**“没有找到 ffmpeg”**：装完软件后没有关掉旧窗口。关掉重新打开；还不行就重启电脑。
- **`npm install` 很久不动**：换成国内镜像，运行 `npm install --registry=https://registry.npmmirror.com`。
- **`npm run setup` 下载失败**：多半是网络断了，再运行一次。

</details>

## 做你自己的视频

1. 打开 `styles/chalkboard/剧本` 文件夹，复制一份 `模板.txt`，改个名字，比如 `我的第一条.txt`。
2. 用记事本打开，改冒号后面的字，保存。
3. 回到黑色窗口运行：

```bat
node chalk.mjs 出片 我的第一条
```

想先看看排版，不用等视频，每个镜头出一张图：

```bat
node chalk.mjs 看图 我的第一条
```

同一份剧本换个画面，在后面加“横屏”或“竖屏”：

```bat
node chalk.mjs 出片 我的第一条 横屏
```

视频和图片都在 `styles/chalkboard/out` 里。

写错了会告诉你错在第几行、怎么改：

```text
剧本“我的第一条.txt”有 3 处要改：

  第 1 行：“画面”只能写“竖屏”或“横屏”，现在写的是“竖平”。
  第 3 行：没有“大标提”这种镜头。你是不是想写“大标题”？能用的有：[大标题] [左右对比] [数字跳出来] [清单] [箭头流程] [结尾一句话]
  第 6 行：[清单] 至少要 2 条，现在有 1 条。每条单独一行，用“- ”开头。
```

## 六种镜头怎么写

![六种镜头](docs/images/chalkboard-shots.jpg)

每个镜头先写一行方括号里的名字，下面写内容。镜头的顺序和数量随便排，同一种可以用好几次。

| 镜头 | 必须写 | 可以不写 |
|---|---|---|
| `[大标题]` | `字：` | `小字：` |
| `[左右对比]` | `左标题：` `左：` `右标题：` `右：` | |
| `[数字跳出来]` | `数字：` `字：` | `小字：` |
| `[清单]` | `标题：`，加 2–6 条“- ”开头的内容 | |
| `[箭头流程]` | 2–5 条“- ”开头的内容 | `标题：` |
| `[结尾一句话]` | `字：` | `小字：` |

- **重点变黄**：用两个星号包起来，像 `*重点*`。
- **停多久**：不用写，按字数自动算。想自己定就在镜头里加一行 `停：4`，单位是秒。
- **字太多**：会自动换行、缩小；实在放不下会提醒你最多写几个字。
- **竖屏还是横屏**：开头写 `画面：竖屏` 或 `画面：横屏`。字会避开抖音右边和下面的按钮。
- **音效**：写字、画框、擦黑板的声音都是程序合成的，跟着画面自动配，没有用别人的素材。没有背景音乐，需要的话发布时自己加。

---

## 仓库里的其他画风

这部分要会写代码。每一套都做出过完整的短视频，换一集需要重写剧情代码。

下面是五套心理学短视频画风（35–43 秒一集），外加两套音乐 MV 画风。画面、角色、字幕、音效全部由程序生成。

| 画风 | 效果 | 用在哪一集 |
|---|---|---|
| **舞台追光** `stage-spotlight` | ![](docs/images/stage-spotlight.jpg) | 聚光灯效应：全场都在看你吗 |
| **旧档案胶片** `archive-film` | ![](docs/images/archive-film.jpg) | 服从权威：你按到第几个 |
| **超市 POP 价签** `pop-price-tag` | ![](docs/images/pop-price-tag.jpg) | 锚定效应：你以为是自己判断的 |
| **神秘塔罗** `mystic-tarot` | ![](docs/images/mystic-tarot.jpg) | 巴纳姆效应：被说中不代表被看穿 |
| **拟手绘** `hand-drawn` | ![](docs/images/hand-drawn.jpg) | 第一印象：0.1 秒你就给他打了分 |

### 每套画风的做法

- **舞台追光**：每个镜头先画全彩的布景，再乘一张“光照图”。追光照到的地方有颜色，其余变成深蓝剪影，最后叠上光束里的雾和灰尘。
- **旧档案胶片**：整体去色成 1960 年代录像的棕黑色，只有电压表、红灯这类“红色发光层”保留颜色。再叠胶片颗粒、划痕、片门抖动和暗角。
- **超市 POP 价签**：荧光卡纸配马克笔。黑色粗描边，填色故意错位，数字是逐笔写出来的“泡泡字”。整个画面每秒轻微扭动 8 次，像手绘动画的“沸腾线”。
- **神秘塔罗**：在舞台追光的基础上做成占卜氛围，有星盘、原创塔罗牌、金线小人和烛光。
- **拟手绘**：米白纸面配铅笔线。线条每秒抖动 8 次，用蓝、红、黑三色，再加黄色荧光笔做强调。

### 音乐 MV 画风

另外两套是给歌曲做 MV 用的，放在 `mv-styles/` 里。

| 画风 | 效果 | |
|---|---|---|
| **三笔刷手绘** `hongdou-brush`（Python） | ![](docs/images/mv-hongdou-1.jpg) | ![](docs/images/mv-hongdou-2.jpg) |
| **团子故事版** `tiantian-story`（Remotion / React） | ![](docs/images/mv-tiantian-1.jpg) | ![](docs/images/mv-tiantian-2.jpg) |

- **三笔刷手绘**：水彩晕染、水墨、油画棒三支“笔刷”画同一套场景。歌曲进行中用遮罩转场切换笔刷（例如水彩从碗里的红豆晕开），歌词的样式也跟着画风变。画面按“一拍二”的节奏更新，像手绘动画。
- **团子故事版**：每句歌词对应一个小动作、小物件，讲一个人一天的故事。角色有 12 种表情，画面会跟着歌曲的能量起伏和节拍闪动。

> 这两套 MV 原本是为真实歌曲做的。仓库里**不含任何歌曲音频和原歌词**，歌词已经换成同样字数、同样时间点的示例句子。想做自己的 MV，就换上自己的歌曲和逐字 LRC 歌词（说明见 `mv-styles/tiantian-story/public/README.md`）。
> 三笔刷手绘的字幕用了 Windows 自带的华文行楷、华文楷体，在其他系统上需要改 `core.py` 里的字体路径。

```bash
# 三笔刷手绘：单帧 / 整片
cd mv-styles/hongdou-brush
python mv.py frame 20 out/frame.png
python mv.py render

# 团子故事版
cd mv-styles/tiantian-story
npm ci
npx remotion studio
```

### 设计思路

- **每一帧都能单独算**：`render(t)` 只依赖时间 `t`，所以可以多进程并行渲染，也能直接跳到任意一秒检查画面。
- **场景和引擎分开**：`engine.js` 是画风本身（画笔、光照、滤镜），`scenes/` 里是这一集的剧情。换一集只需要重写 `scenes/film.js`。
- **音效跟着画面走**：页面在关键动作处登记事件（`window.EV`），`mix.py` 按这些时间点用程序合成音效，不用任何音频素材。
- **自动检查字幕读速**：`render/readcheck.mjs` 会检查每句字幕停留的时间够不够读完（中文按每秒 6 个字算）。

### 目录结构

```
chalk.mjs            粉笔黑板：改剧本出片
styles/chalkboard/   粉笔黑板的画笔、镜头、音效；剧本在 剧本/ 里
render/              渲染工具（无头浏览器逐帧截图 → ffmpeg 编码）
styles/<画风>/
  index.html         页面入口，1920×1080 canvas
  engine.js          画风引擎
  scenes/            角色、道具、剧情（film.js）、封面
  mix.py             按事件合成音效
  tools/             音效库、字幕导出等
mv-styles/
  hongdou-brush/     三笔刷手绘 MV（Python + OpenCV）
  tiantian-story/    团子故事版 MV（Remotion）
build.sh             一键出片
```

### 怎么运行

需要 Node.js 20+、Python 3.10+ 和 ffmpeg。

```bash
npm install
npm run setup
pip install -r requirements.txt
sh build.sh stage-spotlight 全场都在看你吗
```

成片、字幕和封面会输出到 `styles/<画风>/out/`。

只想看某一帧，可以单独截图：

```bash
node render/still.mjs styles/hand-drawn 6 --out styles/hand-drawn/out/stills
```

> “神秘塔罗”用到两款开源字体，需要自己下载，见 `styles/mystic-tarot/fonts/README.md`。

## 致谢

`render/` 中的逐帧渲染工具来自 [lemo-opuscar](render/LICENSE-lemo-opuscar)（MIT）。所有画风引擎、角色和剧情都是本仓库原创。

粉笔黑板用的字体是[霞鹜文楷](https://github.com/lxgw/LxgwWenKai)（SIL OFL 1.1，可以免费商用），安装时自动下载，不放在仓库里。

## 许可证

MIT
