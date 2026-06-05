import { HeartPulse, Microscope, Shield } from 'lucide-react'

export default function HeroSection() {
  return (
    <section
      className="relative mx-4 mt-4 overflow-hidden rounded-3xl hero-gradient px-6 py-12 text-white shadow-lift md:mx-6 md:px-12 md:py-16 animate-fade-in"
      aria-labelledby="hero-heading"
    >
      <div className="absolute inset-0 opacity-20">
        <div className="absolute right-8 top-8 h-24 w-24 rounded-full bg-white/30 blur-2xl" />
        <div className="absolute bottom-4 left-12 h-32 w-32 rounded-full bg-teal-300/40 blur-3xl" />
      </div>
      <div className="relative z-10 max-w-2xl">
        <div className="mb-4 flex flex-wrap gap-4 opacity-90">
          <HeartPulse className="h-8 w-8 animate-pulse-slow" aria-hidden />
          <Microscope className="h-8 w-8" aria-hidden />
          <Shield className="h-8 w-8" aria-hidden />
        </div>
        <h1 id="hero-heading" className="text-3xl font-bold tracking-tight md:text-4xl text-balance">
          Understand Your Health, Simply
        </h1>
        <p className="mt-4 text-lg text-blue-50 md:text-xl">
          Upload lab reports and prescriptions. Get plain-language explanations, interaction checks, and
          AI guidance — designed for patients, not clinicians.
        </p>
      </div>
    </section>
  )
}
