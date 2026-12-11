import { GoogleGenAI } from '@google/genai'
import Expense from '../model/Expense.js'
import cloudinary from '../config/cloudinary.js'
import { auditLog } from '../config/logger.js'

const normalizeLabel = (value = '') =>
  String(value)
    .replace(/^#/, '')
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

const sanitizeTagAgainstCategory = (rawTag = '', category = '') => {
  const cleaned = String(rawTag || '').trim().replace(/^#+/, '').trim()
  if (!cleaned) return ''
  const tagKey = normalizeLabel(cleaned)
  const catKey = normalizeLabel(category)
  if (!tagKey || (catKey && tagKey === catKey)) return ''
  return cleaned
}

const normalizeEntryType = (val) => (val === 'credit' ? 'credit' : 'expense')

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

const withTimeout = (promise, ms = 45000, label = 'Request') =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms / 1000}s`)), ms)
    ),
  ])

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
    const { amount, category, tag, note, date, entryType } = req.body
    const numericAmount = Number(amount)
    const resolvedEntryType = normalizeEntryType(entryType)
    const isCredit = resolvedEntryType === 'credit'

    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid amount greater than 0 is required',
      })
    }

    const resolvedCategory = isCredit
      ? 'Credit'
      : String(category || '').trim()

    if (!resolvedCategory) {
      return res.status(400).json({
        success: false,
        message: 'Category is required',
      })
    }

    let photoUrl = ''
    let photoPublicId = ''

    if (!isCredit && req.file && req.file.buffer) {
      const uploaded = await uploadBufferToCloudinary(req.file.buffer)
      photoUrl = uploaded.secure_url
      photoPublicId = uploaded.public_id
    }

    const cleanTag = isCredit
      ? ''
      : sanitizeTagAgainstCategory(tag, resolvedCategory)

    const expense = await Expense.create({
      amount: numericAmount,
      category: resolvedCategory,
      tag: cleanTag,
      note: String(note || '').trim(),
      date: date ? new Date(date) : new Date(),
      entryType: resolvedEntryType,
      photoUrl,
      photoPublicId,
      createdBy: req.user._id,
    })

    auditLog('expense.created', {
      message: isCredit ? 'Credit created' : 'Expense created',
      userId: req.user._id.toString(),
      expenseId: expense._id.toString(),
      amount: expense.amount,
      category: expense.category,
      tag: expense.tag || '',
      entryType: resolvedEntryType,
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
      new Set(
        userExpenses
          .map((e) => sanitizeTagAgainstCategory(e.tag, e.category))
          .filter(Boolean)
      )
    )

    const ai = getAiClient()
    const base64Image = req.file.buffer.toString('base64')
    const mimeType = req.file.mimetype || 'image/jpeg'

    // Run Gemini extraction and Cloudinary upload concurrently to cut wait time
    const [aiResponse, uploaded] = await Promise.all([
      withTimeout(
        ai.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          config: {
            responseMimeType: 'application/json',
            systemInstruction: `You extract expense details from receipt/payment images.
Return ONLY valid JSON with keys:
- "amount": number (total paid, > 0)
- "category": string (pick the closest match from available categories if provided)
- "tag": string (short lowercase tag like "recharge", "trip", or reuse from existing user tags if fitting; NEVER repeat the category name as the tag; "" if unclear)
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
Extract amount, best category, optional non-duplicate tag, and short note from this receipt.`,
          ],
        }),
        45000,
        'Gemini receipt analysis'
      ),
      withTimeout(
        uploadBufferToCloudinary(req.file.buffer),
        35000,
        'Cloudinary upload'
      ),
    ])

    let parsed = {}
    try {
      parsed = JSON.parse(aiResponse.text || '{}')
    } catch {
      parsed = {}
    }

    const amount = Number(parsed.amount)
    if (Number.isNaN(amount) || amount <= 0) {
      if (uploaded?.public_id) {
        await cloudinary.uploader.destroy(uploaded.public_id).catch(() => {})
      }
      return res.status(422).json({
        success: false,
        message: 'Could not read a valid total amount from the image.',
      })
    }

    const category =
      String(parsed.category || '').trim() || knownCategories[0] || 'Other'
    const tag = sanitizeTagAgainstCategory(parsed.tag, category)
    const note = String(parsed.note || '').trim()

    const expense = await Expense.create({
      amount,
      category,
      tag,
      note,
      date: req.body?.date ? new Date(req.body.date) : new Date(),
      entryType: 'expense',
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

    if (req.body.entryType !== undefined) {
      expense.entryType = normalizeEntryType(req.body.entryType)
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
      expense.tag =
        expense.entryType === 'credit'
          ? ''
          : sanitizeTagAgainstCategory(req.body.tag, expense.category)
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