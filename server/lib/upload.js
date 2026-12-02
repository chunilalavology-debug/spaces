import fs from 'fs/promises'
import path from 'path'
import crypto from 'crypto'
import prisma from './prisma.js'

const ALLOWED = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg'
}

export const SITE_MEDIA = [
  { id: 'site-logo', filename: 'logo.png', url: '/assets/logo.png', storage: 'site' },
  { id: 'site-favicon', filename: 'favicon.svg', url: '/favicon.svg', storage: 'site' },
  { id: 'site-project-1', filename: 'project-1.jpg', url: '/assets/project-1.jpg', storage: 'site' },
  { id: 'site-project-2', filename: 'project-2.jpg', url: '/assets/project-2.jpg', storage: 'site' },
  { id: 'site-project-3', filename: 'project-3.jpg', url: '/assets/project-3.jpg', storage: 'site' },
  { id: 'site-project-4', filename: 'project-4.jpg', url: '/assets/project-4.jpg', storage: 'site' },
  { id: 'site-about', filename: 'about.jpg', url: '/assets/about.jpg', storage: 'site' },
  {
    id: 'site-grounded-living',
    filename: 'grounded-living.png',
    url: '/assets/grounded-living.png',
    storage: 'site'
  }
]

export function parseImageDataUrl(data) {
  const match =
    /^data:(image\/(?:png|jpeg|jpg|webp|gif|svg\+xml));base64,([A-Za-z0-9+/=]+)$/.exec(
      String(data || '')
    )

  if (!match) return null

  const mimeType = match[1]
  const buffer = Buffer.from(match[2], 'base64')
  return { mimeType, buffer, ext: ALLOWED[mimeType] }
}

function publicMediaUrl(id) {
  return `/api/media/${id}`
}

export async function saveUpload({
  data,
  filename,
  uploadDir,
  maxBytes = 8 * 1024 * 1024
}) {
  const parsed = parseImageDataUrl(data)
  if (!parsed) {
    const error = new Error('Please upload a valid image (PNG, JPG, WEBP, GIF or SVG).')
    error.status = 400
    throw error
  }

  if (parsed.buffer.length > maxBytes) {
    const error = new Error('Image must be smaller than 8 MB.')
    error.status = 413
    throw error
  }

  const safeName = String(filename || 'image')
    .replace(/[^a-z0-9_-]/gi, '-')
    .slice(0, 40)
  const name = `${Date.now()}-${safeName || 'image'}.${parsed.ext}`
  const id = crypto.randomUUID()
  const dataBase64 = parsed.buffer.toString('base64')

  if (!process.env.VERCEL) {
    try {
      await fs.mkdir(uploadDir, { recursive: true })
      await fs.writeFile(path.join(uploadDir, name), parsed.buffer)
    } catch {
      // Database copy below is enough on hosts without a writable uploads folder.
    }
  }

  const asset = await prisma.mediaAsset.create({
    data: {
      id,
      filename: name,
      mimeType: parsed.mimeType,
      size: parsed.buffer.length,
      url: publicMediaUrl(id),
      storage: 'database',
      dataBase64
    }
  })

  return {
    id: asset.id,
    url: asset.url,
    filename: asset.filename,
    size: asset.size,
    storage: asset.storage
  }
}

function normalizeAsset(asset) {
  return {
    id: asset.id,
    filename: asset.filename,
    url:
      asset.storage === 'database' || asset.url?.startsWith('/api/media/')
        ? publicMediaUrl(asset.id)
        : asset.url,
    size: asset.size,
    mimeType: asset.mimeType,
    storage: asset.storage,
    createdAt: asset.createdAt
  }
}

export async function listMedia(uploadDir) {
  let uploaded = []

  try {
    const assets = await prisma.mediaAsset.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        filename: true,
        url: true,
        size: true,
        mimeType: true,
        storage: true,
        createdAt: true
      }
    })
    uploaded = assets.map(normalizeAsset)
  } catch (error) {
    console.warn('Media library query failed:', error.message)
  }

  if (!uploaded.length && uploadDir) {
    try {
      const files = await fs.readdir(uploadDir)
      uploaded = files
        .filter((file) => /\.(png|jpe?g|webp|gif|svg)$/i.test(file))
        .map((file) => ({
          id: file,
          filename: file,
          url: `/uploads/${file}`,
          storage: 'disk'
        }))
    } catch (error) {
      if (error.code !== 'ENOENT') {
        console.warn('Media folder read failed:', error.message)
      }
    }
  }

  const seen = new Set(uploaded.map((item) => item.url))
  const bundled = SITE_MEDIA.filter((item) => !seen.has(item.url))

  return [...uploaded, ...bundled]
}

export async function deleteMedia(id, uploadDir) {
  if (SITE_MEDIA.some((item) => item.id === id)) {
    const error = new Error('Website images in /assets cannot be deleted from here.')
    error.status = 400
    throw error
  }

  const asset = await prisma.mediaAsset.findUnique({ where: { id } })
  if (!asset) {
    const diskPath = path.join(uploadDir, id)
    try {
      await fs.unlink(diskPath)
      return { ok: true }
    } catch {
      const error = new Error('Media not found.')
      error.status = 404
      throw error
    }
  }

  if (asset.storage === 'disk') {
    try {
      await fs.unlink(path.join(uploadDir, asset.filename))
    } catch {
      // File may already be gone on ephemeral hosts.
    }
  }

  await prisma.mediaAsset.delete({ where: { id: asset.id } })
  return { ok: true }
}

export async function readMediaFile(id, uploadDir) {
  const asset = await prisma.mediaAsset.findUnique({ where: { id } })
  if (asset?.dataBase64) {
    return {
      buffer: Buffer.from(asset.dataBase64, 'base64'),
      mimeType: asset.mimeType || 'application/octet-stream'
    }
  }

  if (asset?.filename && uploadDir) {
    try {
      const buffer = await fs.readFile(path.join(uploadDir, asset.filename))
      return { buffer, mimeType: asset.mimeType || 'application/octet-stream' }
    } catch {
      // Fall through to 404.
    }
  }

  return null
}
