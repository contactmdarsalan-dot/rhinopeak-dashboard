'use client';

import { FormEvent, useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { sp, br, fs } from '@/lib/layout';
import { validateEmail } from '@/lib/utils';
import {
  ArrowRight,
  BarChart3,
  Building2,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Eye,
  EyeOff,
  FileText,
  Languages,
  Lock,
  Mail,
  Package,
  QrCode,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
  UserRound,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { loginWithBackend, registerWithBackend, requestPasswordReset, resetPassword, loginWithGoogleInBackend } from '@/lib/api';
import { languageName } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: { client_id: string; callback: (response: { credential: string }) => void; ux_mode?: string }) => void;
          renderButton: (parent: HTMLElement, options: { type?: string; theme?: string; size?: string; width?: number; text?: string; shape?: string }) => void;
        };
      };
    };
  }
}

type PublicMode = 'landing' | 'login' | 'register';
type AuthMode = 'login' | 'reset';

const PRODUCT_IMAGE = '/rhinopeak-product-dashboard.svg';

const publicCopy = {
  en: {
    brand: 'RhinoKhata',
    subtitle: 'Business Dashboard',
    nav: {
      workflow: 'Workflow',
      platform: 'Platform',
      pricing: 'Pricing',
      login: 'Log in',
      start: 'Start free',
      dashboard: 'Dashboard',
    },
    hero: {
      kicker: 'Built for Nepali businesses',
      title: 'Operate Your Business with Real-time Data',
      lead: 'Track sales, inventory, customers, and staff roles in one clean dashboard.',
      body: 'Ditch the spreadsheets. Start with a real MongoDB workspace, invite your team, and make better daily decisions.',
      primary: 'Start free',
      secondary: 'Log in',
      dashboard: 'Open dashboard',
      alt: 'RhinoKhata product dashboard with sales, inventory, customers, and role controls',
    },
    features: {
      kicker: 'Deep Dive',
      title: 'Experience the dashboard in action',
      tabs: {
        ocr: {
          label: 'AI Bill Scanner',
          title: 'RhinokAI AI Bill Scanning',
          desc: 'Upload any receipt or bill image. Our local vision AI parses line items, vendors, sub-totals, and taxes instantly, adding them to your inventory or accounting records without typing.',
        },
        inventory: {
          label: 'Inventory Control',
          title: 'Real-Time Stock Control',
          desc: 'Manage products, track supplier details, set low-stock thresholds, and view profit margins. Keep your shelves full and cash flow healthy.',
        },
        crm: {
          label: 'Customer CRM',
          title: 'Customer Spend & Loyalty',
          desc: 'Build strong relationships. View total spend, loyalty tiers (Gold, Silver, Bronze), transaction history, and save follow-up notes for each client.',
        },
        roles: {
          label: 'Staff Roles',
          title: 'Granular Role Permissions',
          desc: 'Secure your till and reports. Define custom permissions for cashiers, managers, and accountants so everyone sees exactly what they need.',
        },
      },
    },
    bento: {
      kicker: 'Complete Business Engine',
      title: 'Everything you need to grow your operations',
      items: [
        { title: 'AI OCR Scanner', desc: 'Scan physical paper receipts directly into your digital ledger.' },
        { title: 'FonePay QR', desc: 'Integrated QR payment tracking for swift, contactless settlements.' },
        { title: 'Staff Roles', desc: 'Protect sensitive financials with custom workspace permissions.' },
        { title: 'PDF Invoicing', desc: 'Generate and print professional, tax-compliant PDF invoices instantly.' },
        { title: 'Daily Reports', desc: 'Automated end-of-day analytics showing margins and net sales.' },
        { title: 'Dual Languages', desc: 'Fully localized in English and Nepali for your entire team.' }
      ],
    },
    platform: {
      kicker: 'SaaS ready',
      title: 'One portal for each business. One separate portal for platform admins.',
      body: 'Tenant owners manage their own workspace. The platform owner manages accounts, plans, risk, and super admins from a separate panel.',
      checks: ['Dynamic roles for every workspace', 'English and Nepali public flow', 'MongoDB-backed records and sessions'],
      previewTitle: 'Live workspace',
      previewDate: 'Today',
      online: 'MongoDB online',
      stats: [
        ['8', 'Core modules'],
        ['Live', 'Database'],
        ['Dynamic', 'Roles'],
      ],
      queueTitle: 'Ready actions',
      queue: [
        ['New sale', 'Paid by FonePay'],
        ['Low stock', '12 items need reorder'],
        ['Customer note', 'Follow up tomorrow'],
      ],
    },
    pricing: {
      kicker: 'Pricing',
      title: 'Start free. Upgrade when your team grows.',
      plans: [
        ['Free', 'Rs. 0', 'For a new business owner starting with clean records.', ['100 sales entries monthly', 'Owner account', 'Basic reports', 'Core dashboard']],
        ['Pro', 'Rs. 1,499', 'For teams using sales, stock, reports, and roles every day.', ['Unlimited records', 'Custom team roles', 'Advanced analytics', 'Scheduled reports']],
      ],
      finalTitle: 'Ready to run from real data?',
      finalBody: 'Create your owner account and start adding products, customers, and sales today.',
      finalCta: 'Create workspace',
    },
    faq: {
      kicker: 'Got questions?',
      title: 'Frequently Asked Questions',
      items: [
        { q: 'What is RhinoKhata?', a: 'RhinoKhata is a modern business operating system designed for Nepali merchants. It combines billing, inventory control, customer CRM, staff role management, and AI-powered receipt scanning into one easy-to-use cloud dashboard.' },
        { q: 'How does the AI Bill Scanner work?', a: 'Our RhinokAI engine uses a local vision AI model to scan invoices or receipts. Simply take a photo of any receipt, and the AI automatically extracts the vendor, line items, VAT, and totals, saving you from manual data entry.' },
        { q: 'Is my data secure?', a: 'Yes, your data is stored in isolated, secure MongoDB databases. We take security seriously, ensuring your customer records, inventory costs, and sales numbers are protected and only accessible by authorized users.' },
        { q: 'Can my staff use it on their phones?', a: 'Yes, RhinoKhata is fully mobile-responsive. Cashiers can record sales, and inventory managers can update stock directly from a mobile browser or tablet.' }
      ],
    },
    testimonials: {
      kicker: 'Merchant Stories',
      title: 'Trusted by Nepali business owners',
      items: [
        { quote: 'RhinoKhata helped us get rid of paper registers. The AI scanner uploads invoices in seconds, and I can see our daily profits right on my phone.', author: 'Rajesh Shrestha', role: 'Owner, Shrestha Wholesalers, New Road' },
        { quote: 'Managing a restaurant means constant stock changes. The low-stock alerts save us from running out of ingredients during rush hours.', author: 'Sita Dahal', role: 'Manager, Himalayan Bistro, Jhamsikhel' },
        { quote: 'Custom roles are exactly what we needed. Our cashiers can record sales but cannot modify prices or view overall profit reports.', author: 'Anil Thapa', role: 'Co-founder, Ktm Tech Hub, Lalitpur' }
      ],
    },
    login: {
      sideKicker: 'Operator workspace',
      sideTitle: 'Know what sold, what is low, and who can access each feature.',
      welcome: 'Welcome back',
      resetKicker: 'Secure reset',
      title: 'Log in to your workspace',
      resetTitle: 'Reset your workspace password',
      body: 'Use your workspace email and password to continue.',
      resetBody: 'Request a reset code, then choose a new password.',
      email: 'Email',
      emailPlaceholder: 'owner@company.com',
      password: 'Password',
      newPassword: 'New password',
      passwordPlaceholder: 'Enter password',
      newPasswordPlaceholder: 'New secure password',
      resetCode: 'Reset code',
      resetCodePlaceholder: 'Paste reset code',
      sendCode: 'Send code',
      resetLink: 'Reset password',
      backToLogin: 'Back to login',
      submit: 'Log in',
      resetSubmit: 'Reset password',
      working: 'Working...',
      passwordUpdated: 'Password updated. You can log in now.',
      newHere: 'New to RhinoKhata?',
      createAccount: 'Create an account',
      hidePassword: 'Hide password',
      showPassword: 'Show password',
    },
    register: {
      login: 'Log in',
      kicker: 'Start free',
      title: 'Create your business workspace.',
      body: 'Add the owner account first. Products, customers, roles, billing, and reports are ready after signup.',
      bullets: [
        'Clean MongoDB workspace for your business',
        'Sales, CRM, inventory, reports, and billing included',
        'Create Sales, Inventory, Finance, or custom roles',
      ],
      name: 'Your name',
      namePlaceholder: 'Owner name',
      email: 'Work email',
      emailPlaceholder: 'owner@company.com',
      businessName: 'Business name',
      businessNamePlaceholder: 'Business or branch name',
      password: 'Password',
      passwordPlaceholder: 'At least 8 characters',
      businessType: 'Business type',
      plan: 'Plan',
      free: 'Free',
      proTrial: 'Pro trial',
      recommended: 'Recommended setup',
      recommendedBody: 'Start free, then upgrade from Billing when you need unlimited records, team seats, and scheduled reports.',
      submit: 'Create workspace',
      working: 'Creating workspace...',
      footnote: 'Use RhinoKhata for real business records and customer operations.',
      successNotice: 'Workspace created. Start by adding products, customers, and team roles.',
      types: ['Retail', 'Restaurant', 'Hotel', 'Travel agency', 'Wholesale', 'Services'],
    },
  },
  ne: {
    brand: 'राइनोखाता',
    subtitle: 'व्यवसाय ड्यासबोर्ड',
    nav: {
      workflow: 'कामको तरिका',
      platform: 'प्लेटफर्म',
      pricing: 'मूल्य',
      login: 'लग इन',
      start: 'निःशुल्क सुरु गर्नुहोस्',
      dashboard: 'ड्यासबोर्ड',
    },
    hero: {
      kicker: 'नेपाली व्यवसायका लागि',
      title: 'वास्तविक डाटाबाट व्यवसाय सञ्चालन गर्नुहोस्',
      lead: 'बिक्री, स्टक, ग्राहक र कर्मचारी भूमिका एउटै सफा ड्यासबोर्डमा हेर्नुहोस्।',
      body: 'स्प्रेडसिटहरू हटाउनुहोस्। वास्तविक MongoDB वर्कस्पेसबाट सुरु गर्नुहोस्, आफ्नो टोली थप्नुहोस्, र दैनिक निर्णय लिनुहोस्।',
      primary: 'निःशुल्क सुरु गर्नुहोस्',
      secondary: 'लग इन',
      dashboard: 'ड्यासबोर्ड खोल्नुहोस्',
      alt: 'बिक्री, स्टक, ग्राहक र भूमिका नियन्त्रण भएको राइनोखाता ड्यासबोर्ड',
    },
    features: {
      kicker: 'गहिरो विश्लेषण',
      title: 'ड्यासबोर्ड कसरी काम गर्छ हेर्नुहोस्',
      tabs: {
        ocr: {
          label: 'AI बिल स्क्यानर',
          title: 'RhinokAI AI बिल स्क्यानिङ',
          desc: 'कुनै भी बिल वा रसिदको फोटो अपलोड गर्नुहोस्। हाम्रो लोकल भिजन AI ले सामानको विवरण, पसलको नाम, जम्मा र कर तुरुन्तै निकाल्छ र रेकर्डमा थप्छ।',
        },
        inventory: {
          label: 'स्टक नियन्त्रण',
          title: 'वास्तविक समयको स्टक नियन्त्रण',
          desc: 'प्रडक्ट व्यवस्थापन गर्नुहोस्, सप्लायर विवरण ट्र्याक गर्नुहोस्, कम स्टकको अलर्ट राख्नुहोस्, र नाफा मार्जिन हेर्नुहोस्।',
        },
        crm: {
          label: 'ग्राहक CRM',
          title: 'ग्राहक खर्च र लोयल्टी',
          desc: 'बलियो ग्राहक सम्बन्ध बनाउनुहोस्। ग्राहकको जम्मा खर्च, लोयल्टी टियर (स्वर्ण, रजत, कांस्य), कारोबार इतिहास, र नोटहरू सुरक्षित गर्नुहोस्।',
        },
        roles: {
          label: 'कर्मचारी भूमिका',
          title: 'कर्मचारीको पहुँच नियन्त्रण',
          desc: 'काउन्टर र रिपोर्टहरू सुरक्षित राख्नुहोस्। क्यासियर, म्यानेजर र एकाउन्टेन्टका लागि छुट्टै अनुमति तोक्नुहोस् ताकि सबैले आवश्यक कुरा मात्र देखुन्।',
        },
      },
    },
    bento: {
      kicker: 'पूर्ण व्यावसायिक इन्जिन',
      title: 'व्यवसाय चलाउन चाहिने सबै कुरा',
      items: [
        { title: 'AI OCR स्क्यानर', desc: 'कागजी बिलहरू सिधै डिजिटल लेजरमा स्क्यान गर्नुहोस्।' },
        { title: 'FonePay QR', desc: 'सजिलो डिजिटल भुक्तानीका लागि क्युआर भुक्तानी ट्र्याकिङ।' },
        { title: 'कर्मचारी भूमिका', desc: 'कस्टम वर्कस्पेस अनुमति तोकेर वित्तीय सुरक्षा बढाउनुहोस्।' },
        { title: 'PDF इनभ्वाइस', desc: 'व्यावसायिक, कर-अनुरूप पीडीएफ इनभ्वाइसहरू तुरुन्तै बनाउनुहोस्।' },
        { title: 'दैनिक रिपोर्ट', desc: 'दैनिक बिक्री, नाफा र मार्जिनको स्वचालित विश्लेषण रिपोर्ट।' },
        { title: 'दुई भाषा', desc: 'तपाईंको सम्पूर्ण टोलीका लागि नेपाली र अंग्रेजीमा उपलब्ध।' }
      ],
    },
    platform: {
      kicker: 'SaaS तयार',
      title: 'हरेक व्यवसायका लागि आफ्नै पोर्टल। प्लेटफर्म एडमिनका लागि छुट्टै पोर्टल।',
      body: 'टेनेन्ट मालिकले आफ्नै वर्कस्पेस चलाउँछन्। प्लेटफर्म मालिकले अकाउन्ट, प्लान, जोखिम र सुपर एडमिन छुट्टै प्यानलबाट चलाउँछन्।',
      checks: ['हरेक वर्कस्पेसमा डायनामिक भूमिका', 'अंग्रेजी र नेपाली सार्वजनिक फ्लो', 'MongoDB मा सुरक्षित रेकर्ड र सेसन'],
      previewTitle: 'लाइभ वर्कस्पेस',
      previewDate: 'आज',
      online: 'MongoDB अनलाइन',
      stats: [
        ['८', 'मुख्य मोड्युल'],
        ['लाइभ', 'डाटाबेस'],
        ['डायनामिक', 'भूमिका'],
      ],
      queueTitle: 'तयार काम',
      queue: [
        ['नयाँ बिक्री', 'FonePay बाट भुक्तानी'],
        ['कम स्टक', '१२ वस्तु फेरि मगाउनु पर्ने'],
        ['ग्राहक नोट', 'भोलि फलोअप'],
      ],
    },
    pricing: {
      kicker: 'मूल्य',
      title: 'निःशुल्क सुरु गर्नुहोस्। टोली बढेपछि अपग्रेड गर्नुहोस्।',
      plans: [
        ['निःशुल्क', 'रु. ०', 'सफा रेकर्डबाट सुरु गर्ने नयाँ व्यवसाय मालिकका लागि।', ['मासिक १०० बिक्री इन्ट्री', 'मालिक अकाउन्ट', 'आधारभूत रिपोर्ट', 'मुख्य ड्यासबोर्ड']],
        ['प्रो', 'रु. १,४९९', 'दैनिक बिक्री, स्टक, रिपोर्ट र भूमिका चलाउने टोलीका लागि।', ['असीमित रेकर्ड', 'कस्टम टोली भूमिका', 'एड्भान्स एनालिटिक्स', 'तालिकाबद्ध रिपोर्ट']],
      ],
      finalTitle: 'वास्तविक डाटाबाट चलाउन तयार हुनुहुन्छ?',
      finalBody: 'आफ्नो मालिक अकाउन्ट बनाउनुहोस् र आजै प्रडक्ट, ग्राहक र बिक्री थप्नुहोस्।',
      finalCta: 'वर्कस्पेस बनाउनुहोस्',
    },
    faq: {
      kicker: 'जिज्ञासाहरू?',
      title: 'बारम्बार सोधिने प्रश्नहरू',
      items: [
        { q: 'राइनोखाता के हो?', a: 'राइनोखाता नेपाली व्यापारीहरूका लागि बनाइएको आधुनिक व्यवसाय प्रणाली हो। यसले बिलिङ, स्टक, ग्राहक व्यवस्थापन, कर्मचारी भूमिका, र AI बिल स्क्यानिङलाई एउटै ड्यासबोर्डमा ल्याउँछ।' },
        { q: 'AI बिल स्क्यानरले कसरी काम गर्ष?', a: 'हाम्रो RhinokAI इन्जिनले लोकल भिजन AI प्रयोग गरेर बिल स्क्यान गर्छ। रसिदको फोटो खिचेपछि यसले सामानको नाम, मूल्य, कर र जम्मा रकम आफैं रेकर्ड गर्छ।' },
        { q: 'के मेरो डाटा सुरक्षित छ?', a: 'हो, तपाईंको डाटा सुरक्षित र छुट्टै MongoDB डाटाबेसमा भण्डारण गरिन्छ। हामी ग्राहक विवरण र बिक्री रेकर्डहरूको पूर्ण सुरक्षा सुनिश्चित गर्छौं।' },
        { q: 'के कर्मचारीले मोबाइलमा प्रयोग गर्न सक्छन्?', a: 'हो, राइनोखाता मोबाइलमा पूर्ण रूपमा चल्छ। क्यासियर वा स्टक म्यानेजरले मोबाइल वा ट्याब्लेटबाटै कारोबार र स्टक अपडेट गर्न सक्छन्।' }
      ],
    },
    testimonials: {
      kicker: 'व्यापारीहरूको अनुभव',
      title: 'नेपाली व्यवसाय मालिकहरूको विश्वास',
      items: [
        { quote: 'राइनोखाताले हाम्रो कागजी खाता हटाउन मद्दत गर्यो। AI स्क्यानरले रसिदहरू सेकेन्डमै अपलोड गर्छ, र म मोबाइलमै दैनिक नाफा हेर्न सक्छु।', author: 'राजेश श्रेष्ठ', role: 'मालिक, श्रेष्ठ होलसेलर्स, न्यूरोड' },
        { quote: 'रेस्टुरेन्ट चलाउँदा स्टक निरन्तर परिवर्तन हुन्छ। कम स्टकको सूचनाले गर्दा भीडभाडको समयमा पनि सामान सकिने चिन्ता हुँदैन।', author: 'सीता दाहाल', role: 'म्यानेजर, हिमालयन बिस्ट्रो, झम्सीखेल' },
        { quote: 'कर्मचारी भूमिका तोक्न मिल्ने फिचर निकै राम्रो छ। हाम्रो क्यासियरले बिक्री राख्न सक्छन् तर नाफा वा रिपोर्ट हेर्न सक्दैनन्।', author: 'अनिल थापा', role: 'सह-संस्थापक, केटीएम टेक हब, ललितपुर' }
      ],
    },
    login: {
      sideKicker: 'अपरेटर वर्कस्पेस',
      sideTitle: 'के बिक्री भयो, के कम छ, र कसले कुन सुविधा चलाउन सक्छ भन्ने तुरुन्त हेर्नुहोस्।',
      welcome: 'फेरि स्वागत छ',
      resetKicker: 'सुरक्षित रिसेट',
      title: 'आफ्नो वर्कस्पेसमा लग इन गर्नुहोस्',
      resetTitle: 'वर्कस्पेस पासवर्ड रिसेट गर्नुहोस्',
      body: 'जारी राख्न आफ्नो वर्कस्पेस इमेल र पासवर्ड प्रयोग गर्नुहोस्।',
      resetBody: 'रिसेट कोड माग्नुहोस्, त्यसपछि नयाँ पासवर्ड राख्नुहोस्।',
      email: 'इमेल',
      emailPlaceholder: 'owner@company.com',
      password: 'पासवर्ड',
      newPassword: 'नयाँ पासवर्ड',
      passwordPlaceholder: 'पासवर्ड लेख्नुहोस्',
      newPasswordPlaceholder: 'नयाँ सुरक्षित पासवर्ड',
      resetCode: 'रिसेट कोड',
      resetCodePlaceholder: 'रिसेट कोड राख्नुहोस्',
      sendCode: 'कोड पठाउनुहोस्',
      resetLink: 'पासवर्ड रिसेट',
      backToLogin: 'लग इनमा फर्कनुहोस्',
      submit: 'लग इन',
      resetSubmit: 'पासवर्ड रिसेट',
      working: 'काम हुँदैछ...',
      passwordUpdated: 'पासवर्ड अपडेट भयो। अब लग इन गर्न सक्नुहुन्छ।',
      newHere: 'राइनोखातामा नयाँ हुनुहुन्छ?',
      createAccount: 'अकाउन्ट बनाउनुहोस्',
      hidePassword: 'पासवर्ड लुकाउनुहोस्',
      showPassword: 'पासवर्ड देखाउनुहोस्',
    },
    register: {
      login: 'लग इन',
      kicker: 'निःशुल्क सुरु',
      title: 'आफ्नो व्यवसाय वर्कस्पेस बनाउनुहोस्।',
      body: 'पहिले मालिक अकाउन्ट थप्नुहोस्। साइनअपपछि प्रडक्ट, ग्राहक, भूमिका, बिलिङ र रिपोर्ट तयार हुन्छ।',
      bullets: [
        'आफ्नो व्यवसायका लागि सफा MongoDB वर्कस्पेस',
        'बिक्री, CRM, स्टक, रिपोर्ट र बिलिङ समावेश',
        'सेल्स, इन्भेन्टरी, फाइनान्स वा कस्टम भूमिका बनाउनुहोस्',
      ],
      name: 'तपाईंको नाम',
      namePlaceholder: 'मालिकको नाम',
      email: 'कामको इमेल',
      emailPlaceholder: 'owner@company.com',
      businessName: 'व्यवसायको नाम',
      businessNamePlaceholder: 'व्यवसाय वा शाखाको नाम',
      password: 'पासवर्ड',
      passwordPlaceholder: 'कम्तीमा ८ अक्षर',
      businessType: 'व्यवसाय प्रकार',
      plan: 'प्लान',
      free: 'निःशुल्क',
      proTrial: 'प्रो ट्रायल',
      recommended: 'सुझाव गरिएको सेटअप',
      recommendedBody: 'निःशुल्क सुरु गर्नुहोस्, पछि असीमित रेकर्ड, टोली सिट र तालिकाबद्ध रिपोर्ट चाहिँदा बिलिङबाट अपग्रेड गर्नुहोस्।',
      submit: 'वर्कस्पेस बनाउनुहोस्',
      working: 'वर्कस्पेस बनाउँदै...',
      footnote: 'राइनोखाता वास्तविक व्यवसाय र ग्राहक रेकर्डका लागि प्रयोग गर्नुहोस्।',
      successNotice: 'वर्कस्पेस बन्यो। अब प्रडक्ट, ग्राहक र टोली भूमिका थप्नुहोस्।',
      types: ['रिटेल', 'रेस्टुरेन्ट', 'होटल', 'ट्राभल एजेन्सी', 'होलसेल', 'सेवा'],
    },
  },
} as const;

