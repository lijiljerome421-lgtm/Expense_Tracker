export { cn } from "cn"

// Add this to expense/src/lib/expenseHelpers.js (or append to expense/src/lib/utils.js)
const DEFAULT_CATEGORIES = ['Food🍔', 'Bills🧾', 'Transport🛺', 'Shopping🛒', 'Personal🥷'];
const CATEGORIES_STORAGE_KEY = 'expense_tracker_categories_v1';

export const normalizeLabel = (value = '') =>
  String(value)
    .replace(/^#/, '')
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

export const stripEmoji = (value = '') =>
  String(value)
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

export const toLocalDateString = (dateInput = new Date()) => {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const getRelativeDateString = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return toLocalDateString(d);
};

export const sanitizeAutoTags = (tags = [], category = '') => {
  const categoryKey = normalizeLabel(category);
  const seen = new Set();

  return (Array.isArray(tags) ? tags : [])
    .map((tag) => String(tag).trim().replace(/^#+/, '').trim())
    .filter(Boolean)
    .filter((tag) => {
      const key = normalizeLabel(tag);
      if (!key || key === categoryKey || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((tag) => `#${tag.toLowerCase()}`);
};

export const getSavedCategories = () => {
  try {
    const raw = localStorage.getItem(CATEGORIES_STORAGE_KEY);
    if (!raw) return [...DEFAULT_CATEGORIES];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEFAULT_CATEGORIES];
  } catch {
    return [...DEFAULT_CATEGORIES];
  }
};

export const saveCategories = (categories) => {
  localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
};

export const computeMonthlyAverage = (expenses = []) => {
  const valid = expenses.filter((item) => item?.date);
  const total = valid.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const activeMonths = new Set(
    valid.map((item) => toLocalDateString(item.date).slice(0, 7))
  );
  const monthCount = activeMonths.size;
  return {
    total,
    monthCount,
    average: monthCount > 0 ? total / monthCount : 0,
  };
};

const CATEGORY_EMOJI_MAP = {
  food: '🍔',
  transport: '🚕',
  shopping: '🛍️',
  bills: '🧾',
  entertainment: '🎬',
  health: '🩺',
  personal: '🙋',
  snacks: '🍿',
  other: '📦',
  credit: '💰',
}

export const formatCategoryWithEmoji = (category = '') => {
  const raw = String(category || '').trim()
  if (!raw) return ''
  // Already contains an emoji
  if (/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/u.test(raw)) {
    return raw
  }
  const emoji = CATEGORY_EMOJI_MAP[normalizeLabel(raw)]
  return emoji ? `${raw} ${emoji}` : raw
}