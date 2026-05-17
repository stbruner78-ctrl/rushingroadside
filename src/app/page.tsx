import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'

export default async function Home() {
  const user = await getUser()
  if (!user) redirect('/login')
  if (user.role === 'DRIVER') redirect('/driver')
  redirect('/dispatcher')
}
