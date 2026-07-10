'use client';

import { useState } from 'react';

const faqs = [
  {
    question: 'What types of software services do you offer?',
    answer: 'We specialize in custom web application development (Next.js, FastAPI, Python), mobile app engineering (React Native, Flutter), SaaS product design, cloud infrastructure/DevOps implementation, and AI integrations.',
  },
  {
    question: 'How do you structure new custom project engagements?',
    answer: 'Every custom project begins with a discovery session to align on requirements. We design wireframes, write high-fidelity interactive designs in Figma, and build the software using agile, sprint-based iterations.',
  },
  {
    question: 'Where is RhinoKhata based and do you serve international clients?',
    answer: 'We are based in Kathmandu, Nepal. While we build native solutions for local businesses (like our active product RhinoKhata), we also operate as an outsourced engineering partner for startups and companies worldwide.',
  },
  {
    question: 'Can you assist with long-term maintenance and scaling of products?',
    answer: 'Yes, we provide dedicated support, maintenance SLA plans, security patches, system observability/monitoring setup, and scalable infrastructure migration audits.',
  },
];

export function PortfolioFAQ() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const toggleFAQ = (index: number) => {
    setActiveIndex(activeIndex === index ? null : index);
  };

  return (
    <section
      id="faq"
      style={{
        padding: '120px 0',
        background: '#ffffff',
        borderTop: '1px solid #e2e8f0',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '0 24px', position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '60px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.75rem',
              fontWeight: '700',
              color: '#4f46e5',
              textTransform: 'uppercase',
              letterSpacing: '2px',
              marginBottom: '16px',
            }}
          >
            <span style={{ width: '24px', height: '1.5px', background: '#6366f1', display: 'inline-block' }} />
            Frequently Asked Questions
            <span style={{ width: '24px', height: '1.5px', background: '#6366f1', display: 'inline-block' }} />
          </div>
          <h2
            style={{
              fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)',
              fontWeight: '800',
              color: '#0f172a',
              letterSpacing: '-1px',
              lineHeight: '1.2',
            }}
          >
            Have any questions?
          </h2>
        </div>

        {/* FAQs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {faqs.map((faq, i) => {
            const isOpen = activeIndex === i;
            return (
              <div
                key={i}
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: '16px',
                  background: isOpen ? '#f8fafc' : '#ffffff',
                  overflow: 'hidden',
                  transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <button
                  onClick={() => toggleFAQ(i)}
                  style={{
                    width: '100%',
                    padding: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'none',
                    border: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                    outline: 'none',
                  }}
                >
                  <span
                    style={{
                      fontSize: '1rem',
                      fontWeight: '700',
                      color: '#0f172a',
                    }}
                  >
                    {faq.question}
                  </span>
                  <span
                    style={{
                      fontSize: '1.4rem',
                      color: '#4f46e5',
                      transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                      transition: 'transform 0.3s ease',
                      lineHeight: '1',
                      display: 'inline-block',
                      marginLeft: '16px',
                    }}
                  >
                    +
                  </span>
                </button>

                <div
                  style={{
                    maxHeight: isOpen ? '200px' : '0px',
                    opacity: isOpen ? 1 : 0,
                    transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      padding: '0 24px 24px',
                      fontSize: '0.9rem',
                      color: '#475569',
                      lineHeight: '1.75',
                    }}
                  >
                    {faq.answer}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
