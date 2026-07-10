'use client';

import { motion } from 'framer-motion';
import { CheckCircle, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  industrySlug: string;
  onNext: () => void;
}

const ITEMS = [
  'Chart of Accounts configured',
  'User roles & permissions ready',
  'Dashboard personalized',
  'Industry modules activated',
  'Local tax rules applied',
];

export function WelcomeReadyStep({ industrySlug: _industrySlug, onNext }: Props) {
  return (
    <div className="py-6 text-center">
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
      >
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-brand-green-100 mb-6">
          <CheckCircle size={40} className="text-brand-green-600" />
        </div>
      </motion.div>

      <motion.h2
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="text-2xl font-bold mb-2"
      >
        Your workspace is ready!
      </motion.h2>

      <motion.p
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="text-[var(--text-secondary)] mb-8"
      >
        <strong>Your workspace</strong> is fully configured and ready to go
      </motion.p>

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="max-w-sm mx-auto space-y-3 text-left mb-8"
      >
        {ITEMS.map((item, i) => (
          <motion.div
            key={item}
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.5 + i * 0.08 }}
            className="flex items-center gap-3 text-sm"
          >
            <CheckCircle size={16} className="text-brand-green-600 flex-shrink-0" />
            <span className="text-[var(--text-secondary)]">{item}</span>
          </motion.div>
        ))}
      </motion.div>

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 1 }}
      >
        <Button onClick={onNext} size="lg" className="px-10">
          Take me to the Dashboard
          <ArrowRight size={18} className="ml-2" />
        </Button>
      </motion.div>
    </div>
  );
}
