import mongoose from 'mongoose'

const expenseSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: [50, 'Category max 50 characters'],
    },
    note: {
      type: String,
      trim: true,
      maxlength: [100, 'Note max 100 characters'],
      default: '',
    },
    tripTag: {
      type: String,
      trim: true,
      maxlength: [30, 'Trip tag max 30 characters'],
      default: '',
    },
    date: {
      type: String,
      required: [true, 'Date is required'],
      trim: true,
    },
    type: {
      type: String,
      enum: ['expense', 'credit'],
      default: 'expense',
    },
  },
  { timestamps: true }
)

export default mongoose.model('Expense', expenseSchema)