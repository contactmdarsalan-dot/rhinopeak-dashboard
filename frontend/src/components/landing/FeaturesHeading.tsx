'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

export function FeaturesHeading() {
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { once: true, margin: '-100px' });

  return (
    <section
      ref={sectionRef}
      className="max-w-7xl mx-auto px-4"
    >
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="flex flex-col items-center"
      >
        {/* Green pill badge */}
        <span className="inline-flex items-center px-4 py-1.5 rounded-full text-sm font-semibold bg-brand-green-100 text-brand-green-900 border border-brand-green-100/60 mb-6">
          Features
        </span>

        {/* Main heading */}
        <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-950 text-center mb-6 max-w-3xl mx-auto">
          Everything you need to succeed
        </h2>

        {/* Subtitle */}
        <p className="text-gray-800 text-lg text-center max-w-3xl mx-auto">
          All the tools you need to run your business — in one powerful dashboard.
        </p>
      </motion.div>
    </section>
  );
}
