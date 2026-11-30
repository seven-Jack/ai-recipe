# 菜谱数据

| 文件 | 说明 |
|---|---|
| `recipes/recipes.json` | 由 `scripts/build-data.mjs` 生成,不要手改。每行一道菜,方便看 diff |
| `schema/recipe.schema.json` | 数据格式(JSON Schema draft-07),CI 里用 `npm run data:validate` 校验 |

## 来源与许可
- 来源:[Anduin2017/HowToCook](https://github.com/Anduin2017/HowToCook),许可为 Unlicense(公有领域)。
- 文件头的 `source.commit` 记录了生成时用的提交,当前是 `58c1b9a`(2026-11-17),共 374 道菜。
- 成品图不放进本仓库。前端按同一个提交从 jsDelivr 加载,所以图片和文字始终对应。

## 转换规则
- `dishes/<分类>/` 下每个 Markdown 文件是一道菜,文件名作为 `id`。`template` 目录跳过。
- 原料来自"必备原料和工具"一节,按启发式规则分三类:
  - `tool`:在"工具"小标题下,或名称是锅、刀、碗、烤箱这类器具。
  - `seasoning`:盐、糖、酱油、醋、料酒、各种油、淀粉、香料、酱料、葱姜蒜、清水等。冰箱模式默认认为家里有。
  - `main`:其余全部。
  - 括号、破折号和"前缀:"后面的文字进 `note`;含"可选"等字样时 `optional` 为 true。
- "计算"和"附加内容"保留原文结构,转成 `h`(小标题)、`p`(段落)、`li`(列表项)块。
- 步骤来自"操作"一节:顶层编号项是一步,缩进项是这一步的细节,三级标题是小节名。代码块(多为流程图)丢弃。
- 链接只保留文字;反引号保留,用来标记 HowToCook 里的中间产物,比如 `鸡蛋液`。

## 更新数据
```bash
npm run data:build -- --update      # 拉取 HowToCook 最新提交并重新生成
npm run data:build -- --ref <sha>   # 用指定提交复现
npm run data:validate
```
校验门槛:Schema 通过、id 唯一、至少 300 道菜、95% 以上的菜识别出主料(当前 98.7%)。
