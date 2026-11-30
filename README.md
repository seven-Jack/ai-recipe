# ai-recipe · AI 电子菜谱

> 🎀 v0.1.0 已上线:**https://seven-jack.github.io/ai-recipe/**(手机打开体验最好)

一个以中文家常菜为核心的 AI 电子菜谱。告诉它冰箱里有什么、想吃什么,它从 374 道真实菜谱里帮你挑,再一步一步陪你做完。

| 首页 | 菜谱详情 | 烹饪模式 | 小猫厨师 |
|:---:|:---:|:---:|:---:|
| <img src="docs/images/home.jpg" width="200" alt="首页"> | <img src="docs/images/recipe.jpg" width="200" alt="菜谱详情"> | <img src="docs/images/cook.jpg" width="200" alt="烹饪模式"> | <img src="docs/images/chef.jpg" width="200" alt="小猫厨师"> |

<sub>小猫厨师截图用的是本地模拟接口,用来演示"不在菜库里的菜会被标出来"。</sub>

## 功能(v0.1.0)
- **菜库**:把 [HowToCook](https://github.com/Anduin2017/HowToCook) 的 374 道菜转成结构化数据。原料分为主料、调料和工具,并带难度、卡路里和成品图。
- **找菜**:可以按菜名或食材搜索,"番茄"能搜到"西红柿"这类同义词。支持按分类和难度筛选,也可以随机来一道。
- **冰箱模式**:选出家里有的食材,结果按"还差几样"排序。盐、油、葱姜蒜这类调料默认家里有。
- **烹饪模式**:一页一步,大字号。程序会识别步骤里的时间,点一下就能计时,时间到了响铃并震动。做饭时屏幕保持常亮,可以滑动或用键盘翻页。
- **收藏与采购清单**:同名食材自动合并,清单可以一键复制发给家人。
- **小猫厨师(AI)**:先在本地菜库里检索候选菜,再让大模型只从候选里推荐。不在菜库里的菜会标成"菜库里没有"。也可以针对某道菜提问,比如换什么料、怎么少放油、哪一步容易失败。
- **Hello Kitty 风界面**:糖果粉配色,圆角贴纸风。吉祥物"小猫厨师"是原创形象,见 [设计规范](docs/design.md)。

## 使用 AI(可选)
不配置 AI 也能用对话以外的全部功能。

1. 打开右上角 ⚙️,选服务商,填入 API Key。
2. 点"测试连接"。模型名经常更新,可以点"获取模型列表"重新选择。

| 服务商 | 接口地址 | 默认模型 |
|---|---|---|
| DeepSeek | `https://api.deepseek.com` | `deepseek-flash` |
| 通义千问(阿里云百炼) | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` |
| 硅基流动(有免费模型) | `https://api.siliconflow.cn/v1` | `Qwen/Qwen3-8B` |
| Kimi | `https://api.moonshot.cn/v1` | `kimi-k2.6` |
| OpenAI | `https://api.openai.com/v1` | 获取列表后选择 |
| Ollama(本机) | `http://localhost:11434/v1` | `qwen3:8b`。需设置 `OLLAMA_ORIGINS=https://seven-jack.github.io`,浏览器询问能否访问本机时选允许 |

上面几家都实测过允许浏览器直接调用(CORS)。智谱目前不允许,只能自己加一层代理。默认模型名是发布时(2026 年 11 月)的情况。

**隐私**:本站是纯静态网页,没有自己的服务器。API Key 只存在你的浏览器里,只会发给你填写的接口地址。对话内容不落盘,刷新就清空。

## 架构
```
HowToCook Markdown ─► scripts/build-data.mjs ─► data/recipes/recipes.json(Schema 校验)
                                                     │  构建时作为静态文件
                                                     ▼
浏览器:搜索 / 冰箱匹配 / 计时 ── 本地检索候选菜 ── 提示词 ──► 用户自己的模型接口(流式)
                                                     ▲                   │
                                                     └── 校验 [[菜名]] ◄──┘
```
v0.1.0 为什么不做后端,见 [ADR 0002](docs/adr/0002-static-byok-v1.md)。长期架构见 [docs/architecture.md](docs/architecture.md)。

## 本地开发
需要 Node 22 或更高版本。
```bash
npm install
npm run dev                      # http://localhost:5173
npm run check                    # 数据校验 + 单元测试 + lint + 构建
npm run data:build -- --update   # 从 HowToCook 最新版重新生成菜谱数据
```
推送到 `main` 后,GitHub Actions 会先跑一遍检查,再自动部署到 GitHub Pages。

## 目录
```
apps/web/          前端(Vite + React + TypeScript)
  src/lib/         搜索、冰箱匹配、时长识别、AI 检索与提示词(纯函数,有单元测试)
  src/pages/       页面
data/schema/       菜谱 JSON Schema
data/recipes/      生成的菜谱数据(见 data/README.md)
scripts/           HowToCook 转换与数据校验
docs/              调研、设计、架构、路线图、ADR
services/          v2 的 API 与 MCP Server(未开始)
```

## 文档
| 文档 | 内容 |
|---|---|
| [docs/v1-spec.md](docs/v1-spec.md) | 第一版的范围、页面、AI 设计和验收结果 |
| [docs/research/landscape.md](docs/research/landscape.md) | 市面项目调研(GitHub、国内 App、海外 App) |
| [docs/research/feature-matrix.md](docs/research/feature-matrix.md) | 功能对比与差异化定位 |
| [docs/design.md](docs/design.md) | 设计风格:Hello Kitty 风(原创素材) |
| [docs/architecture.md](docs/architecture.md) | 模块、数据流、技术选型 |
| [docs/roadmap.md](docs/roadmap.md) | 路线图 |
| [docs/adr/](docs/adr/) | 架构决策记录 |

## 致谢与许可
- 代码采用 MIT 许可。
- 菜谱内容和成品图来自 [Anduin2017/HowToCook](https://github.com/Anduin2017/HowToCook),许可为 Unlicense。发现菜谱有问题,欢迎去原仓库提 Issue。
- 界面只借鉴 Hello Kitty 的配色和可爱风格。"小猫厨师"是原创形象,与 Sanrio 及其角色无关。
