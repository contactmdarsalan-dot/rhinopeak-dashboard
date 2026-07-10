'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { motion, useInView } from 'framer-motion';

const stats = [
  {
    value: '24/7',
    label: 'Dashboard access',
    description:
      'Monitor your business performance anytime, from any device — phone, tablet, or computer.',
  },
  {
    value: '100%',
    label: 'Data accuracy',
    description:
      'RhinoKhata syncs all your data in real-time so your reports and insights are always up to date.',
  },
  {
    value: 'Unlimited',
    label: 'Reports per month',
    description:
      'Generate as many reports as you need with no limits, no restrictions, and no extra fees.',
  },
];

export function ShowcaseSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(sectionRef, { once: true, margin: '-100px' });

  return (
    <section className="max-w-7xl mx-auto px-4 pb-24">
      <motion.div
        ref={sectionRef}
        initial={{ opacity: 0, y: 40 }}
        animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
      >
        <div className="bg-brand-green-500 rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:pr-0 sm:pl-14 sm:py-14 relative overflow-hidden">
          {/* Decorative SVG */}
          <svg
            className="absolute left-6 top-48 opacity-10"
            width="320"
            height="320"
            viewBox="0 0 320 320"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M40 280C40 280 60 180 120 140C180 100 200 40 260 20"
              stroke="white"
              strokeWidth="40"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M80 300C80 300 110 220 160 180C210 140 240 80 280 60"
              stroke="white"
              strokeWidth="24"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M20 240C20 240 80 200 120 220C160 240 200 200 240 160C280 120 300 60 300 40"
              stroke="white"
              strokeWidth="16"
              strokeLinecap="round"
              fill="none"
            />
          </svg>

          {/* Two-column grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 relative z-10">
            {/* Left column — text */}
            <div className="space-y-8 flex flex-col justify-center">
              <h2 className="text-4xl lg:text-5xl xl:text-6xl font-bold text-white leading-tight">
                Effortless business management, built for growth
              </h2>
              <p className="text-white text-lg lg:text-xl opacity-90 max-w-lg">
                RhinoKhata lets you manage your entire business from one
                dashboard. Track sales, monitor inventory, manage customers, and
                generate reports — all without the complexity of traditional
                enterprise software.
              </p>
            </div>

            {/* Right column — image */}
            <div className="bg-brand-green-100/20 rounded-[2rem] sm:rounded-r-none p-4 sm:pr-0">
              <Image
                src="/landing/images/showcase-dashboard.png"
                alt="RhinoKhata Dashboard showcase"
                width={800}
                height={500}
                className="w-full h-auto rounded-2xl sm:rounded-l-3xl sm:rounded-r-none"
              />
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-6 md:mt-10 pt-6 md:pt-10 border-t border-white/10 relative z-10">
            {stats.map((stat) => (
              <div key={stat.label}>
                <h3 className="text-4xl lg:text-5xl font-bold text-brand-orange-500 text-left">
                  {stat.value}
                </h3>
                <h4 className="text-xl lg:text-2xl font-semibold text-white text-left mb-2">
                  {stat.label}
                </h4>
                <p className="text-base text-white/90 text-left">
                  {stat.description}
                </p>
              </div>
            ))}
          </div>

        </div>
      </motion.div>
    </section>
  );
}
