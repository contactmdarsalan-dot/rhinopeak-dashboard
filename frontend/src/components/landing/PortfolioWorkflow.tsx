'use client';

import { useState } from 'react';

type TabId = 'frontend' | 'backend' | 'database' | 'security' | 'deployment';

interface Step {
  title: string;
  desc: string;
}

const workflowData: Record<TabId, { title: string; desc: string; steps: Step[]; diagram: React.ReactNode }> = {
  frontend: {
    title: 'Frontend Architecture & Client State',
    desc: 'How the user interface renders, manages local state, and communicates with backend services.',
    steps: [
      { title: 'Responsive Layout engine', desc: 'CSS Grid & Flexbox with device-specific optimizations for fast rendering.' },
      { title: 'State management', desc: 'Zustand store orchestrates client-side operations, caching, and real-time syncing.' },
      { title: 'PWA capabilities', desc: 'Service workers handle offline states, caching assets locally for near-instant loads.' },
    ],
    diagram: (
      <svg viewBox="0 0 500 320" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Browser Frame */}
        <rect x="20" y="20" width="460" height="280" rx="12" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />
        <rect x="20" y="20" width="460" height="40" rx="12" fill="#f8fafc" />
        <circle cx="40" cy="40" r="5" fill="#ef4444" />
        <circle cx="55" cy="40" r="5" fill="#f59e0b" />
        <circle cx="70" cy="40" r="5" fill="#10b981" />
        <rect x="95" y="32" width="300" height="16" rx="4" fill="#e2e8f0" />
        
        {/* Layout boxes */}
        <rect x="40" y="80" width="100" height="200" rx="8" fill="rgba(99, 102, 241, 0.05)" stroke="#6366f1" strokeWidth="1.5" strokeDasharray="4 4" />
        <text x="50" y="105" fill="#4f46e5" fontSize="10" fontFamily="monospace" fontWeight="bold">SIDEBAR NAV</text>
        <line x1="50" y1="120" x2="130" y2="120" stroke="#cbd5e1" strokeWidth="1" />
        <line x1="50" y1="140" x2="110" y2="140" stroke="#cbd5e1" strokeWidth="1" />
        
        {/* Main Content Area */}
        <rect x="160" y="80" width="300" height="60" rx="8" fill="rgba(79, 70, 229, 0.08)" stroke="#4f46e5" strokeWidth="1.5" />
        <text x="175" y="105" fill="#0f172a" fontSize="11" fontWeight="700">Analytics Dashboard Summary</text>
        <rect x="175" y="115" width="80" height="12" rx="3" fill="#6366f1" />
        <rect x="265" y="115" width="50" height="12" rx="3" fill="#cbd5e1" />

        {/* Charts & Cards */}
        <rect x="160" y="155" width="140" height="125" rx="8" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
        <text x="175" y="180" fill="#64748b" fontSize="9" fontWeight="bold">SALES METRIC</text>
        <text x="175" y="205" fill="#0f172a" fontSize="16" fontWeight="800">NPR 452,000</text>
        <path d="M175 250 Q 200 220, 225 240 T 275 210" fill="none" stroke="#10b981" strokeWidth="2.5" />

        <rect x="320" y="155" width="140" height="125" rx="8" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
        <text x="335" y="180" fill="#64748b" fontSize="9" fontWeight="bold">REAL-TIME FEEDS</text>
        <rect x="335" y="195" width="110" height="8" rx="2" fill="#f1f5f9" />
        <rect x="335" y="210" width="90" height="8" rx="2" fill="#f1f5f9" />
        <rect x="335" y="225" width="100" height="8" rx="2" fill="#f1f5f9" />
        <circle cx="340" cy="255" r="8" fill="rgba(99,102,241,0.2)" />
        <circle cx="340" cy="255" r="3" fill="#6366f1" />
        <text x="355" y="258" fill="#4f46e5" fontSize="9" fontWeight="bold">Sync Active</text>
      </svg>
    ),
  },
  backend: {
    title: 'Robust Backend & REST Gateway',
    desc: 'The logic engine routing client requests, executing business rules, and managing validation services.',
    steps: [
      { title: 'FastAPI gateway router', desc: 'Translates frontend HTTP requests into structured asynchronous controller calls.' },
      { title: 'Validation middleware', desc: 'Strict request payload validation utilizing Pydantic data schemas.' },
      { title: 'Background queues', desc: 'Asynchronous workers handle PDF generations, report updates, and alert triggers.' },
    ],
    diagram: (
      <svg viewBox="0 0 500 320" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Router Block */}
        <rect x="30" y="110" width="100" height="100" rx="16" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="2" />
        <rect x="55" y="130" width="50" height="6" rx="3" fill="#cbd5e1" />
        <rect x="45" y="145" width="70" height="30" rx="6" fill="rgba(99, 102, 241, 0.1)" stroke="#6366f1" strokeWidth="1.5" />
        <text x="52" y="163" fill="#4f46e5" fontSize="9" fontFamily="monospace" fontWeight="bold">HTTP API</text>
        <text x="48" y="200" fill="#64748b" fontSize="8" fontWeight="bold">GATEWAY ROUTER</text>

        {/* Connection arrow */}
        <path d="M130 160 L180 160" fill="none" stroke="#6366f1" strokeWidth="2" strokeDasharray="4 4" />
        <polygon points="180,160 174,156 174,164" fill="#6366f1" />

        {/* Middleware Controller */}
        <rect x="190" y="60" width="120" height="200" rx="16" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
        <rect x="190" y="60" width="120" height="40" rx="16" fill="#f1f5f9" />
        <text x="212" y="85" fill="#0f172a" fontSize="10" fontWeight="bold">CONTROLLERS</text>
        
        <rect x="205" y="115" width="90" height="28" rx="6" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1" />
        <text x="215" y="132" fill="#475569" fontSize="8" fontWeight="700">Auth Validation</text>

        <rect x="205" y="150" width="90" height="28" rx="6" fill="rgba(16, 185, 129, 0.05)" stroke="#10b981" strokeWidth="1.5" />
        <text x="215" y="167" fill="#10b981" fontSize="8" fontWeight="700">Business Logic</text>

        <rect x="205" y="185" width="90" height="28" rx="6" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1" />
        <text x="215" y="202" fill="#475569" fontSize="8" fontWeight="700">Serializer Out</text>

        {/* Connection arrow */}
        <path d="M310 160 L360 160" fill="none" stroke="#10b981" strokeWidth="2" />
        <polygon points="360,160 354,156 354,164" fill="#10b981" />

        {/* Async Workers */}
        <rect x="370" y="110" width="100" height="100" rx="16" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
        <text x="382" y="132" fill="#0f172a" fontSize="9" fontWeight="bold">TASK WORKERS</text>
        <rect x="382" y="148" width="76" height="18" rx="4" fill="#f1f5f9" />
        <text x="388" y="160" fill="#475569" fontSize="8">PDF Generator</text>
        <rect x="382" y="172" width="76" height="18" rx="4" fill="#f1f5f9" />
        <text x="390" y="184" fill="#475569" fontSize="8">Alert Trigger</text>
      </svg>
    ),
  },
  database: {
    title: 'Highly-Available Database Layer',
    desc: 'Structured database clustering, caching policies, and connection pooling for transaction safety.',
    steps: [
      { title: 'PostgreSQL Relational Storage', desc: 'Enforces ACID compliance, structured schemas, and strict data consistency.' },
      { title: 'Redis Cache Layer', desc: 'Stores hot session parameters and frequent read query results to reduce load.' },
      { title: 'Pool management', desc: 'PgBouncer cluster manages efficient connection recycling to optimize resources.' },
    ],
    diagram: (
      <svg viewBox="0 0 500 320" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* API call box */}
        <rect x="20" y="120" width="80" height="80" rx="12" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="2" />
        <text x="32" y="165" fill="#475569" fontSize="10" fontWeight="bold">API QUERY</text>
        
        {/* Connection lines */}
        <path d="M100 140 L160 100" fill="none" stroke="#6366f1" strokeWidth="1.5" strokeDasharray="3 3" />
        <polygon points="160,100 152,101 156,107" fill="#6366f1" />

        <path d="M100 180 L160 220" fill="none" stroke="#6366f1" strokeWidth="1.5" />
        <polygon points="160,220 156,213 152,219" fill="#6366f1" />

        {/* Redis Cache Box */}
        <rect x="170" y="50" width="120" height="80" rx="14" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
        <rect x="170" y="50" width="120" height="26" rx="14" fill="#fee2e2" />
        <text x="210" y="67" fill="#dc2626" fontSize="9" fontWeight="bold">REDIS CACHE</text>
        <text x="185" y="96" fill="#64748b" fontSize="8">In-Memory Hot Sessions</text>
        <rect x="185" y="105" width="90" height="12" rx="3" fill="#fee2e2" />
        <text x="202" y="114" fill="#dc2626" fontSize="8" fontWeight="bold">CACHE HIT (1ms)</text>

        {/* Database Box */}
        <rect x="170" y="180" width="120" height="90" rx="14" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
        <rect x="170" y="180" width="120" height="26" rx="14" fill="#dcfce7" />
        <text x="210" y="197" fill="#15803d" fontSize="9" fontWeight="bold">POSTGRESQL</text>
        <text x="185" y="225" fill="#64748b" fontSize="8">Structured Transactions</text>
        <rect x="185" y="240" width="90" height="18" rx="4" fill="rgba(16, 185, 129, 0.1)" stroke="#10b981" strokeWidth="1" />
        <text x="202" y="252" fill="#15803d" fontSize="8" fontWeight="bold">ACID Compliant</text>

        {/* Secondary sync */}
        <path d="M290 225 L350 225" fill="none" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="4 4" />
        
        {/* Replica */}
        <rect x="360" y="180" width="110" height="90" rx="14" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5" />
        <rect x="360" y="180" width="110" height="26" rx="14" fill="#f1f5f9" />
        <text x="390" y="197" fill="#475569" fontSize="9" fontWeight="bold">READ REPLICA</text>
        <text x="375" y="225" fill="#64748b" fontSize="8">Read Queries Offload</text>
      </svg>
    ),
  },
  security: {
    title: 'Zero-Trust Security Infrastructure',
    desc: 'Encrypted request endpoints, strict permission scopes, and real-time threat prevention protocols.',
    steps: [
      { title: 'Endpoint Protection', desc: 'Secure CORS, automated SSL/TLS termination, and Cloudflare WAF firewall filters.' },
      { title: 'Scoping & Tokens', desc: 'Stateful JWT authentication with proactive token rotations and strict role-based access.' },
      { title: 'Audit Logging', desc: 'Immutable audit trails log user actions, transactions, and security parameters.' },
    ],
    diagram: (
      <svg viewBox="0 0 500 320" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Shield graphic */}
        <circle cx="250" cy="140" r="70" fill="rgba(99,102,241,0.06)" />
        <path d="M250 90 L290 105 V150 C290 180 250 200 250 200 C250 200 210 180 210 150 V105 L250 90 Z" fill="rgba(99, 102, 241, 0.15)" stroke="#6366f1" strokeWidth="2" />
        <text x="238" y="152" fill="#4f46e5" fontSize="24">🔒</text>

        {/* Security parameters */}
        <rect x="40" y="60" width="120" height="70" rx="12" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
        <text x="52" y="80" fill="#0f172a" fontSize="9" fontWeight="bold">ENCRYPTION LAYER</text>
        <text x="52" y="98" fill="#64748b" fontSize="8">TLS 1.3 End-to-End</text>
        <rect x="52" y="105" width="80" height="12" rx="3" fill="#e0e7ff" />
        <text x="68" y="114" fill="#4f46e5" fontSize="7" fontWeight="bold">AES-256 Enabled</text>

        <rect x="340" y="60" width="120" height="70" rx="12" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
        <text x="352" y="80" fill="#0f172a" fontSize="9" fontWeight="bold">ACCESS CONTROL</text>
        <text x="352" y="98" fill="#64748b" fontSize="8">RBAC Permissions</text>
        <rect x="352" y="105" width="80" height="12" rx="3" fill="#dcfce7" />
        <text x="368" y="114" fill="#15803d" fontSize="7" fontWeight="bold">Strict JWT Scopes</text>

        <rect x="140" y="220" width="220" height="60" rx="12" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5" />
        <text x="155" y="240" fill="#0f172a" fontSize="9" fontWeight="bold">THREAT DEFENSE MONITORING</text>
        <text x="155" y="255" fill="#64748b" fontSize="8">IP rate limits: 100 req/min. Auto WAF blocking active.</text>
      </svg>
    ),
  },
  deployment: {
    title: 'Automated CI/CD & Production Scaling',
    desc: 'Pipeline automation deploying builds securely to cloud orchestration engines.',
    steps: [
      { title: 'GitHub Actions automation', desc: 'Code commits trigger automated testing, lint validation, and dockerization builds.' },
      { title: 'Docker Orchestration', desc: 'Isolated application containers deployed securely using Coolify engine clusters.' },
      { title: 'CDN Edge caching', desc: 'Cloudflare edge servers cache pages and assets globally for optimal loading speeds.' },
    ],
    diagram: (
      <svg viewBox="0 0 500 320" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Pipeline sequence */}
        {/* Step 1: Git */}
        <rect x="30" y="110" width="90" height="90" rx="16" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
        <text x="42" y="132" fill="#0f172a" fontSize="10" fontWeight="bold">1. GIT COMMIT</text>
        <text x="42" y="152" fill="#64748b" fontSize="8">Github repository</text>
        <rect x="42" y="165" width="60" height="14" rx="4" fill="#e0e7ff" />
        <text x="50" y="175" fill="#4f46e5" fontSize="8" fontWeight="bold">Trigger CI</text>

        {/* Link arrow */}
        <line x1="120" y1="155" x2="185" y2="155" stroke="#6366f1" strokeWidth="2" strokeDasharray="3 3" />
        <polygon points="185,155 179,151 179,159" fill="#6366f1" />

        {/* Step 2: Runner */}
        <rect x="195" y="110" width="100" height="90" rx="16" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
        <text x="207" y="132" fill="#0f172a" fontSize="10" fontWeight="bold">2. CI RUNNER</text>
        <text x="207" y="152" fill="#64748b" fontSize="8">Automated tests</text>
        <rect x="207" y="165" width="76" height="14" rx="4" fill="#dcfce7" />
        <text x="215" y="175" fill="#15803d" fontSize="8" fontWeight="bold">Build docker</text>

        {/* Link arrow */}
        <line x1="295" y1="155" x2="360" y2="155" stroke="#10b981" strokeWidth="2" />
        <polygon points="360,155 354,151 354,159" fill="#10b981" />

        {/* Step 3: Deploy */}
        <rect x="370" y="110" width="100" height="90" rx="16" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
        <text x="382" y="132" fill="#0f172a" fontSize="10" fontWeight="bold">3. DEPLOY</text>
        <text x="382" y="152" fill="#64748b" fontSize="8">Cloud target</text>
        <rect x="382" y="165" width="76" height="14" rx="4" fill="#fef3c7" />
        <text x="390" y="175" fill="#d97706" fontSize="8" fontWeight="bold">Coolify Live</text>
      </svg>
    ),
  },
};

