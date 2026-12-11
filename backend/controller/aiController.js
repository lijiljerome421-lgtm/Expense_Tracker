import { GoogleGenAI } from '@google/genai'
import Expense from '../model/Expense.js'
import { auditLog } from '../config/logger.js'

const getAiClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is missing in backend/.env')
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
}

const formatExpenseLine = (exp) => {
  const rawDate = exp.date || exp.createdAt
  const parsed = rawDate ? new Date(rawDate) : null
  const dayAndDate =
    parsed && !Number.isNaN(parsed.getTime())
      ? parsed.toLocaleDateString('en-IN', {
          weekday: 'long',
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      : 'Unknown date'

  return `- Day/Date: ${dayAndDate} | Amount: ₹${exp.amount} | Category: ${exp.category} | Tag: ${exp.tag || 'None'} | Note: ${exp.note || 'None'} | Receipt Photo: ${exp.photoUrl ? 'Yes' : 'No'}`
}

export const askExpenseAssistant = async (req, res, next) => {
  try {
    const question = String(req.body?.question || '').trim()
    if (!question) {
      return res
        .status(400)
        .json({ success: false, message: 'Please enter a question.' })
    }

    const expenses = await Expense.find({ createdBy: req.user._id })
      .sort({ date: -1, createdAt: -1 })
      .limit(250)

    const expenseRecords = expenses.length
      ? expenses.map(formatExpenseLine).join('\n')
      : 'No expenses recorded yet.'

    const ai = getAiClient()
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      config: {
        systemInstruction: `You are the built-in AI Analysis assistant for this Expense Tracker app.

STRICT SCOPE RULE:
- Answer ONLY questions about the user's recorded expenses or how to use this Expense Tracker app (Tap page to add expenses with cursor-editable amount, category, tag, note, date, and optional photo or "Analyze & Add"; History page to filter by tag, swipe left/right on an item to edit it, or tap a receipt thumbnail to view the photo; Analytics page to inspect spending by category first, switch to Tags, and click any tag to open its category-wise analytics page; Settings page to manage categories).
- If the user asks about anything outside their expenses or this app, politely refuse in one short sentence and remind them you only help with their Expense Tracker data and app features.

ANSWERING RULES:
1. Specific item/history lookups (e.g., "when is the last time I recharged?"): Search the user's expenses by note, tag, and category (newest first), pick the most recent matching entry, and clearly give the Day of the week, Date, Amount, Category, Tag (if any), and Note. If none matches, say no matching expense was found.
2. Spending analysis & "how to see the difference": Compute exact totals from the provided expenses, state what they spend the most on (by category or tag), and explain where in the app (Analytics page for category/chart comparisons and tag drill-downs, History page for individual records) they can inspect the difference.
3. Keep answers concise and readable in a compact sidebar panel. Never invent expenses not in the list.`,
      },
      contents: `USER EXPENSES (sorted newest first):\n${expenseRecords}\n\nUSER QUESTION:\n${question}`,
    })

    auditLog('ai.asked', {
      message: 'AI expense analysis completed',
      userId: req.user._id.toString(),
      recordsAnalyzed: expenses.length,
      questionLength: question.length,
    })

    res.status(200).json({
      success: true,
      answer: response.text?.trim() || 'No response generated.',
    })
  } catch (error) {
    next(error)
  }
}