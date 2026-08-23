'use client';

import React, { useState } from 'react';
import { useCADStore } from '@/store/useCADStore';
import { processAICADPrompt } from '@/lib/ai/cadAssistant';
import {
  Sparkles,
  Send,
  X,
  Bot,
  User,
  CheckCircle2,
  Lightbulb,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: number;
}

const SAMPLE_PROMPTS = [
  'Create a 6m x 4m master bedroom',
  'Add a 900mm single door',
  'Add a 1500mm window',
  'Place a 3-seat designer sofa',
  'Calculate total carpet area and metrics',
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'msg_0',
    sender: 'assistant',
    text: 'Hello! I am your AI CAD Copilot. You can ask me to generate rooms, add doors/windows/furniture, or calculate floor plan areas.',
    timestamp: 0,
  },
];

export const AICADAssistantModal: React.FC = () => {
  const { aiModalOpen, project, setModalOpen, addEntities, addLog } = useCADStore();

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);

  if (!aiModalOpen) return null;

  const handleSend = (textToSend?: string) => {
    const promptText = (textToSend || input).trim();
    if (!promptText) return;

    const time = new Date().getTime();
    const userMsg: ChatMessage = {
      id: `msg_${time}_u`,
      sender: 'user',
      text: promptText,
      timestamp: time,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');

    // Process via AI CAD engine
    setTimeout(() => {
      const res = processAICADPrompt(promptText, project);
      const resTime = new Date().getTime();

      const botMsg: ChatMessage = {
        id: `msg_${resTime}_a`,
        sender: 'assistant',
        text: res.message,
        timestamp: resTime,
      };

      setMessages((prev) => [...prev, botMsg]);

      if (res.createdEntities && res.createdEntities.length > 0) {
        addEntities(res.createdEntities);
        addLog(`AI added ${res.createdEntities.length} object(s) to drawing`, 'success');
      }
    }, 250);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm select-none">
      <div className="flex w-full max-w-xl flex-col rounded-xl border border-purple-500/40 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden h-[540px]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-purple-500/20 bg-gradient-to-r from-purple-950/80 to-slate-950/80 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-600/30 text-purple-400 border border-purple-500/40">
              <Sparkles className="h-4 w-4 animate-pulse" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-purple-200">Yash AI CAD Copilot</h2>
              <p className="text-[10px] text-purple-400/80">Natural Language Architectural Generator</p>
            </div>
          </div>
          <button
            onClick={() => setModalOpen('ai', false)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Chat Message Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex items-start gap-2.5 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.sender === 'assistant' && (
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-purple-600/30 text-purple-400 border border-purple-500/30">
                  <Bot className="h-3.5 w-3.5" />
                </div>
              )}

              <div
                className={`max-w-[82%] rounded-xl px-3 py-2 leading-relaxed shadow-sm whitespace-pre-line ${
                  m.sender === 'user'
                    ? 'bg-cyan-600 text-white rounded-br-none'
                    : 'bg-slate-800/90 text-slate-200 border border-slate-700/80 rounded-bl-none'
                }`}
              >
                {m.text}
              </div>

              {m.sender === 'user' && (
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-600 text-white">
                  <User className="h-3.5 w-3.5" />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Quick Sample Prompts */}
        <div className="border-t border-slate-800 bg-slate-950/50 p-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
            <Lightbulb className="h-3.5 w-3.5 text-amber-400 shrink-0 ml-1" />
            {SAMPLE_PROMPTS.map((sp) => (
              <button
                key={sp}
                onClick={() => handleSend(sp)}
                className="shrink-0 rounded-full border border-purple-500/30 bg-purple-950/40 px-2.5 py-0.5 text-purple-300 hover:bg-purple-900/60 hover:text-white transition text-[11px]"
              >
                {sp}
              </button>
            ))}
          </div>
        </div>

        {/* Input Bar */}
        <div className="border-t border-slate-800 bg-slate-950 p-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="e.g. Create a 5m x 4m bedroom with an ensuite bath..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-purple-500"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-600 text-white hover:bg-purple-500 transition disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
