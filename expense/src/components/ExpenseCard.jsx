import React from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

const ExpenseCard = ({ expense, onDelete }) => {
  return (
    <Card className="bg-zinc-950 border-neutral-800 text-white">
      <CardContent className="p-4 flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-base">{expense.category}</span>
            {expense.tripTag && (
              <span className="text-xs bg-neutral-900 border border-neutral-800 text-amber-400 px-2 py-0.5 rounded-full">
                #{expense.tripTag}
              </span>
            )}
          </div>
          {expense.note && (
            <p className="text-sm text-neutral-400">{expense.note}</p>
          )}
          <span className="text-xs text-neutral-500">{expense.date}</span>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`font-bold text-lg ${
              expense.type === 'credit' ? 'text-emerald-400' : 'text-white'
            }`}
          >
            {expense.type === 'credit' ? '+' : ''}₹{expense.amount}
          </span>
          {onDelete && (
            <Button
              variant="ghost"
              size="sm"
              className="text-neutral-400 hover:text-red-400 px-2"
              onClick={() => onDelete(expense.id)}
            >
              ✕
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export default ExpenseCard