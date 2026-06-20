'use client';

import { useState, useCallback, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/lib/store';

const NAV_LINKS = [
  { label: 'Home', href: '#' },
  { label: 'Features', href: '#features' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Contact', href: '#contact' },
] as const;

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const showDashboard = mounted && isAuthenticated;

  const toggleMenu = useCallback(() => {
    setMobileMenuOpen((prev) => !prev);
  }, []);

  const closeMenu = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 xl:top-4 xl:px-4">
      <nav
        className="mx-auto flex h-20 max-w-full items-center justify-between bg-white px-6
          shadow-[0_8px_30px_rgb(0,0,0,0.06)] xl:max-w-[83.75rem] xl:rounded-3xl"
      >
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <Image
            src="/rhinokhata_logo.png"
            alt="RhinoKhata Logo"
            width={160}
            height={40}
            className="h-10 w-auto"
            priority
          />
        </Link>

        {/* Desktop Navigation Links */}
        <ul className="hidden items-center gap-8 lg:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                className="text-base font-medium text-gray-700 transition-colors duration-200 hover:text-brand-green-500"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        {/* Desktop Auth Buttons */}
        <div className="hidden items-center gap-4 lg:flex">
          {showDashboard ? (
            <Link
              href="/dashboard"
              className="inline-flex h-12 items-center rounded-full bg-brand-green-500 px-6 py-3 text-base
                font-semibold text-white transition-colors duration-200 hover:bg-brand-green-600"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="text-base font-medium text-gray-900 transition-colors duration-200 hover:text-brand-green-500"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="inline-flex h-12 items-center rounded-full bg-brand-green-500 px-6 py-3 text-base
                  font-semibold text-white transition-colors duration-200 hover:bg-brand-green-600"
              >
                Start Free Trial
              </Link>
            </>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={toggleMenu}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-700
            transition-colors hover:bg-gray-100 lg:hidden"
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileMenuOpen}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {mobileMenuOpen ? (
              <>
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </>
            ) : (
              <>
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
              </>
            )}
          </svg>
        </button>
      </nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden bg-white shadow-[0_8px_30px_rgb(0,0,0,0.06)]
              xl:mx-4 xl:mt-2 xl:rounded-2xl lg:hidden"
          >
            <div className="flex flex-col gap-2 px-6 py-6">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={closeMenu}
                  className="rounded-lg px-4 py-3 text-base font-medium text-gray-700
                    transition-colors duration-200 hover:bg-gray-50 hover:text-brand-green-500"
                >
                  {link.label}
                </a>
              ))}

              <hr className="my-2 border-gray-100" />

              {showDashboard ? (
                <Link
                  href="/dashboard"
                  onClick={closeMenu}
                  className="mt-1 inline-flex h-12 items-center justify-center rounded-full
                    bg-brand-green-500 px-6 py-3 text-base font-semibold text-white
                    transition-colors duration-200 hover:bg-brand-green-600"
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={closeMenu}
                    className="rounded-lg px-4 py-3 text-base font-medium text-gray-900
                      transition-colors duration-200 hover:bg-gray-50 hover:text-brand-green-500"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={closeMenu}
                    className="mt-1 inline-flex h-12 items-center justify-center rounded-full
                      bg-brand-green-500 px-6 py-3 text-base font-semibold text-white
                      transition-colors duration-200 hover:bg-brand-green-600"
                  >
                    Start Free Trial
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

