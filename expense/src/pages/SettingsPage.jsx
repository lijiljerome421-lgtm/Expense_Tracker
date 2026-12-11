import React, { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  getSavedCategories,
  formatCategoryWithEmoji,
  normalizeLabel,
  saveCategories,
} from '../lib/utils.js'

const SettingsPage = ({
  categories: propCategories,
  onAddCategory,
  onDeleteCategory,
}) => {
  const [categories, setCategories] = useState(() =>
    Array.isArray(propCategories) && propCategories.length > 0
      ? propCategories
      : getSavedCategories()
  )
  const [newCategory, setNewCategory] = useState('')

  useEffect(() => {
    if (Array.isArray(propCategories) && propCategories.length > 0) {
      setCategories(propCategories)
      saveCategories(propCategories)
    }
  }, [propCategories])

  const handleAdd = (e) => {
    e.preventDefault()
    const trimmed = newCategory.trim()
    if (!trimmed) return

    const exists = categories.some(
      (cat) => normalizeLabel(cat) === normalizeLabel(trimmed)
    )
    if (!exists) {
      const updated = [...categories, trimmed]
      setCategories(updated)
      saveCategories(updated)
    }

    if (typeof onAddCategory === 'function') {
      onAddCategory(trimmed)
    }
    setNewCategory('')
  }

  const handleDelete = (catToDelete) => {
    const updated = categories.filter((cat) => cat !== catToDelete)
    setCategories(updated)
    saveCategories(updated)

    if (typeof onDeleteCategory === 'function') {
      onDeleteCategory(catToDelete)
    }
  }

  return (
    <div className="max-w-md mx-auto flex flex-col gap-4 pb-16 md:pb-4">
      <h2 className="text-2xl font-bold">⚙️ Settings</h2>

      <Card className="bg-zinc-950 border-neutral-800 text-white">
        <CardHeader>
          <CardTitle>Categories</CardTitle>
          <p className="text-xs text-neutral-400">
            Removing a category hides it from new expenses while keeping past History &amp; Analytics intact.
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form onSubmit={handleAdd} className="flex gap-2">
            <Input
              placeholder="New category (e.g. Scooty🛵)"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="bg-neutral-900 border-neutral-800 text-white"
            />
            <Button
              type="submit"
              className="bg-white hover:bg-neutral-200 text-neutral-950 font-bold"
            >
              Add
            </Button>
          </form>

          <div className="flex flex-col gap-2">
            {categories.map((cat) => (
              <div
                key={cat}
                className="flex items-center justify-between bg-neutral-900 px-3 py-2 rounded border border-neutral-800"
              >
                <span>{formatCategoryWithEmoji(cat)}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-neutral-400 hover:text-red-400"
                  onClick={() => handleDelete(cat)}
                >
                  ✕
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default SettingsPage