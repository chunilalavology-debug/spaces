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
  `ALTER TABLE "Project" ADD COLUMN IF NOT EXISTS "websiteUrl" TEXT`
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
