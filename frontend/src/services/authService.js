import apiClient from './axios'
import { useAuthStore } from '../store/authStore'

export async function login({ email, password, rememberMe }) {
  const { data } = await apiClient.post('/auth/login', { email, password })
  if (!data.requiresOtp) {
    useAuthStore.getState().setSession({
      user: data.user,
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      rememberMe,
    })
  }
  return data
}

export async function register({ name, email, password }) {
  const { data } = await apiClient.post('/auth/register', { name, email, password })
  return data
}

export async function verifyOtp({ email, code }) {
  const { data } = await apiClient.post('/auth/verify-otp', { email, code })
  useAuthStore.getState().setSession({
    user: data.user,
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
  })
  return data
}

export async function forgotPassword({ email }) {
  const { data } = await apiClient.post('/auth/forgot-password', { email })
  return data
}

export async function resetPassword({ token, password }) {
  const { data } = await apiClient.post('/auth/reset-password', { token, password })
  return data
}

export async function getMe() {
  const { data } = await apiClient.get('/profile/me')
  useAuthStore.getState().updateUser(data)
  return data
}

export async function updateProfile(profileData) {
  const { data } = await apiClient.put('/profile/edit', profileData)
  useAuthStore.getState().updateUser(data.user)
  return data
}

export async function updateSettings(settingsData) {
  const { data } = await apiClient.put('/profile/settings', settingsData)
  useAuthStore.getState().updateUser(data.user)
  return data
}

export async function changePassword({ oldPassword, newPassword }) {
  const { data } = await apiClient.put('/profile/change-password', { oldPassword, newPassword })
  return data
}

export async function uploadAvatar(file) {
  const form = new FormData()
  form.append('file', file)
  const { data } = await apiClient.post('/profile/avatar', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  useAuthStore.getState().updateUser(data.user)
  return data
}

export async function getSecurityLogs() {
  const { data } = await apiClient.get('/profile/logs')
  return data
}

export function getGoogleAuthUrl() {
  const base = import.meta.env.VITE_API_URL || '/api'
  return `${base}/auth/google`
}
