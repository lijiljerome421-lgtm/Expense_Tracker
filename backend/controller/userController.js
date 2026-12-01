import User from '../model/User.js'

// Create user
export const createUser = async (req, res, next) => {
  try {
    const user = await User.create(req.body)
    res.status(201).json({ success: true, data: user })
  } catch (error) {
    next(error)
  }
}

// Read all users
export const getUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 })
    res.status(200).json({ success: true, count: users.length, data: users })
  } catch (error) {
    next(error)
  }
}

// Read single user by ID
export const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
    if (!user) {
      res.status(404)
      throw new Error('User not found')
    }
    res.status(200).json({ success: true, data: user })
  } catch (error) {
    next(error)
  }
}

// Update user by ID
export const updateUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
    if (!user) {
      res.status(404)
      throw new Error('User not found')
    }
    res.status(200).json({ success: true, data: user })
  } catch (error) {
    next(error)
  }
}

// Delete user by ID
export const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id)
    if (!user) {
      res.status(404)
      throw new Error('User not found')
    }
    res.status(200).json({ success: true, message: 'User deleted' })
  } catch (error) {
    next(error)
  }
}