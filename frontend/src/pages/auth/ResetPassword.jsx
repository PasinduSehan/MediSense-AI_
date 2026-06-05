import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { resetSchema } from '../../lib/validations/auth'
import { resetPassword } from '../../services/authService'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') || ''
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(resetSchema),
  })

  const onSubmit = async (data) => {
    if (!token) {
      toast.error('Reset token is missing from the URL link')
      return
    }
    try {
      await resetPassword({ token, password: data.password })
      toast.success('Password updated successfully')
      navigate('/auth/login')
    } catch (e) {
      toast.error(e.response?.data?.detail || e.message || 'Failed to reset password')
    }
  }

  return (
    <div className="glass-panel p-8 w-full max-w-md mx-auto">
      <h2 className="text-2xl font-bold">Reset password</h2>
      <p className="text-sm text-slate-500 mt-1">Please enter your new password below</p>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <div>
          <label className="text-sm font-medium">New Password</label>
          <input {...register('password')} type="password" placeholder="New password" className="input-field mt-1" />
          {errors.password && <p className="text-rose-500 text-sm mt-1">{errors.password.message}</p>}
        </div>
        <div>
          <label className="text-sm font-medium">Confirm Password</label>
          <input {...register('confirmPassword')} type="password" placeholder="Confirm" className="input-field mt-1" />
          {errors.confirmPassword && <p className="text-rose-500 text-sm mt-1">{errors.confirmPassword.message}</p>}
        </div>
        <button type="submit" disabled={isSubmitting} className="btn-gradient w-full">Update password</button>
      </form>
    </div>
  )
}
