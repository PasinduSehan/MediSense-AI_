import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  LineChart,
  Line,
  Legend
} from 'recharts'

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function UploadTrendChart({ data = [2, 4, 3, 6, 5, 8, 4], labels = [] }) {
  const chartData = data.map((value, index) => ({
    day: labels[index] || days[index] || `Day ${index + 1}`,
    uploads: value ?? 0,
  }))
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={chartData}>
        <defs>
          <linearGradient id="uploadGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.4} />
            <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="5 5" stroke="#e2e8f0" />
        <XAxis dataKey="day" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip />
        <Area type="monotone" dataKey="uploads" stroke="#06b6d4" fill="url(#uploadGrad)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function HealthScoreChart({ data = [72, 74, 75, 78, 76, 78, 80] }) {
  // If data length is less than days, map indexes, else days
  const chartData = data.map((val, idx) => ({ 
    label: idx === data.length - 1 ? 'Latest' : `Pt ${idx + 1}`, 
    score: val 
  }))
  
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis domain={[50, 100]} tick={{ fontSize: 12 }} />
        <Tooltip />
        <Bar dataKey="score" fill="#2563eb" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function BloodPressureChart({ data = [120, 118, 122, 118] }) {
  const chartData = data.map((sys, i) => ({
    label: i === data.length - 1 ? 'Latest' : `Lab ${i + 1}`,
    systolic: sys,
    diastolic: sys - 42 // Estimate diastolic baseline
  }))

  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={chartData}>
        <defs>
          <linearGradient id="bpGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ef4444" stopOpacity={0.3} />
            <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="label" tick={{ fontSize: 11 }} />
        <YAxis domain={[50, 150]} tick={{ fontSize: 11 }} />
        <Tooltip />
        <Legend />
        <Area type="monotone" dataKey="systolic" name="Systolic BP" stroke="#ef4444" fill="url(#bpGrad)" strokeWidth={2} />
        <Area type="monotone" dataKey="diastolic" name="Diastolic BP" stroke="#ec4899" fill="none" strokeWidth={1.5} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function BloodSugarChart({ data = [98, 95, 102, 95] }) {
  const chartData = data.map((val, i) => ({
    label: i === data.length - 1 ? 'Latest' : `Lab ${i + 1}`,
    sugar: val
  }))

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="label" tick={{ fontSize: 11 }} />
        <YAxis domain={[70, 140]} tick={{ fontSize: 11 }} />
        <Tooltip />
        <Line type="monotone" dataKey="sugar" name="Glucose (mg/dL)" stroke="#a855f7" strokeWidth={2.5} activeDot={{ r: 8 }} />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function CholesterolChart({ data = [195, 210, 205, 190] }) {
  const chartData = data.map((val, i) => ({
    label: i === data.length - 1 ? 'Latest' : `Lab ${i + 1}`,
    cholesterol: val,
    ldl: Math.round(val * 0.55) // Estimate LDL proportion
  }))

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="label" tick={{ fontSize: 11 }} />
        <YAxis domain={[120, 240]} tick={{ fontSize: 11 }} />
        <Tooltip />
        <Legend />
        <Line type="monotone" dataKey="cholesterol" name="Total Cholesterol" stroke="#f97316" strokeWidth={2} />
        <Line type="monotone" dataKey="ldl" name="LDL (Bad)" stroke="#3b82f6" strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  )
}
