<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  useFieldMatchAdminsApi,
  type FieldMatchServer,
  type FieldMatchAdminRequest,
} from '@/composables/useFieldMatchAdminsApi'
import { useNuxtApp } from '#app'

const api = useFieldMatchAdminsApi()
const { $showToast } = useNuxtApp()

const servers = ref<FieldMatchServer[]>([])
const recent = ref<FieldMatchAdminRequest[]>([])
const loading = ref(false)

// Create dialog
const dialog = ref(false)
const saving = ref(false)
const target = ref<FieldMatchServer | null>(null)
const form = ref({ username: '', password: '', password_confirmation: '' })
const formError = ref('')
const fieldErrors = ref<Record<string, string[]>>({})
const showPassword = ref(false)

async function load() {
  loading.value = true
  try {
    const data = await api.list()
    servers.value = data.servers
    recent.value = data.recent
  } catch (e: any) {
    $showToast(e?.response?.data?.message || 'Failed to load the FieldMatch servers.')
  } finally {
    loading.value = false
  }
}

function openCreate(server: FieldMatchServer) {
  target.value = server
  form.value = { username: '', password: '', password_confirmation: '' }
  formError.value = ''
  fieldErrors.value = {}
  showPassword.value = false
  dialog.value = true
}

async function save() {
  if (!target.value) return
  formError.value = ''
  fieldErrors.value = {}
  if (form.value.password !== form.value.password_confirmation) {
    fieldErrors.value = { password_confirmation: ['The two passwords are different.'] }
    return
  }
  saving.value = true
  try {
    const created = await api.createAdmin(target.value.id, {
      username: form.value.username.trim().toLowerCase(),
      password: form.value.password,
      password_confirmation: form.value.password_confirmation,
    })
    dialog.value = false
    $showToast(`Admin "${created.username}" created on ${target.value.username}. They sign in at /ui/admin.`)
    await load()
  } catch (e: any) {
    fieldErrors.value = e?.response?.data?.errors || {}
    formError.value = e?.response?.data?.message || 'Could not create the admin account.'
    await load()
  } finally {
    // The password is not kept once the dialog is done with it.
    form.value.password = ''
    form.value.password_confirmation = ''
    saving.value = false
  }
}

function outcomeColor(outcome: FieldMatchAdminRequest['outcome']) {
  return outcome === 'created' ? 'success' : outcome ? 'error' : 'grey'
}

function when(iso: string | null) {
  return iso ? new Date(iso).toLocaleString() : ''
}

const serverHeaders = [
  { title: 'FieldMatch server', key: 'username', sortable: false },
  { title: 'Address', key: 'url', sortable: false },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]
const recentHeaders = [
  { title: 'When', key: 'created_at', sortable: false },
  { title: 'Server', key: 'server', sortable: false },
  { title: 'Admin', key: 'username', sortable: false },
  { title: 'Requested by', key: 'requested_by', sortable: false },
  { title: 'Outcome', key: 'outcome', sortable: false },
]

onMounted(load)
</script>

<template>
  <div>
    <div class="d-flex flex-wrap align-center justify-space-between mb-6 ga-3">
      <div>
        <h2 class="text-h4 font-weight-semibold">FieldMatch Admins</h2>
        <p class="textSecondary mb-0">
          Create an admin account on a FieldMatch server. The admin signs in at that server's
          <code>/ui/admin</code> and chooses which HMIS models FieldMatch offers.
        </p>
      </div>
    </div>

    <v-card rounded="lg" elevation="10">
      <v-data-table :headers="serverHeaders" :items="servers" :loading="loading" density="comfortable" hide-default-footer>
        <template #item.username="{ item }">
          <div class="d-flex align-center ga-2">
            <span class="font-weight-medium">{{ item.username }}</span>
            <v-chip v-if="item.suspended" size="x-small" color="grey" variant="tonal" label>Suspended</v-chip>
          </div>
          <span class="text-caption textSecondary">{{ item.name }}</span>
        </template>
        <template #item.url="{ item }">
          <span v-if="item.url">{{ item.url }}</span>
          <span v-else class="text-caption textSecondary">
            No address. Set it with <code>php artisan fieldmatch:client {{ item.username }} --url=https://…</code>
          </span>
        </template>
        <template #item.actions="{ item }">
          <v-btn
            size="small" variant="tonal" color="primary" prepend-icon="mdi-account-plus"
            :disabled="!item.url || item.suspended"
            @click="openCreate(item)"
          >Create admin</v-btn>
        </template>
        <template #no-data>
          <div class="pa-10 text-center">
            <v-avatar color="primary" variant="tonal" size="64" class="mb-3">
              <v-icon icon="mdi-server-network" size="34" />
            </v-avatar>
            <h3 class="text-h6 mb-1">No FieldMatch servers yet</h3>
            <p class="textSecondary">
              Create one's account with <code>php artisan fieldmatch:client NAME --url=https://…</code>
            </p>
          </div>
        </template>
      </v-data-table>
    </v-card>

    <v-card rounded="lg" elevation="10" class="mt-6">
      <v-card-title class="text-h6 pt-5 px-5">Recent requests</v-card-title>
      <v-data-table :headers="recentHeaders" :items="recent" :loading="loading" density="compact" hide-default-footer :items-per-page="-1">
        <template #item.created_at="{ item }">{{ when(item.created_at) }}</template>
        <template #item.outcome="{ item }">
          <v-chip size="small" :color="outcomeColor(item.outcome)" variant="tonal" label>
            {{ item.outcome || 'pending' }}
          </v-chip>
          <div v-if="item.message" class="text-caption textSecondary">{{ item.message }}</div>
        </template>
        <template #no-data>
          <div class="pa-6 text-center textSecondary">No admin accounts have been requested yet.</div>
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="dialog" max-width="480" :persistent="saving">
      <v-card rounded="lg">
        <v-card-title class="text-h6 pt-5 px-5">Create a FieldMatch admin</v-card-title>
        <v-card-text class="px-5">
          <p class="textSecondary text-body-2 mb-4">
            On <strong>{{ target?.username }}</strong> ({{ target?.url }}). The password goes
            straight to FieldMatch and is not kept here. Give it to the admin privately.
          </p>
          <v-alert v-if="formError" type="error" variant="tonal" density="compact" class="mb-4">{{ formError }}</v-alert>
          <v-text-field
            v-model="form.username"
            label="Username"
            placeholder="e.g. jane.admin"
            variant="outlined"
            autocomplete="off"
            autofocus
            :error-messages="fieldErrors.username"
          />
          <v-text-field
            v-model="form.password"
            label="Password (at least 12 characters)"
            variant="outlined"
            autocomplete="new-password"
            :type="showPassword ? 'text' : 'password'"
            :append-inner-icon="showPassword ? 'mdi-eye-off' : 'mdi-eye'"
            :error-messages="fieldErrors.password"
            @click:append-inner="showPassword = !showPassword"
          />
          <v-text-field
            v-model="form.password_confirmation"
            label="Password again"
            variant="outlined"
            autocomplete="new-password"
            :type="showPassword ? 'text' : 'password'"
            :error-messages="fieldErrors.password_confirmation"
            @keyup.enter="save"
          />
        </v-card-text>
        <v-card-actions class="px-5 pb-5">
          <v-spacer />
          <v-btn variant="text" :disabled="saving" @click="dialog = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" :loading="saving" @click="save">Create admin</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<style scoped>
.ga-2 { gap: 8px; }
.ga-3 { gap: 12px; }
</style>
