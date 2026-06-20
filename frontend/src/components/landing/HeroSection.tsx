'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';

export function HeroSection() {
  return (
    <section className="relative w-full bg-gradient-to-b from-brand-green-50/40 via-white to-white pb-20 pt-36 sm:pb-24 sm:pt-40 lg:pb-32 lg:pt-48 overflow-hidden">
      {/* Decorative background blur shapes */}
      <div className="absolute top-0 left-1/4 -z-10 h-72 w-72 rounded-full bg-brand-green-100/30 blur-3xl" />
      <div className="absolute top-20 right-1/4 -z-10 h-96 w-96 rounded-full bg-brand-orange-50/40 blur-3xl" />

      <div className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          
          {/* Left Column — Content */}
          <div className="text-center lg:col-span-7 lg:text-left">
            {/* Pill Badge */}
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-6 flex justify-center lg:justify-start"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-brand-green-100/60 px-3.5 py-1.5 text-xs font-semibold text-brand-green-900 shadow-[0_2px_12px_rgba(11,70,53,0.03)]">
                <span className="h-2 w-2 rounded-full bg-brand-orange-500 animate-pulse" />
                Introducing RhinoKhata v2.0
              </span>
            </motion.div>

            {/* Main Heading */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl font-bold tracking-tight text-gray-950 sm:text-5xl md:text-6xl lg:text-[56px] xl:text-[64px] lg:leading-[1.1] leading-tight"
            >
              Stop managing your business with{' '}
              <span className="bg-gradient-to-r from-brand-green-500 to-brand-green-600 bg-clip-text text-transparent">
                spreadsheets
              </span>
            </motion.h1>

            {/* Description Subheading */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-6 text-lg text-gray-600 md:text-xl leading-relaxed lg:max-w-[90%]"
            >
              You shouldn&apos;t have to juggle sales data, inventory counts, and customer records
              across different tools. RhinoKhata organises everything in one dashboard&nbsp;— so you
              can focus on growing your business.
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mt-10 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4"
            >
              <Link
                href="/register"
                className="inline-flex h-14 w-full sm:w-auto items-center justify-center rounded-full bg-brand-orange-500 px-8 text-base font-semibold text-white shadow-lg shadow-brand-orange-500/10 hover:shadow-brand-orange-500/20 hover:bg-brand-orange-600 transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0"
              >
                Start My Free 14-Day Trial
              </Link>
              
              <a
                href="#features"
                className="inline-flex h-14 w-full sm:w-auto items-center justify-center rounded-full border border-gray-200 bg-white px-8 text-base font-semibold text-gray-700 hover:bg-gray-50 hover:text-brand-green-500 hover:border-brand-green-100 transition-all duration-300"
              >
                See Features
              </a>
            </motion.div>

            {/* Trust Badges */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="mt-6 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-sm text-gray-500"
            >
              <div className="flex items-center gap-1.5">
                <svg className="h-4 w-4 text-brand-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                No credit card required
              </div>
              <div className="flex items-center gap-1.5">
                <svg className="h-4 w-4 text-brand-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                14-day free trial
              </div>
            </motion.div>
          </div>

          {/* Right Column — Premium Laptop/Browser Mockup */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
            className="lg:col-span-5 relative w-full flex justify-center"
          >
            {/* Ambient Background Glow behind the mockup */}
            <div className="absolute -inset-4 -z-10 rounded-[2.5rem] bg-gradient-to-r from-brand-green-500/10 to-brand-orange-500/5 opacity-70 blur-2xl" />
            
            {/* Framer motion floating wrapper */}
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="w-full max-w-[500px] lg:max-w-none rounded-2xl border border-gray-200/80 bg-white p-2 shadow-2xl shadow-brand-green-900/10"
            >
              {/* Browser Window Bar */}
              <div className="flex items-center gap-1.5 px-3 pb-2 pt-1 border-b border-gray-100">
                <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-yellow-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-green-400" />
                {/* Mock address bar */}
                <div className="ml-4 flex-grow h-4 rounded bg-gray-50 border border-gray-100 flex items-center justify-center text-[9px] text-gray-400 select-none">
                  app.rhinokhata.com
                </div>
              </div>
              
              {/* Screenshot wrapper */}
              <div className="relative overflow-hidden rounded-lg bg-gray-50 aspect-[4/3]">
                <Image
                  src="/landing/images/hero-dashboard.png"
                  alt="RhinoKhata Dashboard Preview"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  priority
                  className="object-cover object-top scale-105"
                />
              </div>
            </motion.div>
          </motion.div>

        </div>
      </div>
    </section>
  );
}

