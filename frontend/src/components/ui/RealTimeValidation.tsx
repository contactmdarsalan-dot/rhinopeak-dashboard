'use client';
import { useEffect, useState } from 'react';
import { CheckCircle, AlertCircle } from 'lucide-react';
import { sp, fs } from '@/lib/layout';

interface ValidationRule {
  key: string;
  validate: (value: string) => string | null;
  label: string;
}

const VALIDATORS: Record<string, ValidationRule[]> = {
  pan: [
    { key: 'pan', label: 'PAN Format', validate: (v) => /^\d{9}$/.test(v) ? null : 'PAN must be exactly 9 digits' },
  ],
  email: [
    { key: 'email', label: 'Email Format', validate: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : 'Invalid email format' },
  ],
  phone: [
    { key: 'phone', label: 'Phone Format', validate: (v) => /^(\+977)?[9]\d{9}$/.test(v) ? null : 'Invalid Nepal phone number' },
  ],
  invoiceNo: [
    { key: 'invoiceNo', label: 'Invoice No', validate: (v) => v.length >= 3 ? null : 'Invoice number too short' },
  ],
};

export function useFieldValidation(type: string, value: string) {
  const [errors, setErrors] = useState<string[]>([]);
  const [valid, setValid] = useState(false);

  useEffect(() => {
    const rules = VALIDATORS[type];
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!rules) { setErrors([]); setValid(true); return; }
    const errs = rules.map(r => r.validate(value)).filter(Boolean) as string[];
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setErrors(errs);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValid(errs.length === 0);
  }, [type, value]);

  return { errors, valid };
}

export function ValidationIndicator({ type, value }: { type: string; value: string }) {
  const { errors, valid } = useFieldValidation(type, value);

  if (!value) return null;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: sp.xs, marginTop: 2, fontSize: fs.xs }}>
      {valid ? (
        <span style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', gap: sp.xs }}>
          <CheckCircle size={12} /> Valid
        </span>
      ) : (
        <span style={{ color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: sp.xs }}>
          <AlertCircle size={12} /> {errors[0]}
        </span>
      )}
    </div>
  );
}
