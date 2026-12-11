import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

const SuccessPage = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const expense = location.state?.expense

  return (
    <div className="max-w-md mx-auto flex flex-col gap-4 py-8 pb-16 md:pb-8">
      <Card className="bg-zinc-950 border-emerald-800 text-white text-center">
        <CardHeader>
          <CardTitle className="text-emerald-400 text-2xl">
            Expense Saved!
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {expense ? (
            <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-4 flex flex-col gap-1">
              <p className="text-3xl font-bold">
                {expense.type === 'credit' ? '+' : ''}₹{expense.amount}
              </p>
              <p className="text-sm text-neutral-300">{expense.category}</p>
              {expense.tripTag && (
                <p className="text-xs text-amber-400">#{expense.tripTag}</p>
              )}
              {expense.note && (
                <p className="text-xs text-neutral-400">{expense.note}</p>
              )}
              <p className="text-xs text-neutral-500 mt-1">{expense.date}</p>
            </div>
          ) : (
            <p className="text-sm text-neutral-400">
              Your transaction has been recorded.
            </p>
          )}

          <div className="flex gap-2 justify-center">
            <Button
              type="button"
              onClick={() => navigate('/')}
              className="bg-white hover:bg-neutral-200 text-neutral-950 font-bold"
            >
              Add Another
            </Button>
            <Button
              type="button"
              onClick={() => navigate('/history')}
              className="bg-neutral-900 hover:bg-neutral-800 text-neutral-200 border border-neutral-700"
            >
              View History
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default SuccessPage