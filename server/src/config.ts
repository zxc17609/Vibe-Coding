import path from 'path'

export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '../uploads')
