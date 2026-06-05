import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { registerSchema, passwordStrength } from '../../lib/validations/auth'
import { register as registerUser } from '../../services/authService'

export default function Register() {
  const navigate = useNavigate()
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(registerSchema),
  })
  const pwd = watch('password')
  const strength = passwordStrength(pwd)

  const onSubmit = async (data) => {
    try {
      const res = await registerUser(data)
      toast.success(res.debugOtp ? `Dev OTP: ${res.debugOtp}` : 'Check your email for OTP')
      navigate('/auth/verify-otp', { state: { email: res.email || data.email } })
    } catch (e) {
      toast.error(e.response?.data?.detail || e.message || 'Registration failed')
    }
  }

  return (
    <div className="glass-panel p-8">
      <h2 className="text-2xl font-bold">Create account</h2>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <div>
          <label className="text-sm font-medium">Full name</label>
          <input {...register('name')} className="input-field mt-1" />
          {errors.name && <p className="text-rose-500 text-sm mt-1">{errors.name.message}</p>}
        </div>
        <div>
          <label className="text-sm font-medium">Email</label>
          <input {...register('email')} type="email" className="input-field mt-1" />
          {errors.email && <p className="text-rose-500 text-sm mt-1">{errors.email.message}</p>}
        </div>
        <div>
          <label className="text-sm font-medium">Password</label>
          <input {...register('password')} type="password" className="input-field mt-1" />
          <div className="mt-2 h-1.5 rounded-full bg-slate-200 overflow-hidden">
            <div className={`h-full ${strength.color} transition-all`} style={{ width: `${strength.score}%` }} />
          </div>
          <p className="text-xs mt-1 text-slate-500">Strength: {strength.label}</p>
          {errors.password && <p className="text-rose-500 text-sm">{errors.password.message}</p>}
        </div>
        <div>
          <label className="text-sm font-medium">Confirm password</label>
          <input {...register('confirmPassword')} type="password" className="input-field mt-1" />
          {errors.confirmPassword && <p className="text-rose-500 text-sm mt-1">{errors.confirmPassword.message}</p>}
        </div>
        <button type="submit" disabled={isSubmitting} className="btn-gradient w-full">
          {isSubmitting ? 'Creating...' : 'Create account'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm">
        Already have an account? <Link to="/auth/login" className="text-brand-blue font-medium">Sign in</Link>
      </p>
    </div>
  )
}
