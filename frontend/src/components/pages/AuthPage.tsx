'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { loginWithGoogleInBackend } from '@/lib/api';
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

type PublicMode = 'login' | 'register';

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


interface GoogleSignInButtonProps {
  onSuccess: (idToken: string) => void;
  text?: 'signin_with' | 'signup_with';
}

function GoogleSignInButton({ onSuccess, text = 'signin_with' }: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [gsiReady, setGsiReady] = useState(false);
  const onSuccessRef = useRef(onSuccess);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const apiBase = process.env.NEXT_PUBLIC_API_URL || '/api';
  const redirectUrl = `${apiBase}/auth/google/redirect`;

  const buttonLabel = text === 'signup_with' ? 'Sign up with Google' : 'Sign in with Google';

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  // Optional: Enhance with GSI popup when script loads
  useEffect(() => {
    if (!clientId) return;
    let active = true;

    const initGsi = (): boolean => {
      if (!window.google?.accounts?.id) return false;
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
            type: 'standard', theme: 'outline', size: 'large',
            width: containerRef.current.clientWidth || 396,
            text, shape: 'rectangular',
          });
        }
        return true;
      } catch {
        return false;
      }
    };

    if (initGsi()) {
      setGsiReady(true);
      return () => { active = false; };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.onload = () => { if (active && initGsi()) setGsiReady(true); };
    document.body.appendChild(script);

    return () => { active = false; };
  }, [text, clientId]);

  if (!clientId) {
    return (
      <div className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4 text-center text-sm text-[var(--text-muted)]">
        Google Sign-In is not configured.
      </div>
    );
  }

  return (
    <div className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4 text-center">
      {/* Primary: Redirect-based button — renders instantly, no script dependency */}
      <a
        href={redirectUrl}
        className="inline-flex items-center justify-center gap-2 w-full rounded-xl border border-[var(--border-subtle)] bg-white px-4 py-3 text-sm font-medium text-[#1f2937] hover:bg-gray-50 transition-colors shadow-sm"
      >
        <svg className="h-5 w-5 flex-shrink-0" viewBox="0 0 24 24" fill="none">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
        {buttonLabel}
      </a>

      {/* GSI popup enhancement — shown below redirect link when loaded */}
      {gsiReady && (
        <div className="mt-2">
          <div className="relative flex items-center gap-2 mb-2">
            <span className="flex-1 h-px bg-[var(--border-subtle)]" />
            <span className="text-xs text-[var(--text-muted)]">or use popup</span>
            <span className="flex-1 h-px bg-[var(--border-subtle)]" />
          </div>
          <div ref={containerRef} className="w-full flex justify-center" />
        </div>
      )}
    </div>
  );
}


function LoginFlow() {
  const router = useRouter();
  const copy = usePublicCopy();
  const { completeAuth, markBackendOffline } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const googleError = params.get('google_error');
      if (googleError) {
        const details = params.get('details');
        const detailMsg = details ? `: ${details}` : '';
        if (googleError === 'auth_failed') {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setError(`Google authentication failed${detailMsg}. Please try again.`);
        } else if (googleError === 'invalid_state') {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setError('Google authentication state mismatch. Please try again.');
        } else if (googleError === 'unverified_email') {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setError('Your Google account email is not verified.');
        } else if (googleError === 'inactive_account') {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setError('Your account is inactive.');
        } else if (googleError === 'account_exists_conflict') {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setError('An account with this email already exists.');
        } else {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setError(`Google authentication error: ${googleError}${detailMsg}`);
        }
      }
    }
  }, []);

  const handleGoogleSuccess = async (idToken: string) => {
    setLoading(true);
    setError('');
    try {
      const response = await loginWithGoogleInBackend(idToken);
      completeAuth(response.user, response.session, response.bootstrap, `${copy.login.welcome}, ${response.user.name}.`);
      const biz = response.bootstrap.businesses?.[0];
      const profileComplete = !!(biz?.category && biz.category !== 'General' && biz?.taxId && biz?.phone && biz?.address);
      router.push(profileComplete ? '/dashboard' : '/setup');
    } catch (caught) {
      const nextError = caught instanceof Error ? caught.message : 'Google authentication failed.';
      if (/fetch|network|failed/i.test(nextError)) markBackendOffline(nextError);
      setError(nextError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="rhinopeak-connect-public min-h-screen bg-[var(--surface-page)] text-[var(--text-primary)] flex items-center justify-center" style={{ colorScheme: 'only light' as unknown as React.CSSProperties['colorScheme'] }}>
      <div className="w-full max-w-[420px] px-5 py-12">
        <div className="flex items-center justify-between mb-8">
          <Brand compact copy={copy} />
          <LanguageButton />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-8 shadow-[var(--shadow-soft)] text-center"
        >
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">{copy.login.welcome}</p>
          <h2 className="mt-2 text-3xl font-semibold">{copy.login.title}</h2>
          <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">{copy.login.body}</p>

          <div className="mt-8">
            <GoogleSignInButton
              text="signin_with"
              onSuccess={handleGoogleSuccess}
            />
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] p-4 text-sm text-[var(--danger-text)]">{error}</div>
          )}

          <p className="mt-8 text-center text-sm text-[var(--text-secondary)]">
            {copy.login.newHere}{' '}
            <Link href="/register" className="font-semibold text-[var(--accent)]">{copy.login.createAccount}</Link>
          </p>
        </motion.div>
      </div>
    </main>
  );
}

function RegisterFlow() {
  const router = useRouter();
  const copy = usePublicCopy();
  const { completeAuth, markBackendOffline } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSuccess = async (idToken: string) => {
    setLoading(true);
    setError('');
    try {
      const response = await loginWithGoogleInBackend(idToken);
      completeAuth(response.user, response.session, response.bootstrap, copy.register.successNotice);
      const biz = response.bootstrap.businesses?.[0];
      const profileComplete = !!(biz?.category && biz.category !== 'General' && biz?.taxId && biz?.phone && biz?.address);
      router.push(profileComplete ? '/dashboard' : '/setup');
    } catch (caught) {
      const nextError = caught instanceof Error ? caught.message : 'Google registration failed.';
      if (/fetch|network|failed/i.test(nextError)) markBackendOffline(nextError);
      setError(nextError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="rhinopeak-connect-public min-h-screen bg-[var(--surface-page)] text-[var(--text-primary)] flex items-center justify-center" style={{ colorScheme: 'only light' as unknown as React.CSSProperties['colorScheme'] }}>
      <div className="w-full max-w-[420px] px-5 py-12">
        <div className="flex items-center justify-between mb-8">
          <Brand compact copy={copy} />
          <div className="flex items-center gap-3">
            <LanguageButton />
            <Link href="/login" className="text-sm font-semibold text-[var(--accent)]">{copy.register.login}</Link>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-8 shadow-[var(--shadow-soft)] text-center"
        >
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">{copy.register.kicker}</p>
          <h1 className="mt-3 text-3xl font-semibold">{copy.register.title}</h1>
          <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">{copy.register.body}</p>

          <div className="mt-8">
            <GoogleSignInButton
              text="signup_with"
              onSuccess={handleGoogleSuccess}
            />
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] p-4 text-sm text-[var(--danger-text)]">
              {error}
            </div>
          )}

          <p className="mt-6 text-xs leading-5 text-[var(--text-muted)]">{copy.register.footnote}</p>
        </motion.div>
      </div>
    </main>
  );
}

export function AuthPage({ initialMode = 'login' }: { initialMode?: PublicMode }) {
  if (initialMode === 'register') return <RegisterFlow />;
  return <LoginFlow />;
}
