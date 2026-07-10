'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

const benefits = [
  {
    iconBg: 'bg-brand-green-500',
    icon: (
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="white"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="4" y="18" width="6" height="10" rx="1" />
        <rect x="13" y="12" width="6" height="16" rx="1" />
        <rect x="22" y="6" width="6" height="22" rx="1" />
      </svg>
    ),
    title: 'Real-time analytics at your fingertips',
    description:
      'See your revenue, sales trends, and key metrics update live. No more waiting for end-of-month reports.',
  },
  {
    iconBg: 'bg-brand-orange-500',
    icon: (
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="white"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M16 3C12.134 3 9 6.134 9 10V14H7C5.895 14 5 14.895 5 16V17.5L16 22L27 17.5V16C27 14.895 26.105 14 25 14H23V10C23 6.134 19.866 3 16 3ZM12 10C12 7.791 13.791 6 16 6C18.209 6 20 7.791 20 10V14H12V10Z" />
        <path d="M5 20L16 25L27 20V26C27 27.105 26.105 28 25 28H7C5.895 28 5 27.105 5 26V20Z" />
      </svg>
    ),
    title: 'Automated alerts you can count on',
    description:
      'Low stock warnings, payment reminders, and sales notifications — all sent automatically.',
  },
  {
    iconBg: 'bg-brand-green-600',
    icon: (
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="white"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="12" cy="10" r="4" />
        <path d="M4 24C4 20.134 7.582 17 12 17C16.418 17 20 20.134 20 24V26H4V24Z" />
        <circle cx="22" cy="12" r="3" />
        <path d="M22 18C25.314 18 28 20.239 28 23V26H22V24C22 21.79 21.22 19.764 19.87 18.208C20.53 18.072 21.25 18 22 18Z" />
      </svg>
    ),
    title: 'Customer data in one simple place',
    description:
      'Purchase history, contact details, preferences — always there when you need them.',
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: 'easeOut' as const },
  },
};

export function BenefitsGrid() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(sectionRef, { once: true, margin: '-100px' });

  return (
    <section className="max-w-7xl mx-auto px-4 pb-24">
      <motion.div
        ref={sectionRef}
        variants={containerVariants}
        initial="hidden"
        animate={isInView ? 'visible' : 'hidden'}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
      >
        {benefits.map((benefit) => (
          <motion.div
            key={benefit.title}
            variants={cardVariants}
            className="bg-white rounded-[2rem] p-8 border border-gray-100/80 shadow-[0_4px_20px_rgba(11,70,53,0.02)] hover:shadow-[0_16px_40px_rgba(11,70,53,0.06)] hover:-translate-y-1.5 transition-all duration-300"
          >
            <div className="flex flex-col items-center text-center space-y-6">
              {/* Icon container */}
              <div
                className={`size-16 rounded-2xl flex items-center justify-center ${benefit.iconBg} shadow-inner`}
              >
                {benefit.icon}
              </div>

              {/* Text container */}
              <div className="space-y-3">
                <h2 className="text-lg md:text-xl font-semibold text-gray-950">
                  {benefit.title}
                </h2>
                <p className="text-base text-gray-800">
                  {benefit.description}
                </p>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
