import mongoose from 'mongoose'

const taskSchema = new mongoose.Schema(
  {
    attachmentUrl: {
      type: String,
      trim: true,
      default: '',
    },

    attachmentPublicId: {
      type: String,
      trim: true,
      default: '',
    },

    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },

    status: {
      type: String,
      enum: ['pending', 'in-progress', 'completed'],
      default: 'pending',
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },

  },
  { timestamps: true }
)

export default mongoose.model('Task', taskSchema)