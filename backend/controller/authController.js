import jwt from 'jsonwebtoken'
import User from '../model/User.js'
import { auditLog } from '../config/logger.js'

const getJwtSecret = () =>
  process.env.JWT_SECRET || 'dev_fallback_secret_change_in_env'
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
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required',
      })
    }

    const normalizedEmail = email.toLowerCase().trim()
    const existing = await User.findOne({ email: normalizedEmail })
    if (existing) {
      return res
        .status(400)
        .json({ success: false, message: 'Email is already registered' })
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
    })
    sendTokenCookie(res, user._id)

    auditLog('auth.registered', {
      message: 'New user account created',
      userId: user._id.toString(),
      email: user.email,
    })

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
      return res
        .status(400)
        .json({ success: false, message: 'Email and password are required' })
    }

    const normalizedEmail = email.toLowerCase().trim()
    const user = await User.findOne({ email: normalizedEmail }).select('+password')
    if (!user || !(await user.matchPassword(password))) {
      auditLog('auth.login_failed', {
        message: 'Failed login attempt',
        email: normalizedEmail,
        ip: req.ip,
      })
      return res
        .status(401)
        .json({ success: false, message: 'Invalid email or password' })
    }

    sendTokenCookie(res, user._id)

    auditLog('auth.login', {
      message: 'User logged in',
      userId: user._id.toString(),
      email: user.email,
    })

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
  const userId = req.user?._id?.toString() || null
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  })

  if (userId) {
    auditLog('auth.logout', {
      message: 'User logged out',
      userId,
    })
  }

  res.status(200).json({ success: true, message: 'Logged out' })
}