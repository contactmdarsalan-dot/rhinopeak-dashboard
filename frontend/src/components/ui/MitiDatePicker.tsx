'use client';
import { useMemo, useCallback } from 'react';
import { controlStyle } from '@/components/ui/Primitives';
import { adToBs, bsToAd, formatBS, getBSMonthName, getDaysInBSMonth } from '@/lib/miti';

interface MitiDatePickerProps {
  value: string;
  onChange: (adDate: string) => void;
  label?: string;
}

export function MitiDatePicker({ value, onChange, label }: MitiDatePickerProps) {
  const currentYear = new Date().getFullYear();

  const bs = useMemo(() => {
    if (!value) return adToBs(new Date().toISOString().slice(0, 10));
    const parts = value.split('-');
    if (parts.length !== 3) return adToBs(new Date().toISOString().slice(0, 10));
    return adToBs(value);
  }, [value]);

  const daysInMonth = useMemo(() => {
    return getDaysInBSMonth(bs.year, bs.month);
  }, [bs.year, bs.month]);

  const monthNames = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => ({
      value: i + 1,
      label: getBSMonthName(i + 1),
    }));
  }, []);

  const yearOptions = useMemo(() => {
    const bsYears = Array.from({ length: 11 }, (_, i) => adToBs(`${currentYear - 5 + i}-01-01`).year);
    const minBs = Math.min(...bsYears);
    const maxBs = Math.max(...bsYears);
    const opts: number[] = [];
    for (let y = minBs; y <= maxBs; y++) opts.push(y);
    return opts;
  }, [currentYear]);

  const dayOptions = useMemo(() => {
    return Array.from({ length: daysInMonth }, (_, i) => i + 1);
  }, [daysInMonth]);

  const handleYearChange = useCallback((year: number) => {
    const maxDay = getDaysInBSMonth(year, bs.month);
    const ad = bsToAd(year, bs.month, Math.min(bs.day, maxDay));
    onChange(ad);
  }, [bs.month, bs.day, onChange]);

  const handleMonthChange = useCallback((month: number) => {
    const maxDay = getDaysInBSMonth(bs.year, month);
    const ad = bsToAd(bs.year, month, Math.min(bs.day, maxDay));
    onChange(ad);
  }, [bs.year, bs.day, onChange]);

  const handleDayChange = useCallback((day: number) => {
    const ad = bsToAd(bs.year, bs.month, day);
    onChange(ad);
  }, [bs.year, bs.month, onChange]);

  const selectStyle = {
    ...controlStyle,
    width: 'auto',
    minWidth: 80,
    cursor: 'pointer',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {label && (
        <span style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
          {label}
        </span>
      )}
      <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
        <select value={bs.year} onChange={e => handleYearChange(Number(e.target.value))} style={selectStyle}>
          {yearOptions.map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        <select value={bs.month} onChange={e => handleMonthChange(Number(e.target.value))} style={{ ...selectStyle, minWidth: 110 }}>
          {monthNames.map(m => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </select>
        <select value={bs.day} onChange={e => handleDayChange(Number(e.target.value))} style={selectStyle}>
          {dayOptions.map(d => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <span style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
          {formatBS(bs)}
        </span>
      </div>
    </div>
  );
}
