import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  computeMonthlyAverage,
  normalizeLabel,
  sanitizeAutoTags,
} from '../lib/utils.js'

export function buildTagRouteSlug(rawTag) {
  const clean = String(rawTag || '').trim()
  if (!clean || clean.toLowerCase() === 'untagged') return 'untagged'
  return encodeURIComponent(clean.replace(/^#/, ''))
}

function isCreditEntry(exp) {
  return (
    exp?.entryType === 'credit' ||
    exp?.type === 'credit' ||
    String(exp?.category || '').trim().toLowerCase() === 'credit'
  )
}

export default function AnalyticsPage({ expenses = [] }) {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('categories') // 'categories' | 'tags'

  const stats = useMemo(() => {
    const expenseOnly = (Array.isArray(expenses) ? expenses : []).filter(
      (exp) => !isCreditEntry(exp)
    )

    const { total, monthCount, average: monthlyAvg } =
      computeMonthlyAverage(expenseOnly)

    const catMap = new Map()
    const tagMap = new Map()

    expenseOnly.forEach((exp) => {
      const amt = Number(exp.amount) || 0

      // Keep display emojis intact while merging matching normalized category names
      const rawCat = String(exp.category || 'Other').trim() || 'Other'
      const catKey = normalizeLabel(rawCat) || 'other'
      const prevCat = catMap.get(catKey) || {
        key: catKey,
        label: rawCat,
        total: 0,
        count: 0,
      }
      prevCat.total += amt
      prevCat.count += 1
      catMap.set(catKey, prevCat)

      const validTags = sanitizeAutoTags(
        Array.isArray(exp.tags) ? exp.tags : exp.tag ? [exp.tag] : [],
        rawCat
      )

      if (validTags.length === 0) {
        const prevTag = tagMap.get('untagged') || {
          key: 'untagged',
          rawValue: 'untagged',
          label: 'Untagged',
          total: 0,
          count: 0,
        }
        prevTag.total += amt
        prevTag.count += 1
        tagMap.set('untagged', prevTag)
      } else {
        validTags.forEach((tagWithHash) => {
          const bareTag = tagWithHash.replace(/^#/, '')
          const tagKey = normalizeLabel(bareTag)
          const prevTag = tagMap.get(tagKey) || {
            key: tagKey,
            rawValue: bareTag,
            label: `#${bareTag}`,
            total: 0,
            count: 0,
          }
          prevTag.total += amt
          prevTag.count += 1
          tagMap.set(tagKey, prevTag)
        })
      }
    })

    const byCategory = Array.from(catMap.values()).sort(
      (a, b) => b.total - a.total
    )
    const byTag = Array.from(tagMap.values()).sort((a, b) => b.total - a.total)

    return {
      total,
      count: expenseOnly.length,
      monthCount,
      monthlyAvg,
      topCategory: byCategory[0] || null,
      byCategory,
      byTag,
    }
  }, [expenses])

  const handleTagClick = (tagItem) => {
    navigate(`/analytics/tag/${buildTagRouteSlug(tagItem.rawValue)}`)
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-16 md:pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">📊 Analytics</h2>
          <p className="text-xs text-zinc-400">
            Category breakdown first — switch to Tags to view tag-wise spending.
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics breakdown selector"
          className="flex items-center gap-2"
        >
          <Button
            type="button"
            size="sm"
            variant={activeTab === 'categories' ? 'default' : 'outline'}
            onClick={() => setActiveTab('categories')}
            className={
              activeTab === 'categories'
                ? 'bg-white text-black hover:bg-zinc-200 cursor-pointer'
                : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer'
            }
          >
            Categories
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activeTab === 'tags' ? 'default' : 'outline'}
            onClick={() => setActiveTab('tags')}
            className={
              activeTab === 'tags'
                ? 'bg-emerald-400 text-black hover:bg-emerald-300 cursor-pointer'
                : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer'
            }
          >
            Tags
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="border-zinc-800 bg-zinc-900/80 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-zinc-400">
              Total Spent
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-white">
              ₹{stats.total.toFixed(2)}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              {stats.count} entries
            </p>
          </CardContent>
        </Card>

        <Card className="border-zinc-800 bg-zinc-900/80 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-zinc-400">
              Monthly Average
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-white">
              ₹{stats.monthlyAvg.toFixed(2)}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              {stats.monthCount > 0
                ? `Across ${stats.monthCount} active ${
                    stats.monthCount === 1 ? 'month' : 'months'
                  }`
                : 'No active months yet'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-zinc-800 bg-zinc-900/80 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-zinc-400">
              Top Category
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-white truncate">
              {stats.topCategory ? stats.topCategory.label : '—'}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              {stats.topCategory
                ? `₹${stats.topCategory.total.toFixed(2)}`
                : 'No category data yet'}
            </p>
          </CardContent>
        </Card>
      </div>

      {activeTab === 'categories' ? (
        <Card className="border-zinc-800 bg-zinc-900/80 text-white">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold text-white">
              Spending by Category
            </CardTitle>
            <span className="text-xs text-zinc-400">
              {stats.byCategory.length} categories
            </span>
          </CardHeader>

          <CardContent className="space-y-4">
            {stats.byCategory.length === 0 ? (
              <p className="text-sm text-zinc-400 py-4 text-center">
                No expenses recorded yet.
              </p>
            ) : (
              stats.byCategory.map((item) => {
                const pct =
                  stats.total > 0
                    ? Math.round((item.total / stats.total) * 100)
                    : 0
                return (
                  <div key={item.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-zinc-100 truncate">
                          {item.label}
                        </span>
                        <span className="text-xs text-zinc-500 shrink-0">
                          ({item.count} {item.count === 1 ? 'item' : 'items'})
                        </span>
                      </div>
                      <span className="font-semibold text-white shrink-0 ml-2">
                        ₹{item.total.toFixed(2)}{' '}
                        <span className="text-xs text-zinc-400">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-white transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="border-zinc-800 bg-zinc-900/80 text-white">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-semibold text-white">
                Tags
              </CardTitle>
              <p className="text-xs text-zinc-400 mt-0.5">
                Click any tag to inspect its category-wise spending page.
              </p>
            </div>
            <span className="text-xs text-zinc-400">
              {stats.byTag.length} tags
            </span>
          </CardHeader>

          <CardContent className="space-y-3">
            {stats.byTag.length === 0 ? (
              <p className="text-sm text-zinc-400 py-4 text-center">
                No tags recorded yet.
              </p>
            ) : (
              stats.byTag.map((item) => {
                const pct =
                  stats.total > 0
                    ? Math.round((item.total / stats.total) * 100)
                    : 0
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleTagClick(item)}
                    className="w-full text-left rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 hover:border-emerald-500/50 hover:bg-zinc-900 transition space-y-2 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-emerald-300 truncate">
                          {item.label}
                        </span>
                        <span className="text-xs text-zinc-500 shrink-0">
                          ({item.count} {item.count === 1 ? 'item' : 'items'})
                        </span>
                      </div>
                      <span className="font-semibold text-white shrink-0">
                        ₹{item.total.toFixed(2)}{' '}
                        <span className="text-xs text-zinc-400">({pct}%) →</span>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                )
              })
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}