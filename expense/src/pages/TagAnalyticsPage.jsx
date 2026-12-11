import React, { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function TagAnalyticsPage({ expenses = [] }) {
  const navigate = useNavigate()
  const { tagParam = '' } = useParams()

  const decodedTag = decodeURIComponent(tagParam).trim()
  const isUntagged = decodedTag.toLowerCase() === 'untagged'

  const matchingExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      const cleanTag = String(exp.tag || '').trim()
      if (isUntagged) return !cleanTag
      return cleanTag.toLowerCase() === decodedTag.toLowerCase()
    })
  }, [expenses, decodedTag, isUntagged])

  const tagSummary = useMemo(() => {
    const tagTotal = matchingExpenses.reduce(
      (sum, exp) => sum + (Number(exp.amount) || 0),
      0
    )

    const catMap = new Map()
    matchingExpenses.forEach((exp) => {
      const catName = String(exp.category || 'Other').trim()
      const key = catName.toLowerCase()
      const amt = Number(exp.amount) || 0
      const prev = catMap.get(key) || { label: catName, total: 0, count: 0 }
      prev.total += amt
      prev.count += 1
      catMap.set(key, prev)
    })

    const byCategory = Array.from(catMap.values()).sort((a, b) => b.total - a.total)

    return {
      tagTotal,
      count: matchingExpenses.length,
      byCategory,
    }
  }, [matchingExpenses])

  const headingLabel = isUntagged ? 'Untagged' : `#${decodedTag}`

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => navigate('/analytics')}
            className="border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:text-white cursor-pointer"
          >
            ← Back
          </Button>
          <div>
            <h2 className="text-xl font-semibold text-emerald-300">{headingLabel}</h2>
            <p className="text-xs text-zinc-400">
              Category-wise breakdown for {headingLabel} ({tagSummary.count}{' '}
              {tagSummary.count === 1 ? 'expense' : 'expenses'})
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-[11px] text-zinc-400">Tag Total</p>
          <p className="text-lg font-bold text-white">
            ₹{tagSummary.tagTotal.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Category-Wise Breakdown for This Tag */}
      <Card className="border-zinc-800 bg-zinc-900/80 text-white">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base font-semibold text-white">
            Categories under {headingLabel}
          </CardTitle>
          <span className="text-xs text-zinc-400">
            {tagSummary.byCategory.length} categories
          </span>
        </CardHeader>

        <CardContent className="space-y-4">
          {tagSummary.byCategory.length === 0 ? (
            <p className="text-sm text-zinc-400 py-4 text-center">
              No expenses recorded under {headingLabel}.
            </p>
          ) : (
            tagSummary.byCategory.map((cat) => {
              const pct =
                tagSummary.tagTotal > 0
                  ? Math.round((cat.total / tagSummary.tagTotal) * 100)
                  : 0
              return (
                <div key={cat.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-medium text-zinc-100 truncate">
                        {cat.label}
                      </span>
                      <span className="text-xs text-zinc-500 shrink-0">
                        ({cat.count} {cat.count === 1 ? 'item' : 'items'})
                      </span>
                    </div>
                    <span className="font-semibold text-white shrink-0 ml-2">
                      ₹{cat.total.toFixed(2)}{' '}
                      <span className="text-xs text-zinc-400">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>

      {/* Expenses in This Tag */}
      {matchingExpenses.length > 0 && (
        <Card className="border-zinc-800 bg-zinc-900/80 text-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-zinc-200">
              Expenses in {headingLabel}
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-zinc-800">
            {matchingExpenses.map((exp) => (
              <div
                key={exp._id || exp.id}
                className="py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-white">{exp.category}</span>
                    {exp.note && (
                      <span className="text-zinc-400 truncate">• {exp.note}</span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500">
                    {exp.date
                      ? new Date(exp.date).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                      : ''}
                  </p>
                </div>
                <span className="font-semibold text-white shrink-0">
                  ₹{Number(exp.amount || 0).toFixed(2)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}