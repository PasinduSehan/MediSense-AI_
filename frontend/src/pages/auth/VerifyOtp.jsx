import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { otpSchema } from '../../lib/validations/auth'
import { verifyOtp } from '../../services/authService'

export default function VerifyOtp() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState(location.state?.email || '')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(otpSchema),
  })

  const onSubmit = async (data) => {
    if (!email) {
      toast.error('Please enter your email to verify your code')
      return
    }

    try {
      await verifyOtp({ email, code: data.code })
      toast.success('Email verified successfully!')
      navigate('/dashboard')
    } catch (e) {
      toast.error(e.response?.data?.detail || e.message || 'Invalid code')
    }
  }

  return (
    <div className="glass-panel p-8 w-full max-w-md mx-auto">
      <h2 className="text-2xl font-bold">Verify email</h2>
      <p className="text-sm text-slate-500 mt-1">Enter the 6-digit code from your email to complete verification.</p>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <div>
          <label className="text-sm font-medium">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field mt-1"
            placeholder="your.email@example.com"
          />
        </div>
        <div>
          <label className="text-sm font-medium">Verification code</label>
          <input {...register('code')} className="input-field text-center text-2xl tracking-[0.5em]" maxLength={6} placeholder="000000" />
          {errors.code && <p className="text-rose-500 text-sm mt-1">{errors.code.message}</p>}
        </div>
        <button type="submit" disabled={isSubmitting} className="btn-gradient w-full">Verify</button>
      </form>
    </div>
  )
}
