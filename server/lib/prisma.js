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

let schemaPromise = null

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
    })().catch((error) => {
      schemaPromise = null
      throw error
    })
  }

  return schemaPromise
}

export default prisma
