# 市面项目调研

> 星标数取自 GitHub API,抓取于调研当日,会变动。🔲 = 待补充(下一阶段逐项深挖)。

## A. GitHub 开源项目

### A1. 菜谱数据与内容
| 项目 | ⭐ | 定位 | 对本项目的价值 |
|---|---|---|---|
| [Anduin2017/HowToCook](https://github.com/Anduin2017/HowToCook) | ~104k | 程序员做饭指南,Markdown 菜谱,含难度与卡路里 | **首选中文数据源**;衍生项目众多(微信小程序、LLM 推荐系统、iOS 周计划 App) |
| [cooklang/spec](https://github.com/cooklang/spec) | ~0.7k | Cooklang 纯文本菜谱标记语言规范 | 参考其"食材/步骤/计时"内联语法设计 Schema |
| [hhursev/recipe-scrapers](https://github.com/hhursev/recipe-scrapers) | ~2.3k | 从上百个菜谱网站抓取结构化数据 | 链接导入的底层方案之一 |

### A2. 自托管菜谱管理(非 AI 为主)
| 项目 | ⭐ | 技术栈 | 亮点 |
|---|---|---|---|
| [mealie-recipes/mealie](https://github.com/mealie-recipes/mealie) | ~14k | Python + Vue | URL 导入、周菜单、购物清单、REST API;有社区 AI 分支 |
| [TandoorRecipes/recipes](https://github.com/TandoorRecipes/recipes) | ~8.8k | Django | 功能最全;社区在讨论拍照/语音转菜谱的 AI 集成 |
| [TomBursch/kitchenowl](https://github.com/TomBursch/kitchenowl) | ~3.9k | Flask + Flutter | 家庭协作、移动端 |

### A3. AI 菜谱生成(多为小项目,可借鉴思路)
| 项目 | ⭐ | 做法 |
|---|---|---|
| 基于 HowToCook 的 LLM 推荐系统(GitHub topics/cook 下) | 🔲 | 个性化菜单、购物清单、步骤规划 |
| [qwer61222-afk/ai-cook-chef](https://github.com/qwer61222-afk/ai-cook-chef) | 1 | LangChain 中餐助手:图片识别、用户画像、对话记忆 |
| [pengxing-code/video-to-recipe](https://github.com/pengxing-code/video-to-recipe) | 0 | 视频转写 + 抽帧 → 可溯源 Markdown 菜谱 |
| [Madhumethra/AI-RECIPE-GENERATION](https://github.com/Madhumethra/AI-RECIPE-GENERATION) | 77 | CNN 识别食材 + LLM 生成 |
| [johnmaeda/Mr-Maeda-Cozy-AI-Kitchen](https://github.com/johnmaeda/Mr-Maeda-Cozy-AI-Kitchen) | 62 | 提示词式 AI 菜谱 |
| [rikksullenberger/mealie-ai](https://github.com/rikksullenberger/mealie-ai) | 3 | Mealie 分支,加 AI 生图与生成菜谱 |
| 其他(RAG + ChromaDB + LangGraph + USDA 营养 + MCP 的食材转菜谱项目) | 🔲 | 技术路线与本项目最接近,需定位具体仓库 |

结论:**GitHub 上没有成熟的"中文 + AI + 开放数据"项目**。高星项目要么只有数据(HowToCook),要么只有管理功能(Mealie/Tandoor);AI 项目星标都很低,多为 Demo。这是空位。

## B. 国内产品(小红书 / 抖音 / App)
| 产品 | 类型 | 观察到的 AI 相关能力 |
|---|---|---|
| 下厨房 | UPGC 菜谱社区 | 内容库大,社区驱动 🔲 AI 功能待核实 |
| 豆果美食 | 菜谱社区 | 宣称 300 万菜谱 🔲 |
| 老板食神(ROKI) | 厨电 + App | 宣称基于 AI 烹饪大模型,联动设备 |
| 拾味 | 独立 App | 个性化菜谱、拍照成菜、食材匹配、买菜清单 |
| 饿不着 | 独立 App | AI 营养师:按家人健康状况生成三餐与用量、购物清单 |
| 谱提 Pullit | 独立 App | **把视频/图文变成结构化食谱**(痛点:收藏后找不到、视频无用量) |
| 时食记 | 独立 App | 从下厨房/小红书笔记导入菜谱,冰箱库存,三餐规划 |
| 小红书/抖音站内 | 内容平台 | 以收藏夹和视频为主,无结构化;催生了"导入类"工具(如 Chrome 插件"在小红书上找菜谱") |
| 豆包 / DeepSeek / 通用大模型 | 通用助手 | 用户直接问"家常做菜哪个 AI 好用",核心诉求是**量化、步骤稳、不翻车** |

🔲 待补:小红书/抖音上"AI 做饭"相关高赞笔记与话题的**用户真实痛点**(需人工检索,平台无开放 API)。

## C. 海外产品
| 产品 | 强项 |
|---|---|
| SuperCook | 按已有食材匹配现有菜谱,AI 拍照识别,>1100 万菜谱聚合 |
| ChefGPT / DishGen | 提示词生成菜谱,PantryChef 模式 |
| Eat This Much | 营养目标驱动的周计划 + 采购同步 |
| Samsung Food | 菜谱收藏 + 计划 + 社区 |
| Honeydew / Remy | 从 Instagram/TikTok/YouTube 导入菜谱,转周计划 |
| Mealime / SideChef / Whisk | 🔲 |

## D. 提炼出的共性模块
1. **导入**:链接 / 截图 / 视频 → 结构化菜谱(增长最快)
2. **食材驱动**:冰箱/拍照 → 能做什么
3. **计划**:周菜单 + 采购清单 + 营养
4. **烹饪模式**:分步、计时、语音、防翻车
5. **生成可信度**:AI 菜谱易"编"用量和时间,需 RAG 锚定真实菜谱

## 来源
- GitHub API(星标)与 GitHub Topics 页面
- [Tandoor vs Mealie vs KitchenOwl (Cooklang blog)](https://cooklang.org/blog/42-tandoor-vs-mealie-vs-kitchenowl/)
- App Store 商品页:[谱提](https://apps.apple.com/jp/app/%E8%B0%B1%E6%8F%90-pullit/id6759403019)、[拾味](https://apps.apple.com/us/app/%E6%8B%BE%E5%91%B3/id6748670235)、[饿不着](https://apps.apple.com/us/app/%E9%A5%BF%E4%B8%8D%E7%9D%80/id6758020377?uo=4)、[老板食神](https://apps.apple.com/gt/app/roki%E6%99%BA%E8%83%BD%E7%83%B9%E9%A5%AA/id972641888)、[时食记](https://apps.apple.com/ch/app/%E6%97%B6%E9%A3%9F%E8%AE%B0-%E8%AE%B0%E5%BD%95%E8%8F%9C%E8%B0%B1%E5%92%8C%E5%86%B0%E7%AE%B1%E9%A3%9F%E6%9D%90-%E8%A7%84%E5%88%92%E4%B8%89%E9%A4%90%E5%88%B6%E4%BD%9C%E7%94%B5%E5%AD%90%E8%8F%9C%E5%8D%95/id6476509845?l=fr-FR)
- [linux.do 讨论:家常做菜哪个 AI 好用](https://linux.do/t/topic/2688819)
- 海外横评:[SuperCook 等(cliptics)](https://cliptics.com/blog/ai-meal-planning-grocery-list-fridge-photo-2026)、[Remy](https://www.remyapp.io/blog/best-ai-kitchen-assistant-apps-ranked-2026)、[itechguides](https://www.itechguides.com/best/ai-recipe-generators/)

(内容为转述与摘要。)
