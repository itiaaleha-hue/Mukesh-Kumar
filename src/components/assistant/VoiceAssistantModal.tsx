import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowRight,
  ExternalLink,
  Printer,
  Edit3,
  HelpCircle,
  Boxes,
  Truck,
  Wrench,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Minimize2,
  Maximize2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AssistantMessage, AssistantConfirmationProposal, VoiceAssistantResponse } from '../../types/assistant';
import { formatINR } from '../../utils/formatters';

// Type definition for Web Speech Recognition API
interface IWindow extends Window {
  webkitSpeechRecognition?: any;
  SpeechRecognition?: any;
}

export const VoiceAssistantModal: React.FC = () => {
  const {
    isVoiceAssistantOpen,
    setIsVoiceAssistantOpen,
    activeTab,
    executeAssistantAction,
    db,
  } = useApp();

  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      timestamp: new Date().toISOString(),
      text: 'Namaste Sunil ji! Main Arora Laptop Hisar ka Shop Assistant hoon. Aap Hindi, Hinglish, ya English mein voice ya text command de sakte hain. Bataiye, aaj workshop mein kya manage karna hai?',
      speechText: 'Namaste Sunil ji! Main Arora Laptop Hisar ka Shop Assistant hoon. Bataiye, kya sahayata karu?',
      quickActions: [
        { label: 'Outside Technicians', command: 'Bahar kitne laptop gaye hue hain aur kaun overdue hai?' },
        { label: 'Check Stock', command: '512GB SSD aur RAM ka stock aur sale price check karo' },
        { label: 'Today Report', command: 'Aaj ki sales aur workshop performance report batao' },
        { label: 'Print Invoice', command: 'Dr. Meenakshi ka invoice INV-2026-088 print karo' },
        { label: 'Pending Dues', command: 'Kin customers ke payments pending hain?' },
      ],
    },
  ]);

  const [inputQuery, setInputQuery] = useState('');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [language, setLanguage] = useState<'hinglish' | 'hi' | 'en'>('hinglish');
  const [speechAudioEnabled, setSpeechAudioEnabled] = useState(true);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [isSpeechSupported, setIsSpeechSupported] = useState(true);
  const [isExecutingAction, setIsExecutingAction] = useState(false);

  const recognitionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Initialize Speech Recognition once
  useEffect(() => {
    const win = window as unknown as IWindow;
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSpeechSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setPermissionError(null);
      setLiveTranscript('');
    };

    recognition.onresult = (event: any) => {
      let interim = '';
      let final = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }

      const currentText = final || interim;
      setLiveTranscript(currentText);
      setInputQuery(currentText);
    };

    recognition.onerror = (event: any) => {
      console.warn('Speech recognition error event:', event.error);
      setIsListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setPermissionError(
          'Microphone permission blocked. Please click the mic icon in your browser URL bar to allow microphone access, or type your message below.'
        );
      } else if (event.error === 'no-speech') {
        // silent timeout, safe to ignore
      } else {
        setPermissionError(`Voice recognition error (${event.error}). You can type your command below.`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {
          // ignore
        }
      }
    };
  }, []);

  // Set recognition language when selector changes
  useEffect(() => {
    if (recognitionRef.current) {
      if (language === 'hi') {
        recognitionRef.current.lang = 'hi-IN';
      } else if (language === 'en') {
        recognitionRef.current.lang = 'en-IN';
      } else {
        // Hinglish preference - en-IN allows mixed Hindi/English transcription best
        recognitionRef.current.lang = 'en-IN';
      }
    }
  }, [language]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (isVoiceAssistantOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isVoiceAssistantOpen, isThinking]);

  // Voice Output (SpeechSynthesis)
  const speakText = (text: string) => {
    if (!speechAudioEnabled || typeof window === 'undefined' || !window.speechSynthesis) return;

    try {
      window.speechSynthesis.cancel(); // Cancel any ongoing speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;

      // Select Hindi or Indian English voice if available
      const voices = window.speechSynthesis.getVoices();
      const hindiVoice = voices.find((v) => v.lang.includes('hi') || v.name.includes('Hindi'));
      const indianVoice = voices.find((v) => v.lang.includes('en-IN') || v.name.includes('India'));

      if (language === 'hi' && hindiVoice) {
        utterance.voice = hindiVoice;
      } else if (indianVoice) {
        utterance.voice = indianVoice;
      }

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('Speech synthesis playback error:', err);
    }
  };

  const startListening = () => {
    setPermissionError(null);
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in this browser. Please use the text chat input below.');
      return;
    }

    try {
      if (isListening) {
        recognitionRef.current.stop();
        setIsListening(false);
      } else {
        recognitionRef.current.start();
      }
    } catch (err) {
      console.warn('Failed to start speech recognition:', err);
      try {
        recognitionRef.current.abort();
        setTimeout(() => recognitionRef.current.start(), 200);
      } catch (e) {
        // ignore
      }
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // ignore
      }
    }
    setIsListening(false);
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputQuery).trim();
    if (!query) return;

    stopListening();
    setInputQuery('');
    setLiveTranscript('');
    setPermissionError(null);

    // 1. Add user message to state
    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      timestamp: new Date().toISOString(),
      text: query,
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsThinking(true);

    try {
      // 2. Call backend AI voice assistant
      const res = await fetch('/api/voice-assistant/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          conversationHistory: messages.slice(-5).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          currentTab: activeTab,
          language,
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }

      const data: VoiceAssistantResponse = await res.json();

      // 3. Formulate Assistant message
      let proposal: AssistantConfirmationProposal | undefined = undefined;

      if (data.action?.requiresConfirmation) {
        proposal = {
          actionType: data.action.type,
          title: data.action.confirmationTitle || 'Confirmation Required',
          summary: data.action.confirmationSummary || 'Please verify the details below before saving to the database.',
          payload: data.action.payload || {},
          status: 'pending',
        };
      } else if (data.action && data.action.type !== 'NONE') {
        // Automatically execute non-destructive actions (Navigate, Search, Print Invoice)
        executeAssistantAction(data.action);
      }

      const assistantMsg: AssistantMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        timestamp: new Date().toISOString(),
        text: data.speechText || 'Command processed.',
        speechText: data.speechText,
        proposal,
        dataSummary: data.dataSummary,
        quickActions: data.suggestions?.map((s) => ({ label: s, command: s })),
      };

      setMessages((prev) => [...prev, assistantMsg]);

      // Speak answer aloud
      if (data.speechText) {
        speakText(data.speechText);
      }
    } catch (err: any) {
      console.error('Error in handleSendMessage:', err);
      const errorMsg: AssistantMessage = {
        id: `assistant-err-${Date.now()}`,
        role: 'assistant',
        timestamp: new Date().toISOString(),
        text: 'Maaf kijiye, request process karte waqt server error aaya. Please dobara koshish karein.',
        speechText: 'Maaf kijiye, server error aaya.',
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsThinking(false);
    }
  };

  // Confirmation Execution (Requirement 6 & 8)
  const handleConfirmProposal = async (msgId: string, proposal: AssistantConfirmationProposal) => {
    setIsExecutingAction(true);
    try {
      const actionResult = await executeAssistantAction({
        type: proposal.actionType,
        payload: proposal.payload,
      });

      setMessages((prev) =>
        prev.map((m) => {
          if (m.id === msgId && m.proposal) {
            return {
              ...m,
              proposal: {
                ...m.proposal,
                status: 'confirmed',
                resultId: actionResult.id,
                resultMessage: actionResult.message,
              },
            };
          }
          return m;
        })
      );

      const confirmNotice = actionResult.message || 'Action executed successfully in database.';
      speakText(confirmNotice);
    } catch (err: any) {
      alert(`Action failed to execute: ${err.message || err}`);
    } finally {
      setIsExecutingAction(false);
    }
  };

  const handleCancelProposal = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id === msgId && m.proposal) {
          return {
            ...m,
            proposal: {
              ...m.proposal,
              status: 'cancelled',
            },
          };
        }
        return m;
      })
    );
    speakText('Action cancel kar diya gaya hai.');
  };

  const handleClearHistory = () => {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setMessages([
      {
        id: 'welcome-reset',
        role: 'assistant',
        timestamp: new Date().toISOString(),
        text: 'Conversation history clear kar di gayi hai. Bataiye, kya sahayata karu?',
        speechText: 'History cleared.',
        quickActions: [
          { label: 'Outside Technicians', command: 'Bahar kitne laptop gaye hue hain aur kaun overdue hai?' },
          { label: 'Check Stock', command: '512GB SSD aur RAM ka stock check karo' },
          { label: 'Today Report', command: 'Aaj ki sales aur business report batao' },
        ],
      },
    ]);
  };

  if (!isVoiceAssistantOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-300 w-full max-w-3xl overflow-hidden my-auto max-h-[96vh] flex flex-col transition-all">
        {/* Top Header Bar */}
        <div className="px-4 py-3 bg-[#0F172A] text-white flex items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600 text-white font-bold shadow-sm">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5 font-display">
                  <span>Shop Assistant</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 bg-blue-900/80 text-blue-200 border border-blue-700/50 rounded font-normal">
                    AI Voice Copilot
                  </span>
                </h2>
              </div>
              <p className="text-[11px] text-slate-400">
                Arora Laptop Hisar · Hindi / Hinglish / English Voice Control
              </p>
            </div>
          </div>

          {/* Header Controls */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Language Selector */}
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as any)}
              className="bg-slate-800 text-slate-200 border border-slate-700 text-[11px] rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              title="Voice & Language Mode"
            >
              <option value="hinglish">Hinglish (India)</option>
              <option value="hi">हिंदी (Hindi)</option>
              <option value="en">English (India)</option>
            </select>

            {/* TTS Audio Mute/Unmute */}
            <button
              type="button"
              onClick={() => {
                const nextState = !speechAudioEnabled;
                setSpeechAudioEnabled(nextState);
                if (!nextState && window.speechSynthesis) window.speechSynthesis.cancel();
              }}
              className={`p-1.5 rounded transition-colors ${
                speechAudioEnabled
                  ? 'text-emerald-400 hover:bg-slate-800'
                  : 'text-slate-500 hover:bg-slate-800'
              }`}
              title={speechAudioEnabled ? 'Voice output enabled (click to mute)' : 'Voice output muted (click to enable)'}
            >
              {speechAudioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Clear History */}
            <button
              type="button"
              onClick={handleClearHistory}
              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded transition-colors"
              title="Clear conversation history"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            {/* Close Modal */}
            <button
              type="button"
              onClick={() => {
                stopListening();
                if (window.speechSynthesis) window.speechSynthesis.cancel();
                setIsVoiceAssistantOpen(false);
              }}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
              title="Close Shop Assistant"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Live Speech Recognition & Visualizer Zone */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 p-4 text-white border-b border-indigo-950 flex flex-col items-center justify-center text-center relative overflow-hidden">
          {/* Animated sound waves when listening */}
          {isListening && (
            <div className="absolute inset-0 flex items-center justify-center opacity-25 pointer-events-none gap-1">
              <span className="w-1.5 h-12 bg-blue-400 animate-pulse rounded-full" />
              <span className="w-1.5 h-16 bg-blue-300 animate-pulse rounded-full delay-75" />
              <span className="w-1.5 h-8 bg-blue-500 animate-pulse rounded-full delay-150" />
              <span className="w-1.5 h-20 bg-indigo-300 animate-pulse rounded-full delay-100" />
              <span className="w-1.5 h-14 bg-indigo-400 animate-pulse rounded-full delay-200" />
            </div>
          )}

          <div className="relative z-10 flex flex-col items-center max-w-xl w-full">
            {/* Large Center Mic Button */}
            <div className="relative mb-2">
              {isListening && (
                <span className="absolute -inset-2 rounded-full bg-red-500/40 animate-ping pointer-events-none" />
              )}
              <button
                type="button"
                onClick={isListening ? stopListening : startListening}
                className={`relative flex items-center justify-center w-16 h-16 rounded-full shadow-lg transition-transform duration-200 cursor-pointer focus:outline-none ${
                  isListening
                    ? 'bg-red-600 text-white scale-105 ring-4 ring-red-400/50'
                    : 'bg-blue-600 hover:bg-blue-500 text-white hover:scale-105 ring-4 ring-blue-400/30'
                }`}
                title={isListening ? 'Click to stop listening' : 'Click to start speaking'}
              >
                {isListening ? (
                  <MicOff className="w-7 h-7 animate-pulse stroke-[2.3]" />
                ) : (
                  <Mic className="w-7 h-7 stroke-[2.3]" />
                )}
              </button>
            </div>

            {/* Status text */}
            <div className="text-xs font-semibold tracking-wide flex items-center gap-2">
              {isListening ? (
                <span className="flex items-center gap-1.5 text-red-300 font-bold">
                  <span className="w-2 h-2 rounded-full bg-red-400 animate-ping inline-block" />
                  Sun rahe hain... Bolna jari rakhein
                </span>
              ) : isThinking ? (
                <span className="flex items-center gap-1.5 text-amber-300">
                  <Sparkles className="w-3.5 h-3.5 animate-spin" />
                  Shop Assistant soch raha hai...
                </span>
              ) : (
                <span className="text-slate-300">
                  Mic par click karein aur Hindi / Hinglish / English mein bole
                </span>
              )}
            </div>

            {/* Live Transcript Display Box (Requirement 3: Live transcript & corrections) */}
            {(liveTranscript || isListening) && (
              <div className="mt-3 w-full bg-slate-900/90 border border-blue-500/40 rounded-xl p-3 text-left shadow-inner">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase text-blue-300 mb-1">
                  <span className="flex items-center gap-1">
                    <Edit3 className="w-3 h-3" /> Live Transcript (Editable):
                  </span>
                  {isListening && <span className="text-red-400 animate-pulse">● Recording</span>}
                </div>
                <input
                  type="text"
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  placeholder="Aapka bola gaya text yahan dikhega..."
                  className="w-full bg-transparent text-white font-medium text-xs focus:outline-none placeholder-slate-500"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleSendMessage();
                    }
                  }}
                />
                <div className="flex justify-end gap-2 mt-2 pt-1 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      stopListening();
                      setLiveTranscript('');
                      setInputQuery('');
                    }}
                    className="px-2.5 py-1 text-[11px] text-slate-400 hover:text-white rounded hover:bg-slate-800 cursor-pointer"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendMessage()}
                    className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-[11px] rounded-lg flex items-center gap-1 shadow-xs cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    <span>Execute Command</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Permission Denied / Error Banner (Requirement 10) */}
        {permissionError && (
          <div className="mx-4 mt-3 p-3 bg-red-50 border border-red-300 rounded-xl text-xs text-red-900 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <strong className="block font-bold">Microphone Access Notice:</strong>
              <p className="text-[11px] text-red-800 mt-0.5">{permissionError}</p>
            </div>
            <button
              onClick={() => setPermissionError(null)}
              className="text-red-500 hover:text-red-800 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Conversation Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[50vh] min-h-[260px] bg-slate-50 text-xs">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl p-3.5 shadow-xs space-y-2.5 ${
                  msg.role === 'user'
                    ? 'bg-blue-800 text-white rounded-br-xs'
                    : 'bg-white border border-slate-200 text-slate-900 rounded-bl-xs'
                }`}
              >
                {/* Message Header */}
                <div className="flex items-center justify-between gap-3 text-[10px] opacity-75">
                  <span className="font-semibold uppercase tracking-wider">
                    {msg.role === 'user' ? 'Sunil Arora (Operator)' : 'Shop Assistant'}
                  </span>
                  <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>

                {/* Text Body */}
                <div className="text-xs leading-relaxed whitespace-pre-wrap font-sans">
                  {msg.text}
                </div>

                {/* Data Summary Card (Outside Tech, Inventory, Balances, Reports) */}
                {msg.dataSummary && (
                  <div className="mt-2.5 border border-slate-200 bg-slate-50/80 rounded-xl overflow-hidden text-slate-800">
                    <div className="bg-slate-100 px-3 py-1.5 font-bold text-[11px] flex items-center justify-between border-b border-slate-200">
                      <span>{msg.dataSummary.title}</span>
                      <span className="text-[10px] font-mono text-slate-500 uppercase">{msg.dataSummary.type}</span>
                    </div>
                    <div className="p-2.5 divide-y divide-slate-200/60 max-h-48 overflow-y-auto text-[11px]">
                      {msg.dataSummary.items.map((item, idx) => (
                        <div key={idx} className="py-1.5 flex items-center justify-between gap-2">
                          <span className="font-medium text-slate-700 truncate">{item.label}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="font-mono font-bold text-slate-900">{item.value}</span>
                            {item.badge && (
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                                  item.badgeColor || 'bg-blue-100 text-blue-900'
                                }`}
                              >
                                {item.badge}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Confirmation Proposal Card (Requirement 6 & 8) */}
                {msg.proposal && (
                  <div className="mt-3 p-3.5 rounded-xl border border-blue-300 bg-blue-50/70 text-slate-900 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-blue-950 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-blue-700" />
                        {msg.proposal.title}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase ${
                          msg.proposal.status === 'confirmed'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : msg.proposal.status === 'cancelled'
                            ? 'bg-slate-200 text-slate-600'
                            : 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse'
                        }`}
                      >
                        {msg.proposal.status}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-700 leading-snug">
                      {msg.proposal.summary}
                    </p>

                    {/* Proposal Action Buttons */}
                    {msg.proposal.status === 'pending' && (
                      <div className="flex items-center justify-end gap-2 pt-1 border-t border-blue-200">
                        <button
                          type="button"
                          onClick={() => handleCancelProposal(msg.id)}
                          className="px-3 py-1.5 border border-slate-300 hover:bg-white text-slate-700 rounded-lg text-xs font-medium cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isExecutingAction}
                          onClick={() => handleConfirmProposal(msg.id, msg.proposal!)}
                          className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Confirm &amp; Commit to Database</span>
                        </button>
                      </div>
                    )}

                    {/* Result Notice after Confirmation */}
                    {msg.proposal.status === 'confirmed' && (
                      <div className="p-2 bg-emerald-100/80 border border-emerald-300 rounded-lg text-[11px] text-emerald-900 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                          <span>{msg.proposal.resultMessage}</span>
                        </div>
                        {msg.proposal.resultId && (
                          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded text-emerald-800 border border-emerald-200">
                            {msg.proposal.resultId}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Quick Action Suggestion Chips */}
              {msg.quickActions && msg.quickActions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2 max-w-[85%]">
                  {msg.quickActions.map((qa, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSendMessage(qa.command)}
                      className="px-2.5 py-1 bg-white border border-slate-300 hover:border-blue-500 hover:bg-blue-50 text-slate-700 hover:text-blue-900 rounded-full text-[11px] font-medium transition-colors shadow-2xs cursor-pointer flex items-center gap-1"
                    >
                      <Sparkles className="w-2.5 h-2.5 text-blue-600" />
                      <span>{qa.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Thinking bubble indicator */}
          {isThinking && (
            <div className="flex items-center gap-2 text-slate-500 text-xs italic bg-white p-3 rounded-2xl border border-slate-200 w-fit">
              <Sparkles className="w-4 h-4 text-blue-600 animate-spin" />
              <span>Shop Assistant is processing with live database...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Text Chat Input & Mic Trigger */}
        <div className="p-3 bg-white border-t border-slate-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            {/* Mic button in footer */}
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              className={`p-2.5 rounded-xl transition-all cursor-pointer ${
                isListening
                  ? 'bg-red-600 text-white animate-pulse'
                  : 'bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-800'
              }`}
              title={isListening ? 'Stop listening' : 'Start voice input'}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            {/* Input field */}
            <div className="flex-1 relative">
              <input
                ref={inputRef}
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="Type or speak (e.g., 'Outside tech overdue check karo' or 'INV-2026-089 print')..."
                className="w-full py-2.5 pl-3.5 pr-10 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
              />
              {inputQuery && (
                <button
                  type="button"
                  onClick={() => setInputQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Send button */}
            <button
              type="submit"
              disabled={!inputQuery.trim() || isThinking}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                inputQuery.trim() && !isThinking
                  ? 'bg-blue-800 hover:bg-blue-900 text-white shadow-sm'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>

          {/* Footer operational status */}
          <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2 px-1">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              Connected to Live Arora Laptop Hisar Database · No fake data
            </span>
            <span className="hidden sm:inline">Shortcut: Alt+V to toggle assistant</span>
          </div>
        </div>
      </div>
    </div>
  );
};
