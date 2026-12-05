import { useNuxtApp } from '#app'

export interface FieldMatchServer {
  id: number
  username: string
  name: string
  url: string | null
  suspended: boolean
}

export interface FieldMatchAdminRequest {
  id: number
  server: string | null
  username: string
  requested_by: string | null
  outcome: 'created' | 'refused' | 'unreachable' | null
  message: string | null
  created_at: string | null
}

/**
 * FieldMatch admin accounts (system_admin only). hmis-manage sends the new
 * account to the FieldMatch server, which confirms the request with
 * hmis-manage before creating it. The password is never stored here.
 */
export function useFieldMatchAdminsApi() {
  const { $axios } = useNuxtApp()

  async function list(): Promise<{ servers: FieldMatchServer[]; recent: FieldMatchAdminRequest[] }> {
    const { data } = await $axios.get('/v1/platform/fieldmatch-servers')
    return data.data
  }

  async function createAdmin(
    serverId: number,
    input: { username: string; password: string; password_confirmation: string },
  ): Promise<FieldMatchAdminRequest> {
    const { data } = await $axios.post(`/v1/platform/fieldmatch-servers/${serverId}/admins`, input)
    return data.data
  }

  return { list, createAdmin }
}
