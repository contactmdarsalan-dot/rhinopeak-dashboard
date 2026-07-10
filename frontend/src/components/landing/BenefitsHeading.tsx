'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

export function BenefitsHeading() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(sectionRef, { once: true, margin: '-100px' });

  return (
    <section className="max-w-7xl mx-auto px-4 py-16">
      <motion.div
        ref={sectionRef}
        initial={{ opacity: 0, y: 40 }}
        animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        className="flex flex-col items-center"
      >
        {/* Green pill badge */}
        <div className="flex justify-center mb-4">
          <span className="inline-flex items-center px-4 py-1.5 rounded-full text-sm font-semibold bg-brand-green-100 text-brand-green-900 border border-brand-green-100/60">
            Why choose us
          </span>
        </div>

        {/* Heading */}
        <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-950 text-center mb-6 max-w-4xl mx-auto tracking-[-0.5px] md:tracking-[-1.5px] lg:tracking-[-3px]">
          RhinoKhata takes the complexity out of business management
        </h2>

        {/* Subtitle */}
        <p className="text-gray-800 text-lg text-center max-w-3xl mx-auto">
          Run smoother operations, stay organised without the effort, and deliver
          better results — with a system built around how Nepali businesses
          actually work.
        </p>
      </motion.div>
    </section>
  );
}
