import { GoogleGenAI } from '@google/genai'
import Expense from '../model/Expense.js'
import cloudinary from '../config/cloudinary.js'
import { auditLog } from '../config/logger.js'

const getAiClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is missing in backend/.env')
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
}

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
      return res.status(400).json({
        success: false,
        message: 'Valid amount greater than 0 is required',
      })
    }
    if (!category || !String(category).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Category is required',
      })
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

    auditLog('expense.created', {
      message: 'Expense created',
      userId: req.user._id.toString(),
      expenseId: expense._id.toString(),
      amount: expense.amount,
      category: expense.category,
      tag: expense.tag || '',
      hasPhoto: Boolean(photoUrl),
    })

    res.status(201).json({ success: true, data: expense })
  } catch (error) {
    next(error)
  }
}

export const scanAndSaveExpense = async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: 'Please choose an image first.',
      })
    }

    const userExpenses = await Expense.find({ createdBy: req.user._id })
      .select('category tag')
      .lean()

    const knownCategories = Array.from(
      new Set([
        ...(Array.isArray(req.body?.categories)
          ? req.body.categories
          : String(req.body?.categories || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)),
        ...userExpenses.map((e) => e.category).filter(Boolean),
      ])
    )

    const knownTags = Array.from(
      new Set(userExpenses.map((e) => e.tag).filter(Boolean))
    )

    const ai = getAiClient()
    const base64Image = req.file.buffer.toString('base64')
    const mimeType = req.file.mimetype || 'image/jpeg'

    const aiResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      config: {
        responseMimeType: 'application/json',
        systemInstruction: `You extract expense details from receipt/payment images.
Return ONLY valid JSON with keys:
- "amount": number (total paid, > 0)
- "category": string (pick the closest match from available categories if provided)
- "tag": string (short lowercase tag like "recharge", "food", "trip", or reuse from existing user tags if fitting, or "" if unclear)
- "note": string (concise merchant/item summary, max 80 chars)`,
      },
      contents: [
        {
          inlineData: {
            mimeType,
            data: base64Image,
          },
        },
        `Available categories: ${
          knownCategories.length
            ? knownCategories.join(', ')
            : 'Food, Transport, Shopping, Bills, Entertainment, Health, Personal, Snacks, Other'
        }
Existing user tags: ${knownTags.length ? knownTags.join(', ') : 'None yet'}
Extract amount, best category, optional tag, and short note from this receipt.`,
      ],
    })

    let parsed = {}
    try {
      parsed = JSON.parse(aiResponse.text || '{}')
    } catch {
      parsed = {}
    }

    const amount = Number(parsed.amount)
    if (Number.isNaN(amount) || amount <= 0) {
      return res.status(422).json({
        success: false,
        message: 'Could not read a valid total amount from the image.',
      })
    }

    const category =
      String(parsed.category || '').trim() || knownCategories[0] || 'Other'
    const tag = String(parsed.tag || '').trim()
    const note = String(parsed.note || '').trim()

    const uploaded = await uploadBufferToCloudinary(req.file.buffer)

    const expense = await Expense.create({
      amount,
      category,
      tag,
      note,
      date: req.body?.date ? new Date(req.body.date) : new Date(),
      photoUrl: uploaded.secure_url,
      photoPublicId: uploaded.public_id,
      createdBy: req.user._id,
    })

    auditLog('expense.scanned_and_saved', {
      message: 'Image analyzed via AI and expense saved',
      userId: req.user._id.toString(),
      expenseId: expense._id.toString(),
      amount: expense.amount,
      category: expense.category,
      tag: expense.tag || '',
    })

    res.status(201).json({
      success: true,
      data: expense,
    })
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
        return res.status(400).json({
          success: false,
          message: 'Amount must be greater than 0',
        })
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

    auditLog('expense.updated', {
      message: 'Expense updated',
      userId: req.user._id.toString(),
      expenseId: expense._id.toString(),
      amount: expense.amount,
      category: expense.category,
      tag: expense.tag || '',
    })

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

    auditLog('expense.deleted', {
      message: 'Expense deleted',
      userId: req.user._id.toString(),
      expenseId: expense._id.toString(),
      amount: expense.amount,
      category: expense.category,
    })

    res.status(200).json({ success: true, message: 'Expense deleted' })
  } catch (error) {
    next(error)
  }
}