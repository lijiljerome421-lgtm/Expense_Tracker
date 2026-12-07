import jwt from 'jsonwebtoken'
import User from '../model/User.js'

const getJwtSecret = () => process.env.JWT_SECRET || 'dev_fallback_secret_change_in_env'
const ONE_DAY_MS = 24 * 60 * 60 * 1000

const sendTokenCookie = (res, userId) => {
  const token = jwt.sign({ id: userId }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  })

  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: ONE_DAY_MS,
  })
}

export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' })
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() })
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email is already registered' })
    }

    const user = await User.create({ name, email, password })
    sendTokenCookie(res, user._id)

    res.status(201).json({
      success: true,
      user: { id: user._id, name: user.name, email: user.email },
    })
  } catch (error) {
    next(error)
  }
}

export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' })
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password')
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' })
    }

    sendTokenCookie(res, user._id)

    res.status(200).json({
      success: true,
      user: { id: user._id, name: user.name, email: user.email },
    })
  } catch (error) {
    next(error)
  }
}

export const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: { id: req.user._id, name: req.user.name, email: req.user.email },
  })
}

export const logoutUser = async (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  })
  res.status(200).json({ success: true, message: 'Logged out' })
}