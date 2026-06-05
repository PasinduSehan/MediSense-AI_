import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import { loginSchema } from '../../lib/validations/auth'
import { login, getGoogleAuthUrl } from '../../services/authService'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/dashboard'
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { rememberMe: true } })

  const onSubmit = async (data) => {
    try {
      const res = await login(data)
      if (res.requiresOtp) {
        toast.success(res.debugOtp ? `Dev OTP: ${res.debugOtp}` : 'Check your email for OTP verification code')
        navigate('/auth/verify-otp', { state: { email: res.email } })
      } else {
        toast.success('Welcome back!')
        navigate(from, { replace: true })
      }
    } catch (e) {
      toast.error(e.response?.data?.detail || e.message || 'Login failed')
    }
  }

  return (
    <div className="glass-panel p-8 w-full max-w-md mx-auto">
      <h2 className="text-2xl font-bold">Sign in</h2>
      <p className="text-slate-500 mt-1 text-sm">Please sign in to access your health dashboard</p>
      
      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <div>
          <label className="text-sm font-medium">Email</label>
          <input {...register('email')} type="email" className="input-field mt-1" autoComplete="email" />
          {errors.email && <p className="text-rose-500 text-sm mt-1">{errors.email.message}</p>}
        </div>
        <div>
          <label className="text-sm font-medium">Password</label>
          <input {...register('password')} type="password" className="input-field mt-1" autoComplete="current-password" />
          {errors.password && <p className="text-rose-500 text-sm mt-1">{errors.password.message}</p>}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" {...register('rememberMe')} className="rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
          Remember me
        </label>
        <button type="submit" disabled={isSubmitting} className="btn-gradient w-full">
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <div className="mt-4">
        <a href={getGoogleAuthUrl()} className="btn-secondary w-full text-center border-slate-300 dark:border-slate-700">
          Continue with Google
        </a>
      </div>

      <p className="mt-6 text-center text-sm text-slate-500">
        <Link to="/auth/forgot-password" className="text-blue-600 dark:text-cyan-400 hover:underline">Forgot password?</Link>
        {' · '}
        <Link to="/auth/register" className="text-blue-600 dark:text-cyan-400 hover:underline">Create account</Link>
      </p>
    </div>
  )
}