type PublicCopy = (typeof publicCopy)[keyof typeof publicCopy];

const productStats = [0, 1, 2] as const;
const businessTypeValues = ['Retail', 'Restaurant', 'Hotel', 'Travel agency', 'Wholesale', 'Services'];

function usePublicCopy() {
  const language = useAppStore((state) => state.settings.language);
  return publicCopy[language] ?? publicCopy.en;
}

function Brand({ compact = false, copy }: { compact?: boolean; copy: PublicCopy }) {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label={`${copy.brand} home`}>
      <img
        src="/rhinokhata_logo.png"
        alt="RhinoKhata Logo"
        style={{ height: compact ? 30 : 36, width: 'auto', objectFit: 'contain' }}
        className="object-contain"
      />
    </Link>
  );
}

function LanguageButton() {
  const { settings, setLanguage } = useAppStore();
  const next = settings.language === 'ne' ? 'en' : 'ne';
  const label = settings.language === 'ne' ? 'EN' : 'NE';
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={() => setLanguage(next)}
      data-label={label}
      aria-label={settings.language === 'ne' ? 'Switch to English' : 'Switch to Nepali'}
      title={languageName(settings.language)}
    >
      {label}
    </Button>
  );
}

function PublicHeader({ copy, isAuthenticated }: { copy: PublicCopy; isAuthenticated: boolean }) {
  return (
    <header className="fixed left-0 right-0 top-0 z-40 border-b border-[var(--border-subtle)] bg-[color-mix(in_oklch,var(--surface-page)_90%,transparent)] backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 lg:px-8">
        <Brand compact copy={copy} />
        <div className="hidden items-center gap-7 text-sm font-medium text-[var(--text-secondary)] md:flex">
          <a href="#workflow">{copy.nav.workflow}</a>
          <a href="#platform">{copy.nav.platform}</a>
          <a href="#pricing">{copy.nav.pricing}</a>
        </div>
        <div className="flex items-center gap-2">
          <LanguageButton />
          {isAuthenticated ? (
            <Link href="/dashboard">
              <Button size="sm">{copy.nav.dashboard}</Button>
            </Link>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">{copy.nav.login}</Button>
              </Link>
              <Link href="/register">
                <Button size="sm">{copy.nav.start}</Button>
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

function LandingFlow() {
  const copy = usePublicCopy();
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const [activeTab, setActiveTab] = useState<'ocr' | 'inventory' | 'crm' | 'roles'>('ocr');
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const tabImages = {
    ocr: '/scan_bill_mockup.png',
    inventory: '/inventory_mockup.png',
    crm: '/crm_mockup.png',
    roles: '/dashboard_mockup.png',
  };

  const bentoIcons = [
    ScanLine,
    QrCode,
    ShieldCheck,
    FileText,
    TrendingUp,
    Languages,
  ];

  return (
    <main className="rhinopeak-connect-public min-h-screen bg-[var(--surface-page)] text-[var(--text-primary)] font-sans selection:bg-[var(--accent)] selection:text-[var(--accent-contrast)]" style={{ colorScheme: 'only light' as unknown as React.CSSProperties['colorScheme'] }}>
      <PublicHeader copy={copy} isAuthenticated={isAuthenticated} />

      {/* Hero Section */}        {/* Announcement Bar */}
        <div className="flex justify-center pt-28 lg:pt-32">
          <div className="inline-flex items-center gap-2 rounded-full border border-[oklch(0.48_0.15_170/.2)] bg-[oklch(0.48_0.15_170/.06)] px-4 py-1.5 text-xs font-medium text-[var(--accent)]">
            <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-bold text-white">NEW</span>
            AI Bill Scanner now in beta &mdash; scan receipts with RhinokAI
            <ArrowRight size={12} className="inline-block" />
          </div>
        </div>

        <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20">
        <div className="absolute top-0 left-1/2 -z-10 h-[500px] w-[90%] -translate-x-1/2 rounded-full bg-gradient-to-b from-[oklch(0.48_0.15_170/.15)] to-transparent blur-[120px]" />
        <div className="absolute top-[20%] left-[20%] -z-10 h-[250px] w-[250px] rounded-full bg-[oklch(0.50_0.12_175/.08)] blur-[80px]" />

        <div className="mx-auto max-w-7xl px-5 text-center lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center"
          >
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[oklch(0.48_0.15_170/.2)] bg-[oklch(0.48_0.15_170/.08)] px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              <Sparkles size={12} /> {copy.hero.kicker}
            </p>
            <h1 className="max-w-4xl text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl lg:text-7xl bg-gradient-to-r from-[var(--accent)] via-[var(--text-primary)] to-[var(--accent-cyan)] bg-clip-text text-transparent">
              {copy.hero.title}
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-[var(--text-secondary)] sm:text-xl leading-relaxed">
              {copy.hero.lead}
            </p>
            <p className="mt-3 max-w-xl text-sm text-[var(--text-muted)] leading-relaxed">
              {copy.hero.body}
            </p>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row justify-center w-full max-w-xs sm:max-w-none">
              {isAuthenticated ? (
                <Link href="/dashboard">
                  <Button size="lg">{copy.hero.dashboard} <ArrowRight size={16} /></Button>
                </Link>
              ) : (
                <>
                  <Link href="/register">
                    <Button size="lg">{copy.hero.primary} <ArrowRight size={16} /></Button>
                  </Link>
                  <Link href="/login">
                    <Button variant="outline" size="lg">{copy.hero.secondary}</Button>
                  </Link>
                </>
              )}
            </div>
          </motion.div>

          {/* Floating UI Mockup Dashboard */}
          <motion.div
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -6 }}
            className="relative mt-16 lg:mt-20"
            style={{ animation: 'float 6s ease-in-out infinite' }}
          >
            <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[oklch(0.48_0.15_170/.1)] via-transparent to-transparent blur-[60px]" />
            <div className="accent-glow rounded-2xl border border-[var(--border)] bg-[var(--bg-secondary)] p-2 shadow-2xl transition duration-500 hover:scale-[1.01] hover:border-[oklch(0.48_0.15_170/.4)]">
              <div className="relative overflow-hidden rounded-xl aspect-[16/10] w-full">
                <Image
                  src="/dashboard_mockup.png"
                  alt="RhinoKhata Dashboard Mockup"
                  fill
                  priority
                  className="object-cover"
                  sizes="(max-w-7xl) 100vw, 1200px"
                />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Sectors Trust Bar */}
      <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-10 px-5 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-[var(--text-muted)] mb-6">
            Designed for Nepali Businesses across sectors
          </p>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-5 text-center text-sm font-semibold text-[var(--text-secondary)]">
            <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] py-3 px-4 transition duration-200 hover:scale-[1.04] hover:border-[var(--accent)] hover:bg-[oklch(0.48_0.15_170/.04)] hover:text-[var(--accent)] cursor-default">
              <Store size={18} /> Retail Stores
            </div>
            <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] py-3 px-4 transition duration-200 hover:scale-[1.04] hover:border-[var(--accent)] hover:bg-[oklch(0.48_0.15_170/.04)] hover:text-[var(--accent)] cursor-default">
              <UtensilsCrossed size={18} /> Restaurants & Cafes
            </div>
            <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] py-3 px-4 transition duration-200 hover:scale-[1.04] hover:border-[var(--accent)] hover:bg-[oklch(0.48_0.15_170/.04)] hover:text-[var(--accent)] cursor-default">
              <Package size={18} /> Wholesale Dist.
            </div>
            <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] py-3 px-4 transition duration-200 hover:scale-[1.04] hover:border-[var(--accent)] hover:bg-[oklch(0.48_0.15_170/.04)] hover:text-[var(--accent)] cursor-default">
              <Wrench size={18} /> Service Providers
            </div>
            <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] py-3 px-4 transition duration-200 hover:scale-[1.04] hover:border-[var(--accent)] hover:bg-[oklch(0.48_0.15_170/.04)] hover:text-[var(--accent)] cursor-default col-span-2 sm:col-span-1">
              <Building2 size={18} /> Hotels & Stays
            </div>
          </div>
        </div>
      </section>

      {/* How It Works - 3 Simple Steps */}
      <section className="px-5 py-24 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <p className="text-sm font-bold uppercase tracking-wider text-[var(--accent)]">How it works</p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-5xl tracking-tight">Get started in three simple steps</h2>
          </div>
          <div className="grid gap-8 md:grid-cols-3 max-w-5xl mx-auto">
            {[
              { num: '01', icon: <ClipboardList size={32} />, title: 'Create your workspace', body: 'Set up your business profile in seconds. Add your business name, type, and invite your team members.' },
              { num: '02', icon: <Camera size={32} />, title: 'Record everything', body: 'Add sales, scan receipts with AI, track inventory, and log customer data from one clean interface.' },
              { num: '03', icon: <BarChart3 size={32} />, title: 'Grow with insights', body: 'Get real-time reports, low-stock alerts, profit margin analytics, and AI-powered business recommendations.' },
            ].map((step) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="relative rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-8 text-center hover:border-[oklch(0.48_0.15_170/.3)] transition duration-300"
              >
                <span className="absolute -top-3 left-6 rounded-full bg-[var(--accent)] px-3 py-0.5 text-xs font-bold text-white">{step.num}</span>
                <div className="mb-6 inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[var(--accent-glow)] text-[var(--accent)]">{step.icon}</div>
                <h3 className="text-lg font-bold mb-3">{step.title}</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{step.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Feature Showcase with mockup swaps */}
      <section id="workflow" className="px-5 py-24 lg:px-8 bg-[var(--surface-muted)]" style={{ scrollMarginTop: '80px' }}>
        <div className="mx-auto max-w-7xl">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <p className="text-sm font-bold uppercase tracking-wider text-[var(--accent)]">{copy.features.kicker}</p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-5xl tracking-tight">{copy.features.title}</h2>
          </div>

          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            {/* Left Column: Tab Selectors and detailed info */}
            <div className="flex flex-col gap-4">
              {(Object.keys(copy.features.tabs) as Array<keyof typeof copy.features.tabs>).map((key) => {
                const tab = copy.features.tabs[key];
                const isActive = activeTab === key;
                return (
                  <button
                    key={key}
                    onClick={() => setActiveTab(key)}
                    className={`text-left rounded-2xl border p-6 transition duration-200 ${
                      isActive
                        ? 'border-[var(--accent)] bg-[var(--surface-raised)] shadow-[var(--shadow-soft)]'
                        : 'border-[var(--border-subtle)] bg-transparent hover:bg-[var(--bg-card-hover)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold">{tab.label}</h3>
                      <span
                        className={`h-2 w-2 rounded-full transition duration-300 ${
                          isActive ? 'bg-[var(--accent)] scale-125' : 'bg-transparent'
                        }`}
                      />
                    </div>
                    {isActive && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        transition={{ duration: 0.3 }}
                        className="mt-3 overflow-hidden"
                      >
                        <h4 className="text-sm font-bold text-[var(--accent)] mb-1">{tab.title}</h4>
                        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{tab.desc}</p>
                      </motion.div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Right Column: Swapping Image Mockups */}
            <div className="relative accent-glow rounded-2xl border border-[var(--border)] bg-[var(--bg-secondary)] p-2 shadow-2xl aspect-[16/10] overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.04 }}
                  transition={{ duration: 0.35, ease: 'easeInOut' }}
                  className="absolute inset-2 overflow-hidden rounded-xl"
                >
                  <Image
                    src={tabImages[activeTab]}
                    alt={copy.features.tabs[activeTab].title}
                    fill
                    className="object-cover"
                    sizes="(max-w-7xl) 100vw, 650px"
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Grid Features Section */}
      <section className="px-5 py-24 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <p className="text-sm font-bold uppercase tracking-wider text-[var(--accent)]">{copy.bento.kicker}</p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-5xl tracking-tight">{copy.bento.title}</h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {copy.bento.items.map((item, index) => {
              const Icon = bentoIcons[index % bentoIcons.length];
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: index * 0.05 }}
                  className="glass card-hover group rounded-2xl border border-[var(--border)] bg-[var(--bg-glass)] p-6 flex flex-col justify-between hover:border-[oklch(0.48_0.15_170/.3)] hover:scale-[1.02]"
                >
                  <div>
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[oklch(0.48_0.15_170/.1)] text-[var(--accent)] mb-6 transition group-hover:scale-110">
                      <Icon size={22} />
                    </div>
                    <h3 className="text-lg font-bold mb-2 text-[var(--text-primary)] group-hover:text-[var(--accent)] transition duration-200">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{item.desc}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live Workspace simulated preview (old SaaS block styled modernly) */}
      <section id="platform" className="border-y border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-5 py-24 lg:px-8" style={{ scrollMarginTop: '80px' }}>
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
            className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] shadow-[var(--shadow-soft)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
              <div>
                <p className="text-sm font-semibold">{copy.platform.previewTitle}</p>
                <p className="text-xs text-[var(--text-muted)]">{copy.platform.previewDate}</p>
              </div>
              <span className="rounded-full bg-[var(--success-bg)] px-3 py-1 text-xs font-semibold text-[var(--success-text)]">{copy.platform.online}</span>
            </div>
            <div className="grid gap-px bg-[var(--border-subtle)] sm:grid-cols-3">
              {productStats.map((index) => (
                <div key={copy.platform.stats[index][1]} className="bg-[var(--surface-raised)] p-5">
                  <p className="text-2xl font-semibold">{copy.platform.stats[index][0]}</p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">{copy.platform.stats[index][1]}</p>
                </div>
              ))}
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{copy.platform.queueTitle}</h3>
                <BarChart3 size={18} className="text-[var(--accent)]" />
              </div>
              <div className="mt-5 space-y-3">
                {copy.platform.queue.map(([item, detail], index) => (
                  <div key={item} className="flex items-center justify-between rounded-lg bg-[var(--surface-muted)] px-4 py-3">
                    <div>
                      <p className="text-sm font-medium">{item}</p>
                      <p className="text-xs text-[var(--text-muted)]">{detail}</p>
                    </div>
                    <CheckCircle2 size={16} className={index === 1 ? 'text-[var(--warning-text)]' : 'text-[var(--success-text)]'} />
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">{copy.platform.kicker}</p>
            <h2 className="mt-4 text-4xl font-semibold sm:text-5xl">
              {copy.platform.title}
            </h2>
            <p className="mt-5 leading-7 text-[var(--text-secondary)]">
              {copy.platform.body}
            </p>
            <div className="mt-8 space-y-4">
              {copy.platform.checks.map((item) => (
                <div key={item} className="flex items-center gap-3 text-sm font-medium">
                  <CheckCircle2 size={17} className="text-[var(--success-text)]" />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials section */}
      <section className="px-5 py-24 lg:px-8 bg-[var(--surface-muted)]">
        <div className="mx-auto max-w-7xl">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <p className="text-sm font-bold uppercase tracking-wider text-[var(--accent)]">{copy.testimonials.kicker}</p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-5xl tracking-tight">{copy.testimonials.title}</h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {copy.testimonials.items.map((item, ti) => (
              <motion.div
                key={item.author}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: ti * 0.1 }}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6 shadow-sm flex flex-col justify-between hover:border-[var(--accent)] hover:shadow-md transition duration-200"
              >
                <div>
                  <div className="flex gap-0.5 mb-4">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <svg key={star} className="w-4 h-4 text-[var(--warning)] fill-[var(--warning)]" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] italic leading-relaxed">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
                  <p className="text-sm font-bold">{item.author}</p>
                  <p className="text-xs text-[var(--text-muted)]">{item.role}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Secondary CTA */}
      <section className="px-5 py-20 lg:px-8 bg-[var(--surface-page)]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-4xl text-center"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[oklch(0.48_0.15_170/.1)] text-[var(--accent)] mb-8">
            <Sparkles size={28} />
          </div>
          <h2 className="text-3xl font-extrabold sm:text-5xl tracking-tight mb-4">
            Ready to transform your business operations?
          </h2>
          <p className="text-lg text-[var(--text-secondary)] max-w-2xl mx-auto mb-8">
            Join hundreds of Nepali businesses already using RhinoKhata to manage sales, inventory, and team roles from one dashboard.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-8 py-3.5 text-sm font-bold text-white transition duration-200 hover:bg-[var(--accent-strong)] hover:scale-[1.02] shadow-lg shadow-[oklch(0.48_0.15_170/.25)]">
              {isAuthenticated ? copy.hero.dashboard : 'Start free today'} <ArrowRight size={16} />
            </Link>
            <Link href="/login" className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] px-8 py-3.5 text-sm font-bold text-[var(--text-primary)] transition duration-200 hover:bg-[var(--bg-card-hover)] hover:scale-[1.02]">
              {copy.hero.secondary}
            </Link>
          </div>
          <p className="mt-6 text-sm text-[var(--text-muted)]">
            No credit card required &middot; Free tier includes 100 sales entries per month
          </p>
        </motion.div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="px-5 py-24 lg:px-8" style={{ scrollMarginTop: '80px' }}>
        <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <div className="text-center max-w-3xl mx-auto mb-16">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">{copy.pricing.kicker}</p>
            <h2 className="mt-4 text-4xl font-semibold sm:text-5xl">{copy.pricing.title}</h2>
          </div>
        </motion.div>
        <div className="grid gap-8 lg:grid-cols-2 max-w-4xl mx-auto">
            {copy.pricing.plans.map(([name, price, detail, features]) => {
              const isPro = name.includes('Pro') || name.includes('प्रो');
              return (
                <div
                  key={name}
                  className={`rounded-2xl border p-8 flex flex-col justify-between shadow-[var(--shadow-soft)] transition duration-300 hover:scale-[1.01] ${
                    isPro
                      ? 'border-[var(--accent)] bg-[oklch(0.48_0.15_170/.03)] relative'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-raised)]'
                  }`}
                >
                  {isPro && (
                    <span className="absolute -top-3.5 right-6 rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-semibold text-[var(--accent-contrast)]">
                      Popular
                    </span>
                  )}
                  <div>
                    <h3 className="text-xl font-bold">{name}</h3>
                    <p className="mt-2 text-sm text-[var(--text-secondary)]">{detail}</p>
                    <p className="mt-5 text-4xl font-extrabold text-[var(--text-primary)]">
                      {price}
                      <span className="text-sm font-semibold text-[var(--text-muted)]">/month</span>
                    </p>
                    <div className="mt-8 space-y-4">
                      {features.map((feature) => (
                        <div key={feature} className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
                          <CheckCircle2 size={16} className="text-[var(--success-text)] flex-shrink-0" />
                          {feature}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-16 flex flex-col items-start justify-between gap-6 rounded-2xl bg-[var(--text-primary)] p-8 text-[var(--surface-page)] sm:flex-row sm:items-center max-w-4xl mx-auto shadow-xl">
            <div>
              <h2 className="text-2xl font-bold">{copy.pricing.finalTitle}</h2>
              <p className="mt-2 text-sm text-[oklch(92%_0.01_230/.72)]">{copy.pricing.finalBody}</p>
            </div>
            <Link href={isAuthenticated ? '/dashboard' : '/register'} className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-warm)] px-6 py-3.5 text-sm font-bold text-[var(--text-primary)] transition duration-200 hover:brightness-95 hover:scale-[1.02]">
              {isAuthenticated ? copy.hero.dashboard : copy.pricing.finalCta} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ Accordion section */}
      <section className="px-5 py-24 lg:px-8 bg-[var(--surface-muted)] border-t border-[var(--border-subtle)]">
        <div className="mx-auto max-w-3xl">
          <div className="text-center mb-16">
            <p className="text-sm font-bold uppercase tracking-wider text-[var(--accent)]">{copy.faq.kicker}</p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl tracking-tight">{copy.faq.title}</h2>
          </div>

          <div className="space-y-4">
            {copy.faq.items.map((item, index) => {
              const isOpen = activeFaq === index;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] overflow-hidden transition"
                >
                  <button
                    onClick={() => setActiveFaq(isOpen ? null : index)}
                    className="flex w-full items-center justify-between p-6 text-left"
                  >
                    <span className="text-base font-bold pr-4">{item.q}</span>
                    {isOpen ? (
                      <ChevronUp size={18} className="text-[var(--accent)] flex-shrink-0" />
                    ) : (
                      <ChevronDown size={18} className="text-[var(--text-muted)] flex-shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="border-t border-[var(--border-subtle)] p-6 bg-[oklch(0.48_0.15_170/.01)]">
                      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{item.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-12 px-5 lg:px-8">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-6">
          <Brand compact copy={copy} />
          <p className="text-xs text-[var(--text-muted)] text-center sm:text-right">
            &copy; {new Date().getFullYear()} {copy.brand}. All rights reserved. Designed for local enterprise.
          </p>
        </div>
      </footer>
    </main>
  );
}


interface GoogleSignInButtonProps {
  onSuccess: (idToken: string) => void;
  onError: (error: string) => void;
  text?: 'signin_with' | 'signup_with';
}

function GoogleSignInButton({ onSuccess, onError, text = 'signin_with' }: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scriptFailed, setScriptFailed] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
  }, [onSuccess, onError]);

  useEffect(() => {
    if (!clientId) return;

    let active = true;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const initGoogle = () => {
      if (!window.google) return;

      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          ux_mode: 'popup',
          callback: (response: { credential: string }) => {
            if (active && response.credential) {
              onSuccessRef.current(response.credential);
            }
          },
        });

        if (containerRef.current) {
          window.google.accounts.id.renderButton(containerRef.current, {
            type: 'standard',
            theme: 'outline',
            size: 'large',
            width: containerRef.current.clientWidth || 396,
            text: text,
            shape: 'rectangular',
          });
        }
      } catch (err) {
        console.error('Google Auth Init Error:', err);
        setScriptFailed(true);
        onErrorRef.current(err instanceof Error ? err.message : 'Google script failed to initialize');
      }
    };

    if (window.google) {
      initGoogle();
      return;
    }

    const existingScript = document.getElementById('google-gsi-script');
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = 'google-gsi-script';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        if (active && window.google) {
          if (timeoutId) clearTimeout(timeoutId);
          initGoogle();
        }
      };
      script.onerror = () => {
        if (active) {
          setScriptFailed(true);
          onErrorRef.current('Google Sign-In script could not be loaded. It may be blocked by an ad blocker, browser extension, or Content Security Policy.');
        }
      };
      document.body.appendChild(script);
    }

    timeoutId = setTimeout(() => {
      if (active && !window.google) {
        setScriptFailed(true);
        onErrorRef.current('Google Sign-In did not load in time. Ensure accounts.google.com is accessible and not blocked.');
      }
    }, 15000);

    return () => {
      active = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [text, retryKey, clientId]);

  const handleRetry = () => {
    const existingScript = document.getElementById('google-gsi-script');
    if (existingScript) existingScript.remove();
    setScriptFailed(false);
    setRetryKey((k) => k + 1);
  };

  if (scriptFailed) {
    return (
      <div className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4 text-center">
        <p className="text-sm text-[var(--text-muted)]">
          Sign in with Google is unavailable. It may be blocked by an ad blocker or browser privacy settings.
        </p>
        <button
          onClick={handleRetry}
          className="mt-3 text-xs font-semibold text-[var(--accent)] hover:underline"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!clientId) {
    return (
      <div className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4 text-center text-sm text-[var(--text-muted)]">
        Google Sign-In is not configured.
      </div>
    );
  }

  return <div ref={containerRef} className="w-full min-h-[44px] flex justify-center mt-4" />;
}


function LoginFlow() {
  const router = useRouter();
  const copy = usePublicCopy();
  const { completeAuth, markBackendOffline } = useAppStore();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const emailError = validateEmail(email);
    if (emailError) { setError(emailError); return; }
    setLoading(true);
    setMessage('');
    setError('');
    try {
      if (mode === 'reset') {
        await resetPassword(email, resetToken, password);
        setMode('login');
        setPassword('');
        setResetToken('');
        setMessage(copy.login.passwordUpdated);
        return;
      }
      const response = await loginWithBackend(email, password);
      completeAuth(response.user, response.session, response.bootstrap, `${copy.login.welcome}, ${response.user.name}.`);
      router.push('/dashboard');
    } catch (caught) {
      const nextError = caught instanceof Error ? caught.message : 'Authentication request failed.';
      if (/fetch|network|failed/i.test(nextError)) markBackendOffline(nextError);
      setError(nextError);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (idToken: string) => {
    setLoading(true);
    setMessage('');
    setError('');
    try {
      const response = await loginWithGoogleInBackend(idToken);
      completeAuth(response.user, response.session, response.bootstrap, `${copy.login.welcome}, ${response.user.name}.`);
      router.push('/dashboard');
    } catch (caught) {
      const nextError = caught instanceof Error ? caught.message : 'Google authentication failed.';
      if (/fetch|network|failed/i.test(nextError)) markBackendOffline(nextError);
      setError(nextError);
    } finally {
      setLoading(false);
    }
  };


  const sendResetToken = async () => {
    const emailError = validateEmail(email);
    if (emailError) { setError(emailError); return; }
    setLoading(true);
    setMessage('');
    setError('');
    try {
      const response = await requestPasswordReset(email);
      setMessage(response.resetToken ? `Reset code generated: ${response.resetToken}` : response.message);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not start password reset.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="rhinopeak-connect-public grid min-h-screen bg-[var(--surface-page)] text-[var(--text-primary)] lg:grid-cols-[1.08fr_0.92fr]" style={{ colorScheme: 'only light' as unknown as React.CSSProperties['colorScheme'] }}>
      <section className="relative hidden overflow-hidden bg-[#071819] lg:block">
        <Image
          src={PRODUCT_IMAGE}
          alt={copy.hero.alt}
          fill
          priority
          unoptimized
          sizes="50vw"
          className="object-cover object-[62%_50%] opacity-82"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,oklch(12%_0.03_190/.36),oklch(12%_0.03_190/.92))]" />
        <div className="absolute bottom-10 left-10 right-10 text-white">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[oklch(86%_0.09_160)]">{copy.login.sideKicker}</p>
          <h1 className="mt-4 max-w-xl text-5xl font-semibold leading-tight">
            {copy.login.sideTitle}
          </h1>
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center bg-[var(--surface-muted)] px-5 py-10 sm:px-8 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="w-full max-w-[460px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-7 shadow-[var(--shadow-soft)] sm:p-8"
        >
          <div className="mb-8 flex items-center justify-between gap-4">
            <Brand copy={copy} />
            <LanguageButton />
          </div>

          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">{mode === 'reset' ? copy.login.resetKicker : copy.login.welcome}</p>
            <h2 className="mt-2 text-3xl font-semibold">{mode === 'reset' ? copy.login.resetTitle : copy.login.title}</h2>
            <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
              {mode === 'reset' ? copy.login.resetBody : copy.login.body}
            </p>
          </div>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">{copy.login.email}</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="input-dark w-full rounded-xl py-3 pl-10 pr-4 text-sm"
                  placeholder={copy.login.emailPlaceholder}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {mode === 'reset' && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-sm font-medium text-[var(--text-secondary)]">{copy.login.resetCode}</label>
                  <Button type="button" variant="link" size="sm" onClick={sendResetToken} disabled={loading || !email.trim()}>
                    {copy.login.sendCode}
                  </Button>
                </div>
                <input
                  value={resetToken}
                  onChange={(event) => setResetToken(event.target.value)}
                  className="input-dark w-full rounded-xl px-4 py-3 text-sm"
                  placeholder={copy.login.resetCodePlaceholder}
                  required
                />
              </div>
            )}

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-medium text-[var(--text-secondary)]">{mode === 'reset' ? copy.login.newPassword : copy.login.password}</label>
                <Button type="button" variant="link" size="sm" onClick={() => setMode(mode === 'reset' ? 'login' : 'reset')}>
                  {mode === 'reset' ? copy.login.backToLogin : copy.login.resetLink}
                </Button>
              </div>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="input-dark w-full rounded-xl py-3 pl-10 pr-11 text-sm"
                  placeholder={mode === 'reset' ? copy.login.newPasswordPlaceholder : copy.login.passwordPlaceholder}
                  autoComplete={mode === 'reset' ? 'new-password' : 'current-password'}
                  minLength={8}
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-1 top-1/2 -translate-y-1/2"
                  aria-label={showPassword ? copy.login.hidePassword : copy.login.showPassword}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </Button>
              </div>
            </div>

            <Button type="submit" disabled={loading} size="lg" className="w-full">
              {loading ? copy.login.working : mode === 'reset' ? <>{copy.login.resetSubmit} <ArrowRight size={16} /></> : <>{copy.login.submit} <ArrowRight size={16} /></>}
            </Button>
          </form>

          {mode === 'login' && (
            <>
              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-[var(--border-subtle)]"></div>
                <span className="flex-shrink mx-4 text-xs text-[var(--text-muted)] uppercase tracking-wider">or</span>
                <div className="flex-grow border-t border-[var(--border-subtle)]"></div>
              </div>
              <GoogleSignInButton
                text="signin_with"
                onSuccess={handleGoogleSuccess}
                onError={(err) => setError(err)}
              />
            </>
          )}

          {(message || error) && (
            <div className={`mt-7 rounded-xl border p-4 text-sm ${error ? 'border-[var(--danger-bg)] bg-[var(--danger-bg)] text-[var(--danger-text)]' : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--text-secondary)]'}`}>
              {error || message}
            </div>
          )}

          <p className="mt-8 text-center text-sm text-[var(--text-secondary)]">
            {copy.login.newHere}{' '}
            <Link href="/register" className="font-semibold text-[var(--accent)]">{copy.login.createAccount}</Link>
          </p>
        </motion.div>
      </section>
    </main>
  );
}