export function PortfolioWorkflow() {
  const [activeTab, setActiveTab] = useState<TabId>('frontend');

  const tabs: { id: TabId; label: string }[] = [
    { id: 'frontend', label: 'Frontend' },
    { id: 'backend', label: 'Backend' },
    { id: 'database', label: 'Database' },
    { id: 'security', label: 'Security' },
    { id: 'deployment', label: 'Deployment' },
  ];

  const currentData = workflowData[activeTab];

  return (
    <section
      id="workflow"
      style={{
        padding: '120px 0',
        background: '#ffffff',
        borderTop: '1px solid #e2e8f0',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 24px', position: 'relative', zIndex: 1 }}>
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
            System Architecture
            <span style={{ width: '24px', height: '1.5px', background: '#6366f1', display: 'inline-block' }} />
          </div>
          <h2
            style={{
              fontSize: 'clamp(2rem, 4vw, 3.2rem)',
              fontWeight: '800',
              color: '#0f172a',
              letterSpacing: '-1.5px',
              lineHeight: '1.1',
            }}
          >
            Interactive system workflow
          </h2>
          <p style={{ fontSize: '1rem', color: '#64748b', marginTop: '16px', maxWidth: '520px', margin: '16px auto 0', lineHeight: '1.7' }}>
            Click through our lifecycle modules to inspect the blueprints of how we orchestrate, protect, and launch systems.
          </p>
        </div>

        {/* Tab Buttons */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '60px',
          }}
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: isActive ? '#0f172a' : '#ffffff',
                  border: `1px solid ${isActive ? '#0f172a' : '#cbd5e1'}`,
                  color: isActive ? '#ffffff' : '#475569',
                  padding: '12px 28px',
                  borderRadius: '100px',
                  fontWeight: '700',
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                  boxShadow: isActive ? '0 10px 20px -10px rgba(15,23,42,0.3)' : 'none',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    const el = e.currentTarget as HTMLElement;
                    el.style.borderColor = '#0f172a';
                    el.style.color = '#0f172a';
                    el.style.background = '#f8fafc';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    const el = e.currentTarget as HTMLElement;
                    el.style.borderColor = '#cbd5e1';
                    el.style.color = '#475569';
                    el.style.background = '#ffffff';
                  }
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Display Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.1fr 0.9fr',
            gap: '60px',
            alignItems: 'center',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '28px',
            padding: '52px',
          }}
          className="portfolio-workflow-grid"
        >
          {/* Left Details */}
          <div>
            <h3
              style={{
                fontSize: '1.6rem',
                fontWeight: '800',
                color: '#0f172a',
                marginBottom: '16px',
                lineHeight: '1.2',
              }}
            >
              {currentData.title}
            </h3>
            <p
              style={{
                fontSize: '1rem',
                color: '#475569',
                lineHeight: '1.7',
                marginBottom: '36px',
              }}
            >
              {currentData.desc}
            </p>

            {/* List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {currentData.steps.map((step, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '16px' }}>
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      background: 'rgba(99,102,241,0.08)',
                      border: '1px solid rgba(99,102,241,0.15)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.8rem',
                      fontWeight: '700',
                      color: '#4f46e5',
                      fontFamily: 'monospace',
                      flexShrink: 0,
                    }}
                  >
                    {idx + 1}
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: '#0f172a', marginBottom: '4px' }}>
                      {step.title}
                    </h4>
                    <p style={{ fontSize: '0.85rem', color: '#64748b', lineHeight: '1.5' }}>
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Diagram Display Area */}
          <div
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '20px',
              padding: '24px',
              boxShadow: '0 8px 30px rgba(0,0,0,0.02)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {currentData.diagram}
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .portfolio-workflow-grid {
            grid-template-columns: 1fr !important;
            padding: 32px !important;
            gap: 40px !important;
          }
        }
      `}</style>
    </section>
  );
}
