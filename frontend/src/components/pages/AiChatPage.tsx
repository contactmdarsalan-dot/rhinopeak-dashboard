'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Send, Mic, MicOff, Sparkles, User, Bot, AlertTriangle, ArrowRight, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge, Button, Panel, PanelHeader } from '@/components/ui/Primitives';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { runAssistantCommandInBackend, type AssistantCommandResult } from '@/lib/api';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  commandResult?: AssistantCommandResult;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}
interface SpeechRecognitionResult {
  [index: number]: SpeechRecognitionAlternative;
  length: number;
}
interface SpeechRecognitionResultList {
  [index: number]: SpeechRecognitionResult;
  length: number;
}
interface SpeechRecognitionEvent {
  results: SpeechRecognitionResultList;
}
interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function AiChatPage() {
  const { settings, hydrateFromBackend } = useAppStore();
  const tx = useCallback((value: string) => uiText(settings.language, value), [settings.language]);
  const router = useRouter();
  
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [errorNotice, setErrorNotice] = useState('');
  const [activeCommand, setActiveCommand] = useState<AssistantCommandResult | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Initialize with welcome message
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMessages([
      {
        id: 'welcome',
        sender: 'assistant',
        text: settings.language === 'ne' 
          ? 'नमस्ते! म तपाईंको राइनोखाता AI व्यवसाय सहायक हुँ। तपाईं आफ्नो पसल व्यवस्थापन गर्न अंग्रेजी वा नेपालीमा कमाण्डहरू बोल्न वा टाइप गर्न सक्नुहुन्छ। उदाहरणका लागि:\n\n• "add expense NPR 500 rent paid cash"\n• "record sale Rajesh Milk 15 ltr"\n• "add customer Sita phone 9876543210"'
          : 'Hello! I am your RhinoKhata AI business assistant. You can speak or type commands in English or Nepali to manage your shop. For example:\n\n• "add expense NPR 500 rent paid cash"\n• "record sale Rajesh Milk 15 ltr"\n• "add customer Sita phone 9876543210"',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
    ]);
  }, [settings.language]);

  // Scroll to bottom when messages update
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeCommand]);

  const addMessage = (sender: 'user' | 'assistant', text: string, commandResult?: AssistantCommandResult) => {
    const newMsg: ChatMessage = {
      id: Math.random().toString(36).substring(7),
      sender,
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      commandResult
    };
    setMessages((prev) => [...prev, newMsg]);
  };

  const submitCommand = async (textToSubmit = input, confirm = false) => {
    const cleanInput = textToSubmit.trim();
    if (!cleanInput) return;

    if (!confirm) {
      addMessage('user', cleanInput);
      setInput('');
    }

    setIsWorking(true);
    setErrorNotice('');

    try {
      const response = await runAssistantCommandInBackend({
        transcript: cleanInput,
        language: settings.language,
        confirm,
        overrides: activeCommand?.slots,
        draft: !confirm && activeCommand?.executionStatus === 'Collecting' ? activeCommand : undefined,
      });

      const cmdResult = response.assistantCommand;
      
      // Update active command state
      if (cmdResult.executionStatus === 'Executed') {
        setActiveCommand(null);
      } else {
        setActiveCommand(cmdResult);
      }

      // Add assistant response
      addMessage('assistant', cmdResult.reply, cmdResult);

      if (response.bootstrap) {
        hydrateFromBackend(response.bootstrap);
      }

      // Dynamic redirect on specific intent executions
      if (cmdResult.executionStatus === 'Executed' && ['scan_bill', 'open_dashboard', 'open_analytics'].includes(cmdResult.intent) && cmdResult.route) {
        router.push(cmdResult.route);
      }

    } catch (caught) {
      const msg = caught instanceof Error ? caught.message : 'Assistant failed to process your command.';
      setErrorNotice(msg);
      addMessage('assistant', `Error: ${msg}`);
    } finally {
      setIsWorking(false);
    }
  };

  const startListening = () => {
    if (typeof window === 'undefined') return;
    const WindowSpeechRecognition = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Recognition = WindowSpeechRecognition.SpeechRecognition || WindowSpeechRecognition.webkitSpeechRecognition;
    if (!Recognition) {
      setErrorNotice(tx('Speech recognition is not supported in this browser. Type the command instead.'));
      return;
    }

    const recognition = new Recognition();
    recognition.lang = settings.language === 'ne' ? 'ne-NP' : 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const spoken = Array.from<SpeechRecognitionResult>(event.results)
        .map((res) => res[0]?.transcript ?? '')
        .join(' ')
        .trim();
      
      if (spoken) {
        void submitCommand(spoken, false);
      }
    };

    recognition.onerror = () => {
      setIsListening(false);
      setErrorNotice(tx('Could not hear clearly. Please try again or type the command.'));
    };

    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      void submitCommand();
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: 'welcome',
        sender: 'assistant',
        text: tx('Chat cleared. Ask me a business task to begin.'),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
    ]);
    setActiveCommand(null);
    setErrorNotice('');
  };

  return (
    <div style={{ display: 'grid', gridTemplateRows: '1fr auto', height: 'calc(100vh - 120px)', gap: 16 }}>
      
      {/* Messages area */}
      <Panel style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', padding: 18, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16 }}>
        <PanelHeader 
          title={tx('AI Chat Assistant')} 
          subtitle={tx('Manage your business through natural language')} 
          action={
            <Button variant="ghost" onClick={clearChat} style={{ color: 'var(--text-muted)' }}>
              <Trash2 size={16} />
            </Button>
          }
        />
        
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16, marginTop: 16 }}>
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  display: 'flex',
                  gap: 12,
                  maxWidth: '75%',
                  alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  flexDirection: msg.sender === 'user' ? 'row-reverse' : 'row'
                }}
              >
                {/* Avatar */}
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  background: msg.sender === 'user' ? 'var(--accent)' : 'var(--accent-glow)',
                  color: msg.sender === 'user' ? 'var(--accent-contrast)' : 'var(--accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  {msg.sender === 'user' ? <User size={16} /> : <Bot size={16} />}
                </div>

                {/* Bubble */}
                <div style={{
                  padding: '12px 16px',
                  borderRadius: 16,
                  border: msg.sender === 'user' ? 'none' : '1px solid var(--border-subtle)',
                  background: msg.sender === 'user' ? 'var(--accent)' : 'var(--surface-raised)',
                  color: msg.sender === 'user' ? 'var(--accent-contrast)' : 'var(--text-primary)',
                  fontSize: 13,
                  lineHeight: 1.5,
                  whiteSpace: 'pre-line',
                  boxShadow: 'var(--shadow-soft)'
                }}>
                  {msg.text}
                  <div style={{
                    fontSize: 10,
                    marginTop: 6,
                    textAlign: 'right',
                    color: msg.sender === 'user' ? 'var(--accent-contrast)' : 'var(--text-muted)',
                    opacity: 0.8
                  }}>
                    {msg.timestamp}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Active Command Status Overlay / Widget */}
          {activeCommand && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              style={{
                marginTop: 20,
                alignSelf: 'center',
                width: '100%',
                maxWidth: 480
              }}
            >
              <div style={{
                background: 'color-mix(in srgb, var(--surface-raised) 85%, transparent)',
                backdropFilter: 'blur(12px)',
                borderRadius: 16,
                border: '1px solid var(--accent-cyan)',
                padding: 16,
                boxShadow: '0 8px 32px var(--accent-glow)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 10, marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Sparkles size={16} color="var(--accent)" />
                    <strong style={{ color: 'var(--text-primary)', fontSize: 13 }}>
                      {tx(activeCommand.intent.replace(/_/g, ' ').toUpperCase())}
                    </strong>
                  </div>
                  <Badge tone={activeCommand.warnings.length ? 'warning' : 'info'}>
                    {tx(activeCommand.executionStatus)}
                  </Badge>
                </div>

                <div style={{ display: 'grid', gap: 8, fontSize: 12 }}>
                  {Object.entries(activeCommand.slots).map(([key, value]) => (
                    <div key={key} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dotted var(--border-subtle)', paddingBottom: 4 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{tx(key)}</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{String(value)}</strong>
                    </div>
                  ))}
                </div>

                {activeCommand.warnings.map((warn, i) => (
                  <div key={i} style={{ display: 'flex', gap: 6, color: 'var(--warning)', fontSize: 11, marginTop: 8, alignItems: 'center' }}>
                    <AlertTriangle size={14} />
                    <span>{warn}</span>
                  </div>
                ))}

                {activeCommand.nextSlot && (
                  <div style={{ marginTop: 12, padding: '8px 12px', background: 'var(--bg-primary)', borderRadius: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
                    {tx('Waiting for detail')}: <strong style={{ color: 'var(--accent)' }}>{tx(activeCommand.nextSlot)}</strong>
                  </div>
                )}

                {activeCommand.requiresConfirmation && activeCommand.canExecute && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 14, justifyContent: 'flex-end' }}>
                    <Button 
                      variant="secondary" 
                      onClick={() => setActiveCommand(null)}
                      style={{ fontSize: 12, minHeight: 32 }}
                    >
                      {tx('Cancel')}
                    </Button>
                    <Button 
                      onClick={() => submitCommand(activeCommand.transcript, true)} 
                      disabled={isWorking}
                      style={{ fontSize: 12, minHeight: 32 }}
                    >
                      {tx('Confirm & Execute')} <ArrowRight size={14} style={{ marginLeft: 4 }} />
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
          <div ref={chatEndRef} />
        </div>
      </Panel>

      {/* Input panel */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'center' }}>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%' }}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder={activeCommand?.nextSlot ? `${tx('Provide detail for')} ${tx(activeCommand.nextSlot)}...` : tx('Type a command... (e.g., "Add expense NPR 1000 rent paid cash")')}
            disabled={isWorking}
            style={{
              width: '100%',
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 14,
              padding: '12px 50px 12px 16px',
              fontSize: 13,
              color: 'var(--text-primary)',
              outline: 'none',
              boxShadow: 'var(--shadow-soft)'
            }}
          />
          <button
            onClick={isListening ? stopListening : startListening}
            style={{
              position: 'absolute',
              right: 14,
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: isListening ? 'var(--danger)' : 'var(--text-muted)'
            }}
            title={isListening ? tx('Stop Listening') : tx('Start Speech Dictation')}
          >
            {isListening ? <MicOff size={18} /> : <Mic size={18} />}
          </button>
        </div>
        
        <Button
          onClick={() => submitCommand()}
          disabled={isWorking || !input.trim()}
          style={{
            minHeight: 44,
            width: 44,
            padding: 0,
            borderRadius: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Send size={16} />
        </Button>
      </div>

      {errorNotice && (
        <div style={{ gridColumn: '1 / -1', padding: '10px 14px', borderRadius: 8, background: 'var(--danger-bg)', color: 'var(--danger-text)', fontSize: 12 }}>
          {errorNotice}
        </div>
      )}
    </div>
  );
}
