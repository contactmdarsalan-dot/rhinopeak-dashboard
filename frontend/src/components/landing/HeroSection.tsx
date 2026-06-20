'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';

export function HeroSection() {
  return (
    <section className="w-full bg-white pb-16 pt-40 sm:pb-20 sm:pt-40 lg:pb-24 lg:pt-48">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="mx-auto flex max-w-7xl flex-col items-center px-6 lg:flex-row lg:items-center lg:gap-12"
      >
        {/* Left Column — Copy */}
        <div className="text-center lg:w-[60%] lg:text-left">
          <h1
            className="text-4xl font-bold tracking-[-0.5px] text-gray-950 sm:text-5xl
              md:text-6xl md:tracking-[-1.5px] lg:text-[64px] lg:tracking-[-3px]"
          >
            Stop managing your business with spreadsheets
          </h1>

          <h2 className="mt-4 text-lg text-gray-800 md:text-xl lg:mt-8">
            You shouldn&apos;t have to juggle sales data, inventory counts, and customer records
            across different tools. RhinoKhata organises everything in one dashboard&nbsp;— so you
            can focus on growing your business.
          </h2>

          <div className="mt-8 lg:mt-10">
            <Link
              href="/register"
              className="inline-flex h-14 items-center rounded-full bg-yellow-500 px-8 text-lg
                font-semibold text-black transition-colors duration-200 hover:bg-indigo-400
                hover:text-white"
            >
              Start My Free 14-Day Trial
            </Link>
          </div>

          <p className="mt-4 text-base text-gray-700">No credit card required</p>
        </div>

        {/* Right Column — Hero Image */}
        <div className="mt-8 lg:mt-0 lg:w-[40%]">
          <Image
            src="/landing/images/hero-dashboard.png"
            alt="RhinoKhata Dashboard Preview"
            width={800}
            height={600}
            priority
            className="mx-auto w-auto scale-150 sm:max-h-96 md:max-h-[28rem] lg:max-h-full"
          />
        </div>
      </motion.div>
    </section>
  );
}
