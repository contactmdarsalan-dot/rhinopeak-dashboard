'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, Send, Loader2, Lightbulb, TrendingUp, DollarSign, Package, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { advisorChat } from '@/lib/api';
import type { AdvisorChatResult } from '@/lib/api';

const PRESET_QUESTIONS = [
  { text: 'Why is my profit down?', icon: <TrendingUp size={14} /> },
  { text: 'Show unpaid invoices', icon: <DollarSign size={14} /> },
  { text: 'Predict next month sales', icon: <TrendingUp size={14} /> },
  { text: 'Who are my best customers?', icon: <Users size={14} /> },
  { text: 'Which products are low in stock?', icon: <Package size={14} /> },
  { text: 'How can I improve my business?', icon: <Lightbulb size={14} /> },
];

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  dataPoints?: Array<{ label: string; value: string }>;
}

export function AIChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: "Hi! I'm your AI Business Advisor. Ask me anything about your business.",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (text?: string) => {
    const query = (text || input).trim();
    if (!query || loading) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: query }]);
    setLoading(true);

    try {
      const result: AdvisorChatResult = await advisorChat(query);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: result.answer,
          dataPoints: result.dataPoints,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: "Sorry, I couldn't process that request. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Chat bubble button */}
      <button
        onClick={() => setOpen(true)}
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-lg hover:shadow-xl transition-all flex items-center justify-center ${
          open ? 'scale-0 opacity-0' : 'scale-100 opacity-100'
        }`}
        title="Ask AI Business Advisor"
      >
        <MessageCircle size={24} />
      </button>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-6 right-6 z-50 w-[380px] max-w-[calc(100vw-2rem)] h-[520px] max-h-[calc(100vh-6rem)] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center">
                  <MessageCircle size={14} />
                </div>
                <span className="text-sm font-semibold">AI Business Advisor</span>
              </div>
              <button onClick={() => setOpen(false)} className="p-1 rounded-lg hover:bg-white/20 transition-colors">
                <X size={16} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-br-md'
                      : 'bg-white border border-gray-100 rounded-bl-md shadow-sm'
                  }`}>
                    <p className="text-sm leading-relaxed">{msg.content}</p>
                    {msg.dataPoints && msg.dataPoints.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-gray-100 space-y-1">
                        {msg.dataPoints.map((dp, j) => (
                          <div key={j} className="flex items-center justify-between text-[11px]">
                            <span className="text-gray-500">{dp.label}</span>
                            <span className="font-semibold text-gray-800">{dp.value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-gray-100 rounded-xl rounded-bl-md px-3.5 py-3 shadow-sm">
                    <Loader2 size={16} className="animate-spin text-indigo-600" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Preset questions */}
            {messages.length <= 2 && !loading && (
              <div className="px-4 py-2 border-t border-gray-100 bg-white">
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_QUESTIONS.map((q, i) => (
                    <button
                      key={i}
                      onClick={() => handleSend(q.text)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 border border-transparent text-xs text-gray-600 transition-all"
                    >
                      {q.icon}
                      <span className="truncate max-w-[120px]">{q.text}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="p-3 border-t border-gray-100 bg-white">
              <div className="flex items-center gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
                  placeholder="Ask anything about your business..."
                  className="flex-1 text-sm px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 bg-gray-50"
                  disabled={loading}
                />
                <Button
                  size="icon"
                  className="w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex-shrink-0"
                  onClick={() => handleSend()}
                  disabled={loading || !input.trim()}
                >
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
