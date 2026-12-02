import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "Admin" (
    "id" TEXT NOT NULL DEFAULT 'admin',
    "username" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "additionalContact" TEXT,
    "avatar" TEXT,
    "salt" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "sessionVersion" INTEGER NOT NULL DEFAULT 1,
    "resetTokenHash" TEXT,
    "resetTokenExpiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Admin_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Admin_username_key" ON "Admin"("username")`,
  `ALTER TABLE "Admin" ADD COLUMN IF NOT EXISTS "phone" TEXT`,
  `ALTER TABLE "Admin" ADD COLUMN IF NOT EXISTS "additionalContact" TEXT`,
  `ALTER TABLE "Admin" ADD COLUMN IF NOT EXISTS "sessionVersion" INTEGER NOT NULL DEFAULT 1`,
  `ALTER TABLE "Admin" ADD COLUMN IF NOT EXISTS "resetTokenHash" TEXT`,
  `ALTER TABLE "Admin" ADD COLUMN IF NOT EXISTS "resetTokenExpiresAt" TIMESTAMP(3)`,
  `CREATE TABLE IF NOT EXISTS "Project" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" TEXT,
    "location" TEXT,
    "summary" TEXT,
    "description" TEXT,
    "coverImage" TEXT,
    "gallery" JSONB,
    "websiteUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "statusLabel" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Project_slug_key" ON "Project"("slug")`,
  `ALTER TABLE "Project" ADD COLUMN IF NOT EXISTS "sortOrder" INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE "Project" ADD COLUMN IF NOT EXISTS "gallery" JSONB`,
  `ALTER TABLE "Project" ADD COLUMN IF NOT EXISTS "websiteUrl" TEXT`,
  `ALTER TABLE "Enquiry" ADD COLUMN IF NOT EXISTS "readAt" TIMESTAMP(3)`,
  `CREATE TABLE IF NOT EXISTS "SmtpSetting" (
    "id" TEXT NOT NULL DEFAULT 'main',
    "host" TEXT,
    "port" INTEGER NOT NULL DEFAULT 587,
    "username" TEXT,
    "passwordEnc" TEXT,
    "encryption" TEXT NOT NULL DEFAULT 'tls',
    "fromEmail" TEXT,
    "fromName" TEXT,
    "replyTo" TEXT,
    "notificationsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SmtpSetting_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE TABLE IF NOT EXISTS "EmailTemplate" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "bodyHtml" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EmailTemplate_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE TABLE IF NOT EXISTS "MediaAsset" (
    "id" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "storage" TEXT NOT NULL DEFAULT 'disk',
    "dataBase64" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
  )`
]

const DEFAULT_PROJECTS = [
  {
    id: 'a-new-perspective',
    title: 'A New Perspective',
    slug: 'a-new-perspective',
    category: 'Property',
    location: 'North India · Location details on enquiry',
    summary:
      'A new chapter on open land. Dummy brief: scale, use-mix and timings will be published closer to launch.',
    description:
      'A new chapter on open land. Dummy brief: scale, use-mix and timings will be published closer to launch.',
    coverImage: '/assets/project-1.jpg',
    gallery: [],
    websiteUrl: null,
    status: 'launching',
    statusLabel: 'Launching soon',
    featured: false,
    sortOrder: 0
  },
  {
    id: 'the-quiet-collection',
    title: 'The Quiet Collection',
    slug: 'the-quiet-collection',
    category: 'Property',
    location: 'Project location · Details available soon',
    summary:
      'An interior-led collection in progress. Replace this paragraph with the live project description, unit mix and status.',
    description:
      'An interior-led collection in progress. Replace this paragraph with the live project description, unit mix and status.',
    coverImage: '/assets/project-2.jpg',
    gallery: [],
    websiteUrl: null,
    status: 'ongoing',
    statusLabel: 'Ongoing',
    featured: false,
    sortOrder: 1
  },
  {
    id: 'grounded-living',
    title: 'Grounded Living',
    slug: 'grounded-living',
    category: 'Property',
    location: 'Project location · Completed',
    summary:
      'A completed residence set in a landscaped plot. Dummy copy — add handover year, typology and a short case note.',
    description:
      'A completed residence set in a landscaped plot. Dummy copy — add handover year, typology and a short case note.',
    coverImage: '/assets/project-3.jpg',
    gallery: [],
    websiteUrl: null,
    status: 'completed',
    statusLabel: 'Completed',
    featured: false,
    sortOrder: 2
  },
  {
    id: 'a-place-to-begin',
    title: 'A Place to Begin',
    slug: 'a-place-to-begin',
    category: 'Property',
    location: 'Project location · Enquire for details',
    summary:
      'A starting point for a new community. Placeholder text until the real opportunity pack is ready to share.',
    description:
      'A starting point for a new community. Placeholder text until the real opportunity pack is ready to share.',
    coverImage: '/assets/project-4.jpg',
    gallery: [],
    websiteUrl: null,
    status: 'launching',
    statusLabel: 'Launching soon',
    featured: false,
    sortOrder: 3
  },
  {
    id: 'the-long-view',
    title: 'The Long View',
    slug: 'the-long-view',
    category: 'Property',
    location: 'Selected location · Under review',
    summary:
      'Dummy project for this page only. Use it as a template when a fifth live opportunity is added.',
    description:
      'Dummy project for this page only. Use it as a template when a fifth live opportunity is added.',
    coverImage: '/assets/about.jpg',
    gallery: [],
    websiteUrl: null,
    status: 'ongoing',
    statusLabel: 'Ongoing',
    featured: false,
    sortOrder: 4
  },
  {
    id: 'studio-fields',
    title: 'Studio Fields',
    slug: 'studio-fields',
    category: 'Property',
    location: 'Project location · Completed',
    summary:
      'A completed study in light and material. Swap this card for an actual case study when the photography is ready.',
    description:
      'A completed study in light and material. Swap this card for an actual case study when the photography is ready.',
    coverImage: '/assets/project-2.jpg',
    gallery: [],
    websiteUrl: null,
    status: 'completed',
    statusLabel: 'Completed',
    featured: false,
    sortOrder: 5
  }
]

let schemaPromise = null

async function ensureDefaultProjects() {
  try {
    const count = await prisma.project.count()
    if (count > 0) return

    for (const project of DEFAULT_PROJECTS) {
      await prisma.project.upsert({
        where: { id: project.id },
        update: {},
        create: project
      })
    }
  } catch (error) {
    console.warn('Default projects seed skipped:', error.message)
  }
}

export async function listProjects({ publishedOnly = false } = {}) {
  const where = publishedOnly ? { status: { not: 'draft' } } : {}

  try {
    return await prisma.project.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }]
    })
  } catch (error) {
    console.warn('Project list retry without sortOrder:', error.message)
    return prisma.project.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    })
  }
}

export async function ensureSchemaCompat() {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      for (const sql of SCHEMA_STATEMENTS) {
        try {
          await prisma.$executeRawUnsafe(sql)
        } catch (error) {
          console.warn('Schema compat skipped:', error.message)
        }
      }
      await ensureDefaultProjects()
    })().catch((error) => {
      schemaPromise = null
      throw error
    })
  }

  return schemaPromise
}

export default prisma
