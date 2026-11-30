import type { Category } from './types'

export interface CategoryMeta {
  id: Category
  label: string
  emoji: string
  tone: 'pink' | 'sky' | 'lemon' | 'mint'
}

export const CATEGORIES: CategoryMeta[] = [
  { id: 'vegetable_dish', label: '素菜', emoji: '🥬', tone: 'mint' },
  { id: 'meat_dish', label: '荤菜', emoji: '🍖', tone: 'pink' },
  { id: 'aquatic', label: '水产', emoji: '🦐', tone: 'sky' },
  { id: 'breakfast', label: '早餐', emoji: '🍳', tone: 'lemon' },
  { id: 'staple', label: '主食', emoji: '🍚', tone: 'lemon' },
  { id: 'soup', label: '汤与粥', emoji: '🍲', tone: 'sky' },
  { id: 'dessert', label: '甜品', emoji: '🍰', tone: 'pink' },
  { id: 'drink', label: '饮品', emoji: '🧋', tone: 'mint' },
  { id: 'condiment', label: '酱料', emoji: '🫙', tone: 'lemon' },
  { id: 'semi-finished', label: '半成品', emoji: '🥟', tone: 'sky' },
]

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<
  Category,
  CategoryMeta
>
