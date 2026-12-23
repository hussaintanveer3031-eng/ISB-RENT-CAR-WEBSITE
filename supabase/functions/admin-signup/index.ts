// Turns a one-time admin code into a dashboard account. Anyone can call it, but without a valid code it does nothing.
import { createClient } from 'npm:@supabase/supabase-js@2'

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
}
const reply = (status: number, error = '') => new Response(JSON.stringify(error ? { error } : { ok: true }), { status, headers })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers })
  if (req.method !== 'POST') return reply(405, 'Use POST.')
  const body = await req.json().catch(() => null)
  const code = String(body?.code ?? ''), email = String(body?.email ?? '').trim(), password = String(body?.password ?? '')
  if (!/^[0-9a-f]{40}$/.test(code)) return reply(400, 'This link is not complete. Open the whole link again.')
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 120) return reply(400, 'Enter an email address, such as name@example.com.')
  if (password.length < 10 || password.length > 72) return reply(400, 'Use a password of 10 to 72 characters.')

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  const { data, error } = await db.rpc('check_admin_invite', { code, for_email: email }).single<{ valid: boolean; existing: string | null }>()
  if (error) return reply(500, 'Something went wrong. Try again in a minute.')
  if (!data.valid) return reply(403, 'This link has been used or has expired. Ask an admin for a new one.')

  // An address that already has an account gets the new password, which is also how a forgotten one is reset.
  const saved = data.existing
    ? await db.auth.admin.updateUserById(data.existing, { password, email_confirm: true })
    : await db.auth.admin.createUser({ email, password, email_confirm: true })
  if (saved.error || !saved.data.user) return reply(400, saved.error?.code === 'weak_password' ? 'Choose a stronger password.' : 'The account was not created. Try again.')
  const { data: used } = await db.rpc('use_admin_invite', { code, new_admin: saved.data.user.id })
  return used ? reply(200) : reply(403, 'This link has been used or has expired. Ask an admin for a new one.')
})
