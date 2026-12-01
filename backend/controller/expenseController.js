import Expense from '../model/Expense.js'

const sanitizeExpensePayload = (body = {}) => {
  const payload = {}

  if (body.amount !== undefined) payload.amount = Number(body.amount)
  if (body.category !== undefined) payload.category = String(body.category).trim()
  if (body.note !== undefined) payload.note = String(body.note).trim()
  if (body.tripTag !== undefined) {
    payload.tripTag = String(body.tripTag).trim().replace(/^#/, '')
  }
  if (body.date !== undefined) payload.date = String(body.date).trim()
  if (body.type !== undefined) payload.type = body.type === 'credit' ? 'credit' : 'expense'

  return payload
}

// Create expense
export const createExpense = async (req, res, next) => {
  try {
    const cleanData = sanitizeExpensePayload(req.body)
    const created = await Expense.create(cleanData)
    res.status(201).json({ success: true, data: created })
  } catch (error) {
    next(error)
  }
}

// Read all expenses
export const getExpenses = async (req, res, next) => {
  try {
    const expenses = await Expense.find().sort({ createdAt: -1 })
    res.status(200).json({ success: true, count: expenses.length, data: expenses })
  } catch (error) {
    next(error)
  }
}

// Update expense by ID
export const updateExpense = async (req, res, next) => {
  try {
    const cleanData = sanitizeExpensePayload(req.body)
    const updated = await Expense.findByIdAndUpdate(req.params.id, cleanData, {
      new: true,
      runValidators: true,
    })

    if (!updated) {
      res.status(404)
      throw new Error('Expense not found')
    }

    res.status(200).json({ success: true, data: updated })
  } catch (error) {
    next(error)
  }
}

// Delete expense by ID
export const deleteExpense = async (req, res, next) => {
  try {
    const deleted = await Expense.findByIdAndDelete(req.params.id)
    if (!deleted) {
      res.status(404)
      throw new Error('Expense not found')
    }

    res.status(200).json({ success: true, message: 'Expense deleted' })
  } catch (error) {
    next(error)
  }
}