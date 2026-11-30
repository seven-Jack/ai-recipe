# 架构

> v0.1.0 是纯静态站:检索在浏览器里完成,浏览器直连用户填写的模型接口,没有 `services/api`。原因见 [ADR 0002](adr/0002-static-byok-v1.md)。下面的服务层是 v2 的目标,检索与提示词代码在 `apps/web/src/lib`,届时迁移复用。

## 核心原则
1. **数据优先**:先有统一 Schema,AI 只在结构化数据之上工作。
2. **RAG 锚定**:生成类答案必须引用菜库中的菜谱;无依据时显式标注"AI 推测"。
3. **模型可替换**:LLM / Embedding / 视觉模型走统一适配层。
4. **每层可单独运行**:数据层不依赖 AI,API 不依赖前端。

## 模块
| 模块 | 路径 | 职责 | 阶段 |
|---|---|---|---|
| Schema | `data/schema` | 菜谱 JSON Schema:标题、分类、难度、食材(名称/用量/单位)、步骤(含计时)、营养、来源、许可 | 1 |
| 数据管线 | `scripts/` | HowToCook Markdown → 结构化 JSON;校验;去重 | 1 |
| 检索 | `services/api` | 关键词 + 向量混合检索;按食材/忌口/难度过滤 | 2 |
| 生成 | `services/api` | RAG 生成、改写(减脂/少油/替换食材),输出遵循 Schema | 2 |
| 规划 | `services/api` | 周菜单、采购清单合并、库存扣减、营养汇总 | 2 |
| 导入 | `services/api` | URL / 图片 OCR / 视频转写 → Schema,附来源 | 3 |
| 视觉 | `services/api` | 拍照识别食材 | 3 |
| MCP | `services/mcp` | 暴露 search_recipe / generate_recipe / plan_week 等工具 | 2 |
| Web | `apps/web` | 搜索、详情、烹饪模式(分步+计时)、周计划 | 2 |
| 评测 | `prompts/` | 提示词版本 + 评测集(用量合理性、步骤完整性、幻觉率) | 2 |

## 数据流
```
HowToCook .md ─► scripts/convert ─► data/recipes/*.json ─► 校验(Schema)
                                          │
                                          ├─► 索引(全文 + 向量)
                                          ▼
 用户请求 ─► API ─► 意图解析 ─► 检索 top-k ─► LLM(带检索结果) ─► Schema 校验 ─► 响应
```

## 初步技术选型(可在 ADR 中修改)
| 层 | 选择 | 理由 |
|---|---|---|
| 后端 | Python + FastAPI | AI 生态、与 Mealie 等同栈便于参考 |
| 存储 | SQLite(+ sqlite-vec 或 Chroma) | 零运维、可自部署 |
| 前端 | React + Vite | 轻、易部署为静态站 |
| MCP | 官方 Python SDK | 与后端共享代码 |
| LLM | 适配层,默认 OpenAI 兼容接口 | 兼容 DeepSeek/通义/Ollama |

## 风险
- **版权**:HowToCook 为 Unlicense,但导入的小红书/抖音内容需只存结构化事实并注明来源,不存原文/原视频。
- **幻觉**:用量、火候、时间易被编造 → RAG + 规则校验(用量范围、步骤必含计时)。
- **食品安全**:过敏/生熟/温度类提示须来自规则库,不由 LLM 自由发挥。
