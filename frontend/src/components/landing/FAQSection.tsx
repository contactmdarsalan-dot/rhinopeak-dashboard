'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';

const faqItems = [
  {
    question: 'How long does it take to set up RhinoKhata?',
    answer:
      'Not long at all. Most businesses can get started in under 10 minutes. You can connect your data sources, configure your dashboard, and start tracking your metrics straight away. RhinoKhata is built to be simple and straightforward.',
  },
  {
    question: 'Can I import my existing data?',
    answer:
      'Yes! RhinoKhata supports data import from spreadsheets, CSV files, and other common formats. You can also manually enter your existing records. Our team can help you migrate your data so you don\'t have to start from scratch.',
  },
  {
    question: 'Will RhinoKhata send alerts to my team?',
    answer:
      'Yes — RhinoKhata automatically sends notifications for important events like low stock alerts, overdue payments, and sales milestones. You can customize which alerts each team member receives.',
  },
  {
    question: 'Can I use RhinoKhata on my phone?',
    answer:
      'Yes. RhinoKhata works on any device with a web browser — phone, tablet, laptop, or desktop. There\'s nothing to install. Just log in and manage your business wherever you are.',
  },
  {
    question: 'Does RhinoKhata support multiple businesses?',
    answer:
      'Yes, our Pack and Enterprise plans support multiple business locations. Each location gets its own dashboard while you maintain a unified overview across all your operations.',
  },
  {
    question: 'Does RhinoKhata support Nepali Rupee (NPR)?',
    answer:
      'Absolutely. RhinoKhata is built specifically for Nepali businesses. NPR is the default currency, and all reports and invoices are generated in the format you need.',
  },
  {
    question: "What if I'm currently using pen and paper?",
    answer:
      "That's completely fine — many businesses start exactly the same way. RhinoKhata is designed to feel intuitive, not overwhelming. You can transition gradually and start using features like automated reports when you're ready.",
  },
  {
    question: 'Is my data safe and secure?',
    answer:
      'Yes. Your business data is stored securely on the cloud and backed up automatically. RhinoKhata uses modern security practices including encryption to keep your information safe.',
  },
  {
    question: 'Can I generate tax reports?',
    answer:
      "Yes. RhinoKhata can generate financial reports suitable for tax filing, including VAT/PAN reports tailored for Nepal's tax requirements.",
  },
  {
    question: 'I still have questions',
    answer:
      "No problem! Feel free to reach out via our contact form or live chat. We'll get back to you as soon as possible.",
  },
];

const scrollVariants = {
  hidden: { opacity: 0, y: 32 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <>
      {/* Heading */}
      <section className="max-w-7xl mx-auto px-4">
        <motion.div
          variants={scrollVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          <div className="flex justify-center mb-6">
            <span className="inline-flex items-center px-4 py-1.5 rounded-full text-sm font-semibold bg-brand-green-100 text-brand-green-900 border border-brand-green-100/60">
              FAQs
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-950 text-center mb-6 max-w-3xl mx-auto">
            Frequently asked questions
          </h2>
          <p className="text-gray-800 text-lg text-center max-w-3xl mx-auto">
            For any unanswered questions, reach out to us via the{' '}
            <a
              href="/contact"
              className="underline underline-offset-2 hover:text-brand-green-500 transition-colors"
            >
              contact form
            </a>
            . We&apos;ll respond as soon as possible.
          </p>
        </motion.div>
      </section>

      {/* Accordion */}
      <section className="max-w-7xl mx-auto px-4 pb-24 pt-16">
        <motion.div
          variants={scrollVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          className="max-w-5xl mx-auto"
        >
          {faqItems.map((item, index) => {
            const isOpen = openIndex === index;
            const isLast = index === faqItems.length - 1;

            return (
              <div
                key={index}
                className={`${isLast ? '' : 'border-b border-gray-200'} transition-colors duration-200 ${
                  isOpen ? 'bg-brand-green-50/20' : ''
                } rounded-2xl`}
              >
                <button
                  type="button"
                  onClick={() => toggle(index)}
                  className={`flex w-full items-center justify-between py-6 text-left text-lg font-semibold px-6 transition-colors cursor-pointer ${
                    isOpen ? 'text-brand-green-500' : 'text-gray-950 hover:text-brand-green-500'
                  }`}
                  aria-expanded={isOpen}
                >
                  <span>{item.question}</span>
                  <svg
                    className={`h-6 w-6 flex-shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-brand-orange-500' : 'text-gray-400'
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>
                <div
                  className={`grid transition-all duration-200 ${
                    isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="text-gray-700 px-6 pb-6 pt-2 text-lg leading-relaxed">
                      {item.answer}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </motion.div>
      </section>
    </>
  );
}

