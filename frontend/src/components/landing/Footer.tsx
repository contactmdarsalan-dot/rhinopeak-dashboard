'use client';

import { FormEvent, useState } from 'react';

interface FooterProps {
  className?: string;
}

export function Footer({ className = '' }: FooterProps) {
  const [email, setEmail] = useState('');

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // TODO: integrate newsletter subscription
  };

  return (
    <footer
      className={`bg-neutral-950 text-white py-12 sm:py-16 md:py-24 ${className}`}
    >
      <div className="max-w-7xl mx-auto px-4">
        {/* Link Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-8 mb-12">
          {/* Column 1-2: Brand */}
          <div className="sm:col-span-2 lg:col-span-2">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xl font-bold text-white" style={{ fontFamily: "'Segoe UI', system-ui, sans-serif", letterSpacing: '-0.5px' }}>
                RhinoKhata
              </span>
            </div>
            <p className="text-base text-gray-400">
              Less admin, more business.
            </p>
          </div>

          {/* Column 3: Quick Links */}
          <div>
            <h3 className="text-base md:text-lg font-semibold text-white mb-4">
              Quick Links
            </h3>
            <nav className="space-y-3">
              <a
                href="#"
                className="block text-gray-400 hover:text-white transition-colors"
              >
                Home
              </a>
              <a
                href="#"
                className="block text-gray-400 hover:text-white transition-colors"
              >
                Features
              </a>
              <a
                href="#"
                className="block text-gray-400 hover:text-white transition-colors"
              >
                Pricing
              </a>
              <a
                href="#"
                className="block text-gray-400 hover:text-white transition-colors"
              >
                Blog
              </a>
            </nav>
          </div>

          {/* Column 4: Company */}
          <div>
            <h3 className="text-base md:text-lg font-semibold text-white mb-4">
              Company
            </h3>
            <nav className="space-y-3">
              <a
                href="#"
                className="block text-gray-400 hover:text-white transition-colors"
              >
                Contact Us
              </a>
              <a
                href="#"
                className="block text-gray-400 hover:text-white transition-colors"
              >
                Privacy Policy
              </a>
              <a
                href="#"
                className="block text-gray-400 hover:text-white transition-colors"
              >
                Terms &amp; Conditions
              </a>
            </nav>
          </div>

          {/* Column 5-6: Newsletter */}
          <div className="lg:col-span-2">
            <h3 className="text-base md:text-lg font-semibold text-white mb-4">
              Stay updated with our latest news and tips!
            </h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="flex items-center bg-white p-3 rounded-full max-w-md focus-within:ring-2 focus-within:ring-purple-400">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="flex-1 px-3 text-gray-900 placeholder-gray-500 focus:outline-none min-w-0"
                  required
                />
                <button
                  type="submit"
                  className="bg-indigo-500 hover:bg-gray-900 text-white px-6 py-2 rounded-full whitespace-nowrap h-12 transition-colors"
                >
                  Subscribe
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 pt-8 mt-16">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <p className="text-base text-gray-400">
              © 2024 RhinoKhata Labs. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
