import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { forgotSchema } from '../../lib/validations/auth'
import { forgotPassword } from '../../services/authService'

export default function ForgotPassword() {
  const [resetLink, setResetLink] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(forgotSchema),
  })

  const onSubmit = async (data) => {
    try {
      const res = await forgotPassword(data)
      toast.success(res.message || 'Reset email sent')
      setResetLink(res.debugResetLink || '')
    } catch (e) {
      toast.error(e.response?.data?.detail || e.message || 'Failed to send reset email')
    }
  }

  return (
    <div className="glass-panel p-8">
      <h2 className="text-2xl font-bold">Forgot password</h2>
      <p className="text-sm text-slate-500 mt-1">Enter your account email and we will send a password reset link.</p>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <input {...register('email')} type="email" placeholder="Email" className="input-field" />
        {errors.email && <p className="text-rose-500 text-sm">{errors.email.message}</p>}
        <button type="submit" disabled={isSubmitting} className="btn-gradient w-full">Send reset link</button>
      </form>
      {resetLink && (
        <div className="mt-4 rounded-xl border border-cyan-200 bg-cyan-50 p-4 text-sm text-slate-800">
          <p className="font-semibold mb-2">Dev reset link</p>
          <a href={resetLink} target="_blank" rel="noreferrer" className="break-all text-cyan-700 hover:underline">
            {resetLink}
          </a>
          <p className="mt-2 text-xs text-slate-500">Click the link above or paste it into your browser to continue.</p>
        </div>
      )}
      <Link to="/auth/login" className="block mt-4 text-center text-sm text-brand-blue">Back to login</Link>
    </div>
  )
}
