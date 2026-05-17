import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const adminPassword = await bcrypt.hash('Admin123!', 10)
  const dispatcherPassword = await bcrypt.hash('Dispatch123!', 10)

  await prisma.user.upsert({
    where: { email: 'admin@rushingroadside.com' },
    update: {},
    create: {
      email: 'admin@rushingroadside.com',
      password: adminPassword,
      name: 'System Admin',
      phone: '555-000-0001',
      role: 'ADMIN',
      status: 'APPROVED',
    },
  })

  await prisma.user.upsert({
    where: { email: 'dispatch@rushingroadside.com' },
    update: {},
    create: {
      email: 'dispatch@rushingroadside.com',
      password: dispatcherPassword,
      name: 'Main Dispatcher',
      phone: '555-000-0002',
      role: 'DISPATCHER',
      status: 'APPROVED',
    },
  })

  console.log('Seed complete:')
  console.log('  Admin:      admin@rushingroadside.com / Admin123!')
  console.log('  Dispatcher: dispatch@rushingroadside.com / Dispatch123!')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
