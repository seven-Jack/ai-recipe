# ai-recipe · AI 电子菜谱

> 状态:🦴 骨架阶段。先定逻辑与框架,再逐层补充内容。

一个以「中文家常菜」为核心的 AI 电子菜谱:告诉它冰箱里有什么、想吃什么、有什么忌口,它给出**可照着做、不翻车**的菜谱、一周菜单和采购清单。

## 目标

1. **能找到**:按食材 / 口味 / 时间 / 难度 / 忌口检索菜谱。
2. **能生成**:菜库里没有时,AI 基于真实菜谱生成,并标明来源与置信度。
3. **能收进来**:链接、截图、视频(小红书/抖音/B站)一键转成结构化菜谱。
4. **能安排**:周菜单、采购清单、冰箱库存、营养估算。
5. **能开放**:CLI、Web、MCP Server,方便接入其他 Agent。

## 架构一览

```
 数据层            AI 层                  服务层              入口
 HowToCook  ─┐   ┌ 检索(RAG)  ┐         ┌ FastAPI  ┐       ┌ Web
 用户菜谱    ─┼─► │ 生成(LLM)  │ ──────► │  API     │ ────► │ CLI
 导入(链接/  ─┘   │ 识别(视觉) │         └ MCP Srv  ┘       └ MCP / Agent
  视频/图片)      └ 规划/营养  ┘
        └── 统一菜谱 Schema(data/schema)
```

详见 [docs/architecture.md](docs/architecture.md)。

## 文档导航

| 文档 | 内容 |
|---|---|
| [docs/research/landscape.md](docs/research/landscape.md) | 市面项目调研(GitHub、国内 App、海外 App) |
| [docs/research/feature-matrix.md](docs/research/feature-matrix.md) | 功能对比矩阵与差异化定位 |
| [docs/architecture.md](docs/architecture.md) | 模块、数据流、技术选型 |
| [docs/design.md](docs/design.md) | 设计风格:Hello Kitty 风(原创素材) |
| [docs/roadmap.md](docs/roadmap.md) | 分阶段路线图(骨架 → 血肉 → 打磨) |
| [docs/adr/](docs/adr/) | 架构决策记录 |

## 目录结构

```
data/schema/     统一菜谱 Schema(JSON Schema)
data/recipes/    结构化菜谱(由 HowToCook 等转换)
services/api/    后端 API(FastAPI)
services/mcp/    MCP Server
apps/web/        Web 前端
prompts/         提示词与评测集
scripts/         数据转换与抓取脚本
docs/            调研、架构、路线图
```

## 许可

代码 MIT。菜谱数据来源及各自许可见 [docs/research/landscape.md](docs/research/landscape.md) 与 `data/README.md`(待补)。
