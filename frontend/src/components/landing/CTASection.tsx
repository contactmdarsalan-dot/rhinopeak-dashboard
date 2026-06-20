'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

export function CTASection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(sectionRef, { once: true, margin: '-100px' });

  return (
    <section className="max-w-7xl mx-auto px-4 translate-y-40 -mt-40 relative z-10">
      <motion.div
        ref={sectionRef}
        initial={{ opacity: 0, y: 60 }}
        animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 60 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        className="max-w-7xl mx-auto p-8 sm:p-14 relative overflow-hidden rounded-[2.5rem] bg-brand-green-500 shadow-2xl shadow-brand-green-900/20"
      >
        {/* Decorative SVG */}
        <svg
          className="absolute -right-32 top-0 h-full scale-125 z-[-1] opacity-25"
          viewBox="0 0 400 400"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M320 40C280 80 200 60 160 120C120 180 180 220 140 280C100 340 160 380 220 360C280 340 300 280 340 240C380 200 400 140 360 100C320 60 360 0 320 40Z"
            fill="white"
            fillOpacity="0.25"
          />
          <path
            d="M280 100C240 140 200 100 180 160C160 220 220 240 200 300C180 360 240 380 280 340C320 300 300 240 320 200C340 160 360 120 320 80C280 40 320 60 280 100Z"
            fill="white"
            fillOpacity="0.15"
          />
          <path
            d="M360 180C340 220 280 200 260 240C240 280 280 320 260 360C240 400 300 400 340 360C380 320 380 260 380 220C380 180 380 140 360 180Z"
            fill="white"
            fillOpacity="0.1"
          />
        </svg>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          {/* Left Column */}
          <div className="space-y-6">
            <div className="bg-brand-orange-500 w-fit rounded-full px-4 py-1.5 rotate-[-15deg] shadow-sm">
              <span className="text-base font-semibold text-white">
                Get Started
              </span>
            </div>

            <h2 className="text-3xl md:text-4xl lg:text-5xl leading-tight font-bold text-white text-left">
              Ready to take control of your business?
            </h2>

            <p className="text-white/90 text-lg max-w-lg text-left">
              RhinoKhata helps you run your business with less stress and more
              control — all from one simple dashboard.
            </p>

            <button
              type="button"
              className="bg-white text-brand-green-900 hover:bg-brand-orange-500 hover:text-white rounded-full h-14 px-8 text-lg inline-flex items-center justify-center font-semibold shadow-md hover:shadow-lg transition-all duration-300 hover:scale-[1.02] cursor-pointer"
            >
              Start my free trial
            </button>
          </div>

          {/* Right Column - spacer for visual balance with the SVG */}
          <div className="hidden lg:block" aria-hidden="true" />
        </div>
      </motion.div>

    </section>
  );
}
