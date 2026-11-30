import { describe, expect, it } from 'vitest'
import { classifyIngredient, cleanInline, parseIngredients, parseRecipe, parseSteps, splitIngredient } from './howtocook.mjs'

const SAMPLE = `# 西红柿炒鸡蛋的做法

![成品](./西红柿炒鸡蛋.jpg)

一道酸甜开胃的家常菜。

预估烹饪难度：★★

预估卡路里：252 大卡

## 必备原料和工具

* 西红柿
* 鸡蛋
* 盐、生抽
* 糖（可选）

### 工具

* 炒锅

## 计算

每份：

* 西红柿 = 1 个（约 180g） * 份数

## 操作

1. 西红柿洗净
2. 可选：去皮

  - 开水烫表皮

3. 翻炒 **20 秒**

\`\`\`mermaid
graph TD
\`\`\`

## 附加内容

* 快速做法

如果您遵循本指南的制作流程而发现有问题或可以改进的流程，请提出 Issue 或 Pull request 。
`

describe('cleanInline', () => {
  it('去掉链接地址、图片和加粗,保留乘号与反引号', () => {
    expect(cleanInline('参考[热锅凉油](../tips/a.md) ![x](a.jpg) **注意**')).toBe('参考热锅凉油 注意')
    expect(cleanInline('加入 `1g * 份数` 的盐')).toBe('加入 `1g * 份数` 的盐')
    expect(cleanInline('直至*外皮焦黑*，取出')).toBe('直至外皮焦黑，取出')
  })
})

describe('splitIngredient', () => {
  it('按顿号拆分,括号内容作为备注并识别可选', () => {
    expect(splitIngredient('盐、生抽').items.map((i) => i.name)).toEqual(['盐', '生抽'])
    expect(splitIngredient('糖（可选，制作甜口）').items[0]).toEqual({ name: '糖', optional: true, note: '制作甜口' })
  })
  it('识别分组标题和说明句', () => {
    expect(splitIngredient('原料：')).toEqual({ label: '原料' })
    expect(splitIngredient('注：请尽量把刀磨锋利。').note).toBeDefined()
  })
  it('去掉用量,逗号后的描述进备注', () => {
    expect(splitIngredient('腊肠 1 根').items[0].name).toBe('腊肠')
    expect(splitIngredient('大蒜 3-5 瓣').items[0].name).toBe('大蒜')
    expect(splitIngredient('黑鳕鱼，带皮').items[0]).toEqual({ name: '黑鳕鱼', optional: false, note: '带皮' })
  })
  it('处理"可选:"与"主料:"前缀', () => {
    expect(splitIngredient('可选：罗勒碎').items[0]).toMatchObject({ name: '罗勒碎', optional: true })
    expect(splitIngredient('主料：`大肉`、`鸡蛋`（可选）').items).toEqual([
      { name: '大肉', optional: false },
      { name: '鸡蛋', optional: true },
    ])
  })
})

describe('classifyIngredient', () => {
  it.each([
    ['西红柿', 'main'],
    ['洋葱', 'main'],
    ['黄油', 'main'],
    ['火锅底料', 'main'],
    ['生抽', 'seasoning'],
    ['食用油', 'seasoning'],
    ['小葱', 'seasoning'],
    ['白胡椒粉', 'seasoning'],
    ['清水', 'seasoning'],
    ['炒锅', 'tool'],
    ['刀和砧板', 'tool'],
  ])('%s → %s', (name, kind) => {
    expect(classifyIngredient(name)).toBe(kind)
  })
})

describe('parseIngredients', () => {
  it('分组标题下的子项是原料,普通项下的子项并入备注', () => {
    const items = parseIngredients(['- 原料:', '  - 奇异果', '- 工具', '  - 榨汁机', '- 菜刀', '  - 刀片厚度在 5-7mm 为最佳。'])
    expect(items).toEqual([
      { name: '奇异果', kind: 'main', optional: false },
      { name: '榨汁机', kind: 'tool', optional: false },
      { name: '菜刀', kind: 'tool', optional: false, note: '刀片厚度在 5-7mm 为最佳。' },
    ])
  })
})

describe('parseSteps', () => {
  it('编号项成步,缩进项成细节,小标题作为小节', () => {
    const steps = parseSteps(['### 准备', '1. 洗菜', '  - 用清水', '2. 切块', '### 烹饪', '1. 下锅'])
    expect(steps).toEqual([
      { text: '洗菜', details: ['用清水'], section: '准备' },
      { text: '切块', section: '准备' },
      { text: '下锅', section: '烹饪' },
    ])
  })
})

describe('parseRecipe', () => {
  const recipe = parseRecipe(SAMPLE, {
    relPath: 'dishes/vegetable_dish/西红柿炒鸡蛋/西红柿炒鸡蛋.md',
    category: 'vegetable_dish',
    exists: () => true,
  })
  it('解析元信息', () => {
    expect(recipe).toMatchObject({
      id: '西红柿炒鸡蛋',
      name: '西红柿炒鸡蛋',
      difficulty: 2,
      calories: 252,
      description: '一道酸甜开胃的家常菜。',
      image: 'dishes/vegetable_dish/西红柿炒鸡蛋/西红柿炒鸡蛋.jpg',
    })
  })
  it('解析原料、步骤并丢弃样板话和代码块', () => {
    expect(recipe.ingredients.map((i) => `${i.name}:${i.kind}`)).toEqual([
      '西红柿:main',
      '鸡蛋:main',
      '盐:seasoning',
      '生抽:seasoning',
      '糖:seasoning',
      '炒锅:tool',
    ])
    expect(recipe.steps).toEqual([
      { text: '西红柿洗净' },
      { text: '可选：去皮', details: ['开水烫表皮'] },
      { text: '翻炒 20 秒' },
    ])
    expect(recipe.tips).toEqual([{ type: 'li', text: '快速做法', level: 0 }])
  })
})
