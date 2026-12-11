import jwt from 'jsonwebtoken'
import User from '../model/User.js'

const getJwtSecret = () => process.env.JWT_SECRET || 'dev_fallback_secret_change_in_env'

const sendTokenCookie = (res, user, statusCode = 200) => {
  const token = jwt.sign(
    { id: user._id, role: user.role },
    getJwtSecret(),
    { expiresIn: '7d' }
  )

  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  })

  res.status(statusCode).json({
    success: true,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  })
}

export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body

    if (!name || !email || !password) {
      res.status(400)
      throw new Error('Name, email, and password are required')
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() })
    if (existing) {
      res.status(400)
      throw new Error('User already exists with this email')
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: role === 'admin' ? 'admin' : 'user',
    })

    sendTokenCookie(res, user, 201)
  } catch (error) {
    next(error)
  }
}

export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      res.status(400)
      throw new Error('Email and password are required')
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password')
    if (!user || !(await user.matchPassword(password))) {
      res.status(401)
      throw new Error('Invalid email or password')
    }

    sendTokenCookie(res, user, 200)
  } catch (error) {
    next(error)
  }
}

export const getMe = async (req, res) => {
  res.status(200).json({ success: true, user: req.user })
}

export const logoutUser = (req, res) => {
  res.cookie('token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    expires: new Date(0),
  })
  res.status(200).json({ success: true, message: 'Logged out' })
}