function RegisterFlow() {
  const router = useRouter();
  const copy = usePublicCopy();
  const { completeAuth, markBackendOffline } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    businessName: '',
    businessType: businessTypeValues[0],
    plan: 'free',
  });

  const set = (key: keyof typeof form, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const emailError = validateEmail(form.email);
    if (emailError) { setError(emailError); return; }
    setLoading(true);
    setError('');
    try {
      const response = await registerWithBackend(form.name, form.email, form.password, form.businessName);
      completeAuth(response.user, response.session, response.bootstrap, copy.register.successNotice);
      router.push('/dashboard');
    } catch (caught) {
      const nextError = caught instanceof Error ? caught.message : 'Registration request failed.';
      if (/fetch|network|failed/i.test(nextError)) markBackendOffline(nextError);
      setError(nextError);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (idToken: string) => {
    setLoading(true);
    setError('');
    try {
      const response = await loginWithGoogleInBackend(idToken, form.businessName || undefined);
      completeAuth(response.user, response.session, response.bootstrap, copy.register.successNotice);
      router.push('/dashboard');
    } catch (caught) {
      const nextError = caught instanceof Error ? caught.message : 'Google registration failed.';
      if (/fetch|network|failed/i.test(nextError)) markBackendOffline(nextError);
      setError(nextError);
    } finally {
      setLoading(false);
    }
  };


  return (
    <main className="rhinopeak-connect-public min-h-screen bg-[var(--surface-page)] text-[var(--text-primary)]" style={{ colorScheme: 'only light' as unknown as React.CSSProperties['colorScheme'] }}>
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Brand compact copy={copy} />
        <div className="flex items-center gap-3">
          <LanguageButton />
          <Link href="/login" className="text-sm font-semibold text-[var(--accent)]">{copy.register.login}</Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-start lg:py-20">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">{copy.register.kicker}</p>
          <h1 className="mt-4 text-5xl font-semibold leading-tight">
            {copy.register.title}
          </h1>
          <p className="mt-5 max-w-xl leading-7 text-[var(--text-secondary)]">
            {copy.register.body}
          </p>
          <div className="mt-9 space-y-4">
            {copy.register.bullets.map((item) => (
              <div key={item} className="flex items-center gap-3 text-sm font-medium">
                <CheckCircle2 size={18} className="text-[var(--success-text)]" />
                {item}
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="flex flex-col gap-4"
        >
          <form
            onSubmit={submit}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6 shadow-[var(--shadow-soft)]"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">{copy.register.name}</label>
                <div className="relative">
                  <UserRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input value={form.name} onChange={(event) => set('name', event.target.value)} className="input-dark w-full rounded-xl py-3 pl-10 pr-4 text-sm" placeholder={copy.register.namePlaceholder} required />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">{copy.register.email}</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input type="email" value={form.email} onChange={(event) => set('email', event.target.value)} className="input-dark w-full rounded-xl py-3 pl-10 pr-4 text-sm" placeholder={copy.register.emailPlaceholder} required />
                </div>
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">{copy.register.businessName}</label>
              <div className="relative">
                <Building2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input value={form.businessName} onChange={(event) => set('businessName', event.target.value)} className="input-dark w-full rounded-xl py-3 pl-10 pr-4 text-sm" placeholder={copy.register.businessNamePlaceholder} required />
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">{copy.register.password}</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input type="password" value={form.password} onChange={(event) => set('password', event.target.value)} className="input-dark w-full rounded-xl py-3 pl-10 pr-4 text-sm" placeholder={copy.register.passwordPlaceholder} minLength={8} required />
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="register-business-type" className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">{copy.register.businessType}</label>
                <select id="register-business-type" value={form.businessType} onChange={(event) => set('businessType', event.target.value)} className="input-dark w-full rounded-xl px-3 py-3 text-sm">
                  {businessTypeValues.map((type, index) => <option key={type} value={type}>{copy.register.types[index]}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="register-plan" className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">{copy.register.plan}</label>
                <select id="register-plan" value={form.plan} onChange={(event) => set('plan', event.target.value)} className="input-dark w-full rounded-xl px-3 py-3 text-sm">
                  <option value="free">{copy.register.free}</option>
                  <option value="pro">{copy.register.proTrial}</option>
                </select>
              </div>
            </div>

            <div className="mt-6 rounded-xl bg-[var(--surface-muted)] p-4">
              <p className="text-sm font-semibold">{copy.register.recommended}</p>
              <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
                {copy.register.recommendedBody}
              </p>
            </div>

            {error && (
              <div className="mt-5 rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] p-4 text-sm text-[var(--danger-text)]">
                {error}
              </div>
            )}

            <Button type="submit" disabled={loading} size="lg" className="w-full mt-6">
              {loading ? copy.register.working : <>{copy.register.submit} <ArrowRight size={16} /></>}
            </Button>
          </form>

          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-[var(--border-subtle)]"></div>
            <span className="flex-shrink mx-4 text-xs text-[var(--text-muted)] uppercase tracking-wider">or</span>
            <div className="flex-grow border-t border-[var(--border-subtle)]"></div>
          </div>
          <GoogleSignInButton
            text="signup_with"
            onSuccess={handleGoogleSuccess}
            onError={(err) => setError(err)}
          />

          <p className="text-center text-xs leading-5 text-[var(--text-muted)]">
            {copy.register.footnote}
          </p>
        </motion.div>
      </section>
    </main>
  );
}

export function AuthPage({ initialMode = 'login' }: { initialMode?: PublicMode }) {
  if (initialMode === 'landing') return <LandingFlow />;
  if (initialMode === 'register') return <RegisterFlow />;
  return <LoginFlow />;
}
