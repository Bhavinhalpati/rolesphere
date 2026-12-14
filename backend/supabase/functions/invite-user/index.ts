import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const ALLOWED_BUILT_IN_ROLES = new Set(['developer', 'manager', 'admin'])
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return Response.json({ error: 'Method not allowed.' }, { status: 405, headers: corsHeaders })

  const authorization = request.headers.get('Authorization')
  const token = authorization?.replace(/^Bearer\s+/i, '')
  if (!token) return Response.json({ error: 'Authentication required.' }, { status: 401, headers: corsHeaders })

  let input: { email?: string; full_name?: string; role?: string; custom_role_id?: string | null }
  try {
    input = await request.json()
  } catch {
    return Response.json({ error: 'A valid JSON body is required.' }, { status: 400, headers: corsHeaders })
  }

  const email = input.email?.trim().toLowerCase()
  const fullName = input.full_name?.trim()
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: 'Enter a valid email address.' }, { status: 400, headers: corsHeaders })
  }
  if (!fullName || fullName.length > 100) {
    return Response.json({ error: 'Full name must be between 1 and 100 characters.' }, { status: 400, headers: corsHeaders })
  }

  const rawCustomRoleId = typeof input.custom_role_id === 'string' && input.custom_role_id.trim() ? input.custom_role_id.trim() : null
  const requestedRole = typeof input.role === 'string' && input.role.trim() ? input.role.trim().toLowerCase() : 'developer'

  if (rawCustomRoleId && !UUID_REGEX.test(rawCustomRoleId)) {
    return Response.json({ error: 'Selected custom role ID is invalid.' }, { status: 400, headers: corsHeaders })
  }
  if (!rawCustomRoleId && !ALLOWED_BUILT_IN_ROLES.has(requestedRole)) {
    return Response.json({ error: 'Selected role must be developer, manager, or admin.' }, { status: 400, headers: corsHeaders })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error('Invite function is missing Supabase environment variables.')
    return Response.json({ error: 'User invitations are not configured.' }, { status: 500, headers: corsHeaders })
  }

  const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: `Bearer ${token}` } } })
  const { data: { user }, error: authError } = await userClient.auth.getUser(token)
  if (authError || !user) return Response.json({ error: 'Your session is invalid or expired.' }, { status: 401, headers: corsHeaders })

  const adminClient = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: caller, error: roleError } = await adminClient.from('profiles').select('*').eq('id', user.id).maybeSingle()
  if (roleError) {
    console.error('Unable to verify invitation permissions:', roleError.message)
    return Response.json({ error: 'Unable to verify administrative access.' }, { status: 500, headers: corsHeaders })
  }
  if (caller?.role !== 'admin' || caller?.status === 'suspended') {
    return Response.json({ error: 'Only active administrators can invite users.' }, { status: 403, headers: corsHeaders })
  }

  let targetRole: 'developer' | 'manager' | 'admin' = rawCustomRoleId ? 'developer' : (requestedRole as 'developer' | 'manager' | 'admin')
  let targetCustomRoleId: string | null = null
  let assignedLabel = targetRole === 'admin' ? 'Administrator' : targetRole === 'manager' ? 'Project Manager' : 'Developer'

  if (rawCustomRoleId) {
    const { data: customRole, error: customRoleError } = await adminClient
      .from('custom_roles')
      .select('id, name')
      .eq('id', rawCustomRoleId)
      .maybeSingle()
    if (customRoleError || !customRole) {
      return Response.json({ error: 'Selected custom role was not found.' }, { status: 400, headers: corsHeaders })
    }
    targetRole = 'developer'
    targetCustomRoleId = customRole.id
    assignedLabel = customRole.name
  }

  const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName },
  })
  if (inviteError) return Response.json({ error: inviteError.message }, { status: 400, headers: corsHeaders })

  const invitedUserId = inviteData?.user?.id
  if (invitedUserId && (targetRole !== 'developer' || targetCustomRoleId !== null)) {
    const { error: assignError } = await adminClient
      .from('profiles')
      .update({ role: targetRole, custom_role_id: targetCustomRoleId })
      .eq('id', invitedUserId)
    if (assignError) {
      console.error('Invited user created, but role assignment failed:', assignError.message)
      return Response.json(
        {
          message: 'Invitation sent as Developer, but the custom initial role could not be applied automatically.',
          warning: assignError.message,
        },
        { status: 200, headers: corsHeaders },
      )
    }
  }

  return Response.json(
    { message: `Invitation sent. The new member will join with the ${assignedLabel} role.` },
    { status: 200, headers: corsHeaders },
  )
})
