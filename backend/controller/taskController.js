import Task from '../model/Task.js'
import User from '../model/User.js'

// Create task
export const createTask = async (req, res, next) => {
  try {
    const owner = await User.findById(req.body.userId)
    if (!owner) {
      res.status(404)
      throw new Error('Referenced user does not exist')
    }

    const task = await Task.create(req.body)
    res.status(201).json({ success: true, data: task })
  } catch (error) {
    next(error)
  }
}

// Read all tasks (optional filter by ?userId=... or ?status=...)
export const getTasks = async (req, res, next) => {
  try {
    const filter = {}
    if (req.query.userId) filter.userId = req.query.userId
    if (req.query.status) filter.status = req.query.status

    const tasks = await Task.find(filter)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })

    res.status(200).json({ success: true, count: tasks.length, data: tasks })
  } catch (error) {
    next(error)
  }
}

// Read single task by ID
export const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id).populate('userId', 'name email')
    if (!task) {
      res.status(404)
      throw new Error('Task not found')
    }
    res.status(200).json({ success: true, data: task })
  } catch (error) {
    next(error)
  }
}

// Update task by ID
export const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
    if (!task) {
      res.status(404)
      throw new Error('Task not found')
    }
    res.status(200).json({ success: true, data: task })
  } catch (error) {
    next(error)
  }
}

// Delete task by ID
export const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id)
    if (!task) {
      res.status(404)
      throw new Error('Task not found')
    }
    res.status(200).json({ success: true, message: 'Task deleted' })
  } catch (error) {
    next(error)
  }
}