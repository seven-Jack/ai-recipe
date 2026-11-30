#!/usr/bin/env node
// 校验 data/recipes/recipes.json:符合 JSON Schema,并满足 v1 的数据质量门槛。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Ajv from 'ajv'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'))
const schema = read('data/schema/recipe.schema.json')
const data = read('data/recipes/recipes.json')

const errors = []
const validate = new Ajv({ allErrors: true }).compile(schema)
if (!validate(data)) {
  for (const e of validate.errors.slice(0, 20)) errors.push(`schema ${e.instancePath} ${e.message}`)
}

const recipes = data.recipes ?? []
const ids = new Set()
for (const r of recipes) {
  if (ids.has(r.id)) errors.push(`重复 id:${r.id}`)
  ids.add(r.id)
}
const withMain = recipes.filter((r) => r.ingredients.some((i) => i.kind === 'main')).length
const ratio = recipes.length ? withMain / recipes.length : 0
if (recipes.length < 300) errors.push(`菜谱数量过少:${recipes.length}`)
if (ratio < 0.95) errors.push(`有主料的菜谱占比 ${(ratio * 100).toFixed(1)}%,低于 95%`)

if (errors.length) {
  console.error(`数据校验失败:\n  ${errors.join('\n  ')}`)
  process.exit(1)
}
console.log(`数据校验通过:${recipes.length} 道菜,${(ratio * 100).toFixed(1)}% 有主料,来源 ${data.source.repo}@${data.source.commit.slice(0, 7)}`)
