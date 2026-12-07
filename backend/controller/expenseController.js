import Expense from '../model/Expense.js'
import cloudinary from '../config/cloudinary.js'

const uploadBufferToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'expense_tracker_receipts' },
      (error, result) => {
        if (error) return reject(error)
        resolve(result)
      }
    )
    stream.end(buffer)
  })

export const getExpenses = async (req, res, next) => {
  try {
    const expenses = await Expense.find({ createdBy: req.user._id }).sort({
      date: -1,
      createdAt: -1,
    })
    res.status(200).json({ success: true, data: expenses })
  } catch (error) {
    next(error)
  }
}

export const createExpense = async (req, res, next) => {
  try {
    const { amount, category, tag, note, date } = req.body
    const numericAmount = Number(amount)

    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Valid amount greater than 0 is required' })
    }
    if (!category || !String(category).trim()) {
      return res.status(400).json({ success: false, message: 'Category is required' })
    }

    let photoUrl = ''
    let photoPublicId = ''

    if (req.file && req.file.buffer) {
      const uploaded = await uploadBufferToCloudinary(req.file.buffer)
      photoUrl = uploaded.secure_url
      photoPublicId = uploaded.public_id
    }

    const expense = await Expense.create({
      amount: numericAmount,
      category: String(category).trim(),
      tag: String(tag || '').trim(),
      note: String(note || '').trim(),
      date: date ? new Date(date) : new Date(),
      photoUrl,
      photoPublicId,
      createdBy: req.user._id,
    })

    res.status(201).json({ success: true, data: expense })
  } catch (error) {
    next(error)
  }
}

export const updateExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
    })

    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found' })
    }

    if (req.body.amount !== undefined) {
      const numericAmount = Number(req.body.amount)
      if (Number.isNaN(numericAmount) || numericAmount <= 0) {
        return res.status(400).json({ success: false, message: 'Amount must be greater than 0' })
      }
      expense.amount = numericAmount
    }
    if (req.body.category !== undefined && String(req.body.category).trim()) {
      expense.category = String(req.body.category).trim()
    }
    if (req.body.tag !== undefined) {
      expense.tag = String(req.body.tag).trim()
    }
    if (req.body.note !== undefined) {
      expense.note = String(req.body.note).trim()
    }
    if (req.body.date !== undefined && req.body.date) {
      expense.date = new Date(req.body.date)
    }

    await expense.save()
    res.status(200).json({ success: true, data: expense })
  } catch (error) {
    next(error)
  }
}

export const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findOneAndDelete({
      _id: req.params.id,
      createdBy: req.user._id,
    })

    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found' })
    }

    if (expense.photoPublicId) {
      await cloudinary.uploader.destroy(expense.photoPublicId).catch(() => {})
    }

    res.status(200).json({ success: true, message: 'Expense deleted' })
  } catch (error) {
    next(error)
  }
}