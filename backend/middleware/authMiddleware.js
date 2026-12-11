import jwt from 'jsonwebtoken'
import User from '../model/User.js'

const getJwtSecret = () => process.env.JWT_SECRET || 'dev_fallback_secret_change_in_env'

export const protect = async (req, res, next) => {
  try {
    const token =
      req.cookies?.token ||
      (req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.split(' ')[1]
        : null)

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, please log in',
      })
    }

    const decoded = jwt.verify(token, getJwtSecret())
    const user = await User.findById(decoded.id).select('-password')

    if (!user) {
      res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      })
      return res.status(401).json({
        success: false,
        message: 'User no longer exists',
      })
    }

    req.user = user
    next()
  } catch (error) {
    res.clearCookie('token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    })
    return res.status(401).json({
      success: false,
      message:
        error.name === 'TokenExpiredError'
          ? 'Session expired after 1 day, please log in again'
          : 'Not authorized, invalid session',
    })
  }
}