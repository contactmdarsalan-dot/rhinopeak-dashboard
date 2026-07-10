'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import Image from 'next/image';

interface FeatureSectionProps {
  title: string;
  subtitle: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  className?: string;
}

export function FeatureSection({
  title,
  subtitle,
  description,
  imageSrc,
  imageAlt,
  className = '',
}: FeatureSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { once: true, margin: '-100px' });

  return (
    <section
      ref={sectionRef}
      className={`max-w-7xl mx-auto px-4 ${className}`}
    >
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center"
      >
        {/* Column 1 — Image (always left on desktop) */}
        <div className="mx-auto lg:mx-0 pb-0 p-10 rounded-[2rem] bg-[#F8F4F1] border border-gray-100 shadow-[0_4px_24px_rgba(0,0,0,0.01)] hover:shadow-[0_12px_32px_rgba(11,70,53,0.04)] hover:-translate-y-1 transition-all duration-300">
          <Image
            src={imageSrc}
            alt={imageAlt}
            width={640}
            height={480}
            className="w-full h-auto rounded-xl shadow-sm"
          />
        </div>

        {/* Column 2 — Text */}
        <div className="space-y-6">
          <h3 className="text-2xl md:text-3xl font-semibold text-gray-900 leading-tight text-left">
            {title}
          </h3>

          <div className="space-y-4">
            <h4 className="text-xl md:text-2xl leading-tight font-normal text-gray-900 text-left">
              {subtitle}
            </h4>

            <p className="text-base leading-relaxed text-gray-600 text-left">
              {description}
            </p>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
