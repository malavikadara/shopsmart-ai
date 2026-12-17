import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  MessageSquare,
  Send,
  Bot,
  User,
  RotateCcw,
  Truck,
  XCircle,
  CreditCard,
  HelpCircle,
  Sparkles,
  AlertCircle,
  X,
} from 'lucide-react';

const AI_SERVICE_URL =
  (typeof process !== 'undefined' && process.env?.REACT_APP_AI_SERVICE_URL) ||
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_AI_SERVICE_URL) ||
  'http://localhost:8001';

const QUICK_PROMPTS = [
  {
    label: 'Return Policy',
    prompt: 'What is the return policy?',
    icon: RotateCcw,
  },
  {
    label: 'Cancellation Policy',
    prompt: 'What is the order cancellation policy?',
    icon: XCircle,
  },
  {
    label: 'Track My Orders',
    prompt: 'Where is my order and what is the status?',
    icon: Truck,
  },
  {
    label: 'Refund Timelines',
    prompt: 'How long does it take to receive a refund?',
    icon: CreditCard,
  },
];

export default function CustomerSupport() {
  const { isAuthenticated, token: authToken, user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'assistant',
      text: 'Hello! I am your ShopSmart Support Assistant. How can I help you today? You can ask about our return, refund, and cancellation policies, or ask to track your active orders.',
      sources: ['Return, Refund & Cancellation Policy'],
      mode: 'llm',
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const chatEndRef = useRef(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, loading]);

  const handleSendMessage = async (textToSend) => {
    const query = (textToSend || inputMessage).trim();
    if (!query || loading) return;

    setError('');
    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: query,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setLoading(true);

    const token =
      authToken ||
      user?.token ||
      user?.access_token ||
      localStorage.getItem('access_token') ||
      localStorage.getItem('accessToken') ||
      localStorage.getItem('shopsmart_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('jwt') ||
      null;

    try {
      const response = await axios.post(`${AI_SERVICE_URL}/api/chat`, {
        messages: query,
        customer_token: token,
      });

      const botMsg = {
        id: Date.now() + 1,
        sender: 'assistant',
        text: response.data.response,
        sources: response.data.sources || [],
        mode: response.data.mode,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const errorDetail =
        err.response?.data?.detail ||
        'Failed to connect to the AI support service. Please ensure the service is running.';
      setError(errorDetail);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'assistant',
          text: 'I apologize, but I am having trouble connecting to support right now. Please try again shortly.',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Floating Trigger Button (Shown when closed) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center space-x-2.5 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-xl hover:shadow-2xl transition-all duration-200 transform hover:-translate-y-0.5 focus:outline-none focus:ring-4 focus:ring-indigo-300"
          aria-label="Open Customer Support Chat"
        >
          <div className="relative">
            <Bot className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-green-400 rounded-full border-2 border-indigo-600" />
          </div>
          <span className="font-semibold text-sm">Customer Support</span>
        </button>
      )}

      {/* Floating Chat Drawer Window (Shown when opened) */}
      {isOpen && (
        <div className="w-[90vw] sm:w-[400px] h-[560px] max-h-[85vh] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-indigo-600 text-white">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold leading-tight">ShopSmart Support</h2>
                <div className="flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                  <span className="text-[11px] text-indigo-100">
                    {isAuthenticated ? 'Connected' : 'Active (Guest)'}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition"
              aria-label="Close Support Chat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Action Suggestion Chips */}
          <div className="px-3 py-2 bg-gray-50 border-b overflow-x-auto whitespace-nowrap">
            <div className="flex space-x-1.5">
              {QUICK_PROMPTS.map((item, index) => {
                const Icon = item.icon;
                return (
                  <button
                    key={index}
                    type="button"
                    onClick={() => handleSendMessage(item.prompt)}
                    disabled={loading}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 bg-white border border-gray-200 hover:border-indigo-400 hover:bg-indigo-50/50 rounded-full text-xs font-medium text-gray-700 transition shrink-0 disabled:opacity-50"
                  >
                    <Icon className="w-3.5 h-3.5 text-indigo-600" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-gray-50/40">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                msg.sender === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.sender === 'assistant' && (
                <div className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 text-xs">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-sm text-sm ${
                  msg.sender === 'user'
                    ? 'bg-indigo-600 text-white rounded-tr-none'
                    : 'bg-white border border-gray-200 text-gray-800 rounded-tl-none'
                }`}
              >
                <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.text}</p>

                {/* Sources & Badges */}
                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-2 pt-1.5 border-t border-gray-100 flex flex-wrap gap-1 items-center">
                    <span className="text-[11px] text-gray-400 font-medium">Source:</span>
                    {msg.sources.map((src, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-100"
                      >
                        {src}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {msg.sender === 'user' && (
                <div className="w-7 h-7 rounded-full bg-gray-300 text-gray-700 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-white border rounded-2xl rounded-tl-none px-3.5 py-2.5 shadow-sm flex items-center space-x-1.5">
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {error && (
          <div className="px-4 py-2 bg-red-50 border-t border-red-100 text-red-600 text-xs flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Input Bar */}
        <div className="p-3 bg-white border-t flex items-center gap-2">
          <textarea
            rows={1}
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about returns, order status, or cancellation..."
            className="flex-1 resize-none border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 max-h-24"
          />
          <button
            type="button"
            onClick={() => handleSendMessage()}
            disabled={!inputMessage.trim() || loading}
            className="p-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed shadow-sm shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
      )}
    </div>
  );
}
