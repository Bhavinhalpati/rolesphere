import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

const BUILT_IN_ROLE_ALIASES: Record<string, 'developer' | 'manager' | 'admin'> = {
  developer: 'developer',
  manager: 'manager',
  'project manager': 'manager',
  admin: 'admin',
  administrator: 'admin',
}

const json = (body: Record<string, unknown>, status = 200) =>
  Response.json(body, { status, headers: corsHeaders })

function escapeLikePattern(value: string) {
  return value.replace(/[%_\\]/g, '\\$&')
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405)

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      console.error('invite-user is missing SUPABASE_URL, SUPABASE_ANON_KEY, or SUPABASE_SERVICE_ROLE_KEY.')
      return json(
        { error: 'User invitations are not configured on the server. Missing Supabase URL or service role key.' },
        500,
      )
    }

    const authorization = request.headers.get('Authorization')
    const token = authorization?.replace(/^Bearer\s+/i, '')
    if (!token) return json({ error: 'Authentication required. Please sign in again.' }, 401)

    let input: {
      email?: string
      full_name?: string
      role?: string
      initialRole?: string
      custom_role_id?: string | null
      redirectTo?: string
    }
    try {
      const parsed: unknown = await request.json()
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return json({ error: 'A valid JSON object body is required.' }, 400)
      }
      input = parsed as typeof input
    } catch {
      return json({ error: 'A valid JSON body is required.' }, 400)
    }

    const email = input.email?.trim().toLowerCase()
    const fullName = input.full_name?.trim()
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ error: 'Please enter a valid email address.' }, 400)
    }
    if (!fullName || fullName.length > 100) {
      return json({ error: 'Full name must be between 1 and 100 characters.' }, 400)
    }

    const rawCustomRoleId =
      typeof input.custom_role_id === 'string' && input.custom_role_id.trim()
        ? input.custom_role_id.trim()
        : null
    const rawRoleInput =
      typeof input.role === 'string' && input.role.trim()
        ? input.role.trim()
        : typeof input.initialRole === 'string' && input.initialRole.trim()
          ? input.initialRole.trim()
          : 'developer'

    if (rawCustomRoleId && !UUID_REGEX.test(rawCustomRoleId)) {
      return json({ error: 'Selected custom role ID is invalid.' }, 400)
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser()
    if (authError || !user) {
      return json({ error: 'Your session is invalid or expired. Please sign in again.' }, 401)
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      global: {
        headers: {
          Authorization: `Bearer ${serviceRoleKey}`,
          apikey: serviceRoleKey,
        },
      },
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: caller, error: roleError } = await adminClient
      .from('profiles')
      .select('*, custom_role:custom_roles!profiles_custom_role_id_fkey(id, name, permissions)')
      .eq('id', user.id)
      .maybeSingle()
    if (roleError) {
      console.error('Unable to verify invitation permissions:', roleError)
      return json(
        {
          error: `Unable to verify invitation access (${roleError.code ?? 'DB_ERROR'}): ${roleError.message}`,
        },
        roleError.code === '42501' ? 403 : 500,
      )
    }
    const rawCallerRole = String(caller?.role ?? '').trim().toLowerCase()
    const isCallerAdmin = rawCallerRole === 'admin' || rawCallerRole === 'administrator'
    const callerStatus = String(caller?.status ?? 'active').trim().toLowerCase()
    if (callerStatus === 'suspended') {
      return json({ error: 'Suspended accounts cannot invite team members.' }, 403)
    }

    let hasRoleInvitePermission = false
    if (!isCallerAdmin) {
      if (caller?.custom_role_id) {
        const customPermissions = Array.isArray(caller.custom_role?.permissions)
          ? (caller.custom_role.permissions as string[])
          : []
        hasRoleInvitePermission = customPermissions.includes('users.invite')
      } else {
        const builtInRole = rawCallerRole === 'manager' ? 'manager' : 'developer'
        const { data: builtInPermRow, error: builtInPermError } = await adminClient
          .from('built_in_role_permissions')
          .select('permissions')
          .eq('role', builtInRole)
          .maybeSingle()
        if (!builtInPermError && Array.isArray(builtInPermRow?.permissions)) {
          hasRoleInvitePermission = (builtInPermRow.permissions as string[]).includes('users.invite')
        }
      }
    }

    const canCallerInvite = isCallerAdmin || Boolean(caller?.can_invite) || hasRoleInvitePermission
    if (!canCallerInvite) {
      return json({ error: 'Only administrators or authorized team inviters can invite new members.' }, 403)
    }

    // Check if user is already registered in profiles before hitting GoTrue invite
    const { data: existingProfile, error: existingProfileError } = await adminClient
      .from('profiles')
      .select('id, email')
      .ilike('email', escapeLikePattern(email))
      .maybeSingle()
    if (existingProfileError) {
      console.error('Failed to check existing workspace profile:', existingProfileError.message)
      return json({ error: 'Unable to verify existing workspace members.' }, 500)
    }
    if (existingProfile) {
      return json({ error: 'A user with this email is already registered in the workspace.' }, 400)
    }

    // Also check auth.users directly in case an auth account exists without a profile row
    const { data: existingUsersPage, error: listUsersError } = await adminClient.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    })
    if (!listUsersError && existingUsersPage?.users?.some((u) => u.email?.toLowerCase() === email)) {
      return json({ error: 'A user with this email is already registered in the workspace.' }, 400)
    }

    // Resolve built-in role or custom role (custom roles are stored with role='developer' + custom_role_id)
    let targetRole: 'developer' | 'manager' | 'admin' = 'developer'
    let targetCustomRoleId: string | null = null
    let targetCustomRolePermissions: string[] = []
    let assignedLabel = 'Developer'

    if (rawCustomRoleId) {
      const { data: customRole, error: customRoleError } = await adminClient
        .from('custom_roles')
        .select('id, name, permissions')
        .eq('id', rawCustomRoleId)
        .maybeSingle()
      if (customRoleError || !customRole) {
        return json({ error: 'Selected custom role was not found.' }, 400)
      }
      targetRole = 'developer'
      targetCustomRoleId = customRole.id
      targetCustomRolePermissions = Array.isArray(customRole.permissions) ? (customRole.permissions as string[]) : []
      assignedLabel = customRole.name
    } else if (rawRoleInput.toLowerCase().startsWith('custom:')) {
      const customId = rawRoleInput.slice('custom:'.length).trim()
      if (!UUID_REGEX.test(customId)) {
        return json({ error: 'Selected custom role ID is invalid.' }, 400)
      }
      const { data: customRole, error: customRoleError } = await adminClient
        .from('custom_roles')
        .select('id, name, permissions')
        .eq('id', customId)
        .maybeSingle()
      if (customRoleError || !customRole) {
        return json({ error: 'Selected custom role was not found.' }, 400)
      }
      targetRole = 'developer'
      targetCustomRoleId = customRole.id
      targetCustomRolePermissions = Array.isArray(customRole.permissions) ? (customRole.permissions as string[]) : []
      assignedLabel = customRole.name
    } else {
      const mappedBuiltIn = BUILT_IN_ROLE_ALIASES[rawRoleInput.toLowerCase()]
      if (mappedBuiltIn) {
        targetRole = mappedBuiltIn
        assignedLabel =
          mappedBuiltIn === 'admin'
            ? 'Administrator'
            : mappedBuiltIn === 'manager'
              ? 'Project Manager'
              : 'Developer'
      } else {
        const { data: customRoleByName, error: customRoleNameError } = await adminClient
          .from('custom_roles')
          .select('id, name, permissions')
          .ilike('name', escapeLikePattern(rawRoleInput))
          .maybeSingle()
        if (customRoleNameError || !customRoleByName) {
          return json({ error: `Role "${rawRoleInput}" was not recognized.` }, 400)
        }
        targetRole = 'developer'
        targetCustomRoleId = customRoleByName.id
        targetCustomRolePermissions = Array.isArray(customRoleByName.permissions)
          ? (customRoleByName.permissions as string[])
          : []
        assignedLabel = customRoleByName.name
      }
    }

    if (!isCallerAdmin) {
      if (targetRole === 'admin' || targetRole === 'manager') {
        return json(
          {
            error:
              'Only administrators can invite members as Administrator or Project Manager. Choose Developer or an eligible custom role.',
          },
          403,
        )
      }
      if (targetCustomRolePermissions.includes('users.invite')) {
        return json(
          {
            error: 'Only administrators can invite members into a role with invitation privileges.',
          },
          403,
        )
      }
    }

    const requestOrigin = request.headers.get('origin')?.trim() ?? ''
    const fallbackRedirect = /^https?:\/\/[^\s]+$/i.test(requestOrigin)
      ? `${requestOrigin.replace(/\/+$/, '')}/reset-password?invited=1`
      : undefined
    const explicitRedirect = typeof input.redirectTo === 'string' ? input.redirectTo.trim() : ''
    const redirectTo = /^https?:\/\/[^\s]+$/i.test(explicitRedirect) ? explicitRedirect : fallbackRedirect

    const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
      data: { full_name: fullName },
      ...(redirectTo ? { redirectTo } : {}),
    })
    if (inviteError) {
      const msg = inviteError.message ?? 'Unable to send invitation.'
      if (/already\s+(been\s+)?registered|already\s+exists|duplicate/i.test(msg)) {
        return json({ error: 'A user with this email is already registered in the workspace.' }, 400)
      }
      return json({ error: msg }, 400)
    }

    const invitedUserId = inviteData?.user?.id
    if (invitedUserId) {
      let { error: assignError } = await adminClient.from('profiles').upsert(
        {
          id: invitedUserId,
          full_name: fullName,
          email,
          role: targetRole,
          custom_role_id: targetCustomRoleId,
          status: 'active',
        },
        { onConflict: 'id' },
      )

      if (assignError?.code === '42703') {
        const fallback = await adminClient.from('profiles').upsert(
          {
            id: invitedUserId,
            full_name: fullName,
            email,
            role: targetRole,
            custom_role_id: targetCustomRoleId,
          },
          { onConflict: 'id' },
        )
        assignError = fallback.error
      }

      if (assignError) {
        console.error('Invited user created, but profile upsert failed:', assignError)
        return json(
          {
            error: `Invitation email sent, but saving profile role failed (${assignError.code ?? 'DB_ERROR'}): ${assignError.message}`,
          },
          500,
        )
      }
    }

    return json(
      { message: `Invitation sent. The new member will join with the ${assignedLabel} role.` },
      200,
    )
  } catch (unhandledError) {
    console.error('Unhandled invite-user error:', unhandledError)
    const message =
      unhandledError instanceof Error ? unhandledError.message : 'An unexpected server error occurred while inviting the user.'
    return json({ error: message }, 500)
  }
})
