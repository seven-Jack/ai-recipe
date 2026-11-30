#!/usr/bin/env node
// 从 HowToCook 生成 data/recipes/recipes.json。
// 用法:
//   node scripts/build-data.mjs              使用 .cache/HowToCook(不存在则克隆最新版)
//   node scripts/build-data.mjs --ref <sha>  切到指定提交,便于复现
//   node scripts/build-data.mjs --update     拉取 HowToCook 最新提交
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { CATEGORIES, parseRecipe } from './lib/howtocook.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const REPO = 'Anduin2017/HowToCook'
const CACHE = path.join(ROOT, '.cache', 'HowToCook')
const OUT = path.join(ROOT, 'data', 'recipes', 'recipes.json')

const args = process.argv.slice(2)
const refIndex = args.indexOf('--ref')
const ref = refIndex >= 0 ? args[refIndex + 1] : null
const git = (...a) => execFileSync('git', ['-C', CACHE, ...a], { encoding: 'utf8' }).trim()

if (!fs.existsSync(CACHE)) {
  execFileSync('git', ['clone', '--depth', '1', `https://github.com/${REPO}.git`, CACHE], { stdio: 'inherit' })
}
if (ref || args.includes('--update')) {
  git('fetch', '--depth', '1', 'origin', ref ?? 'HEAD')
  git('checkout', '--detach', 'FETCH_HEAD')
}
const commit = git('rev-parse', 'HEAD')
const date = git('log', '-1', '--format=%cs')

const recipes = []
for (const category of CATEGORIES) {
  const dir = path.join(CACHE, 'dishes', category)
  for (const file of walk(dir)) {
    const relPath = path.relative(CACHE, file).split(path.sep).join('/')
    const markdown = fs.readFileSync(file, 'utf8')
    recipes.push(
      parseRecipe(markdown, {
        relPath,
        category,
        exists: (repoPath) => fs.existsSync(path.join(CACHE, repoPath)),
      }),
    )
  }
}

const collator = new Intl.Collator('zh-Hans-CN')
recipes.sort(
  (a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || collator.compare(a.id, b.id),
)

const ids = new Set()
for (const r of recipes) {
  if (ids.has(r.id)) throw new Error(`重复的菜谱 id:${r.id}`)
  ids.add(r.id)
}

const header = { version: 1, source: { repo: REPO, commit, date, license: 'Unlicense' } }
// 每行一道菜,diff 好读
const body = recipes.map((r) => JSON.stringify(r)).join(',\n')
const json = `${JSON.stringify(header).slice(0, -1)},"recipes":[\n${body}\n]}\n`
JSON.parse(json) // 自检
fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, json)

const count = (pred) => recipes.filter(pred).length
console.log(`HowToCook ${commit.slice(0, 7)} (${date}) → ${path.relative(ROOT, OUT)}`)
console.log(`  菜谱 ${recipes.length} 道,${(Buffer.byteLength(json) / 1024).toFixed(0)} KB`)
console.log(`  无主料 ${count((r) => !r.ingredients.some((i) => i.kind === 'main'))}`)
console.log(`  无步骤 ${count((r) => r.steps.length === 0)}`)
console.log(`  有图片 ${count((r) => r.image)}`)
console.log(`  缺难度 ${count((r) => r.difficulty == null)},缺卡路里 ${count((r) => r.calories == null)}`)

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(full)
    else if (entry.name.endsWith('.md')) yield full
  }
}
