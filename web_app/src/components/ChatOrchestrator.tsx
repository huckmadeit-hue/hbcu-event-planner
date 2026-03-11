'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send, Map, Calendar, User, UserCheck, Utensils, Music, DollarSign, Hotel } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { agentColors, Message, Stage, stagemap, Profile } from '@/lib/constants';
import { apiClient } from '@/lib/api';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface OrchestratorProps {
  sessionId?: string;
  config?: any;
}

export default function ChatOrchestrator({ sessionId, config }: OrchestratorProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [currentStage, setCurrentStage] = useState<Stage>('intake');
  const [profile, setProfile] = useState<Profile>({});
  const [eventsSelected, setEventsSelected] = useState<string[]>([]);
  const [itinerary, setItinerary] = useState<string | null>(null);
  const [currentAgent, setCurrentAgent] = useState('Orchestrator');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Real-time EventSource ref to manage cleanup
  const eventSourceRef = useRef<EventSource | null>(null);
  
  // Current streaming message state
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, streamingMessageId]);
  
  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          session_id: sessionId,
          message: userMessage.content,
        }),
      });

      if (!response.body) throw new Error('No readable body stream');
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      
      let agentMessageId = (Date.now() + 1).toString();
      let currentContent = '';
      
      setStreamingMessageId(agentMessageId);
      setMessages(prev => [...prev, {
        id: agentMessageId,
        role: 'agent',
        content: '',
        agentName: currentAgent
      }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              
              if (data.type === 'token') {
                currentContent += data.content;
                setMessages(prev => {
                  const newMsgs = [...prev];
                  const idx = newMsgs.findIndex(m => m.id === agentMessageId);
                  if (idx !== -1) {
                    newMsgs[idx].content = currentContent;
                  }
                  return newMsgs;
                });
              } else if (data.type === 'agent_change') {
                setCurrentAgent(data.agent);
                setMessages(prev => {
                  const newMsgs = [...prev];
                  const idx = newMsgs.findIndex(m => m.id === agentMessageId);
                  if (idx !== -1) {
                    newMsgs[idx].agentName = data.agent;
                  }
                  return newMsgs;
                });
              } else if (data.type === 'profile_update') {
                setProfile(data.profile);
                if (data.profile.events_attending) {
                  setEventsSelected(data.profile.events_attending);
                }
              } else if (data.type === 'stage_change') {
                setCurrentStage(data.stage as Stage);
              } else if (data.type === 'done') {
                if (data.full_response.includes('DAY ')) {
                  setItinerary(data.full_response);
                }
              }
            } catch (e) {
              console.error('Error parsing SSE data:', e);
            }
          }
        }
      }
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'agent',
        content: 'I encountered an error connecting to the server. Please try again.',
        agentName: 'System'
      }]);
    } finally {
      setIsTyping(false);
      setStreamingMessageId(null);
    }
  };

  const stages: Stage[] = ['intake', 'event_selection', 'logistics', 'dining_activities', 'itinerary', 'complete'];
  const currentStageIndex = stages.indexOf(currentStage);

  return (
    <div className="flex flex-col lg:flex-row h-full max-w-7xl mx-auto p-4 gap-6 box-border">
      
      {/* Sidebar - Profile & Events */}
      <motion.div 
        className="w-full lg:w-80 flex flex-col gap-6"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
      >
        <div className="glass-card rounded-2xl p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-accent/20">
            <div 
              className="h-full bg-accent transition-all duration-1000"
              style={{ width: `${Math.max(10, ((currentStageIndex + 1) / 6) * 100)}%` }}
            />
          </div>
          
          <h3 className="text-xl font-bold mb-6 flex items-center text-primary">
            <UserCheck className="w-5 h-5 mr-3" />
            Trip Profile
          </h3>
          
          <div className="space-y-4 text-sm">
            <ProfileItem icon={<User />} label="Name" value={profile.name} delay={0.1} />
            <ProfileItem icon={<Map />} label="School/Affiliation" value={profile.hbcu_school || profile.hbcu_affiliation} delay={0.2} />
            <ProfileItem icon={<Calendar />} label="Duration" value={profile.arrival_date ? `${profile.arrival_date} - ${profile.departure_date}` : undefined} delay={0.3} />
            <ProfileItem icon={<DollarSign />} label="Budget Level" value={profile.budget_tier} delay={0.4} />
            <ProfileItem icon={<Hotel />} label="Accommodation" value={profile.accommodation_preference} delay={0.5} />
            <ProfileItem icon={<Utensils />} label="Dietary" value={profile.dietary_restrictions?.join(', ')} delay={0.6} />
          </div>
        </div>

        <div className="glass-card rounded-2xl p-6 flex-1 overflow-hidden flex flex-col">
          <h3 className="text-xl font-bold mb-4 flex items-center text-green-400">
            <Music className="w-5 h-5 mr-3" />
            Events Selected
          </h3>
          
          <div className="flex-1 overflow-y-auto pr-2 space-y-3">
            <AnimatePresence>
              {eventsSelected.length === 0 ? (
                <motion.p 
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 0.5 }} 
                  className="text-center text-sm italic mt-8"
                >
                  Events will appear here as you select them with the Event Guide.
                </motion.p>
              ) : (
                config?.sub_events?.filter((e: any) => eventsSelected.includes(e.id)).map((event: any, i: number) => (
                  <motion.div 
                    key={event.id}
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="p-3 rounded-xl bg-white/5 border border-white/10 relative overflow-hidden group"
                  >
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-green-500" />
                    <h4 className="font-semibold text-sm leading-tight text-foreground">{event.name}</h4>
                    <p className="text-xs text-muted-foreground mt-1">{event.date} • {event.price_range}</p>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      {/* Main Chat Interface */}
      <div className="flex-1 glass-card rounded-2xl overflow-hidden flex flex-col relative">
        {/* Chat Header */}
        <div className="p-4 bg-background/50 border-b border-white/10 flex items-center justify-between z-10">
          <div>
            <h2 className="font-bold text-lg text-foreground flex items-center">
              Event Intelligence Planner
              <span className="ml-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-primary/20 text-primary border border-primary/30">
                Active
              </span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Current Focus: <strong className="text-white/80">{stagemap[currentStage] || 'Unknown Phase'}</strong>
            </p>
          </div>
          
          {/* Timeline dots */}
          <div className="hidden md:flex items-center gap-1.5 opacity-80">
            {stages.map((stage, i) => (
              <div 
                key={stage}
                className={cn(
                  "w-2 h-2 rounded-full transition-all duration-500",
                  i <= currentStageIndex ? "bg-accent" : "bg-white/20",
                  i === currentStageIndex ? "scale-125 shadow-[0_0_8px_rgba(201,168,76,0.6)]" : ""
                )}
                title={stagemap[stage]}
              />
            ))}
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center opacity-70">
              <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mb-6 border border-primary/30">
                <Music className="w-8 h-8 text-primary" />
              </div>
              <h1 className="text-2xl font-bold mb-2">HBCU Week 2026</h1>
              <p className="max-w-md text-sm text-muted-foreground">
                Welcome to the AI-powered trip planner. Send a message below to start building your personalized Chicago itinerary.
              </p>
            </div>
          )}

          <AnimatePresence initial={false}>
            {messages.map((message) => {
              const isAgent = message.role === 'agent';
              const badgeColor = isAgent && message.agentName ? (agentColors[message.agentName] || agentColors['Orchestrator']) : null;
              
              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.3 }}
                  className={cn(
                    "flex flex-col max-w-[85%] relative",
                    isAgent ? "mr-auto" : "ml-auto"
                  )}
                >
                  {isAgent && (
                    <div className="flex items-center mb-1.5 ml-1">
                      <span 
                        className="w-2 h-2 rounded-full mr-2 shadow-sm"
                        style={{ backgroundColor: badgeColor || '#fff' }}
                      />
                      <span 
                        className="text-xs font-semibold tracking-wide uppercase opacity-90"
                        style={{ color: badgeColor || '#fff' }}
                      >
                        {message.agentName || 'Agent'}
                      </span>
                    </div>
                  )}
                  
                  <div 
                    className={cn(
                      "p-4 rounded-2xl shadow-sm text-sm md:text-base leading-relaxed whitespace-pre-wrap",
                      isAgent 
                        ? "bg-white/10 text-foreground border border-white/10 rounded-tl-sm relative"
                        : "bg-primary text-primary-foreground rounded-tr-sm"
                    )}
                  >
                    {message.content}
                    {message.id === streamingMessageId && (
                      <span className="streaming-text-cursor ml-1" />
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
          
          {isTyping && !streamingMessageId && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center ml-1 space-x-2 p-3 bg-white/5 w-fit rounded-full border border-white/10"
            >
              <div className="w-2 h-2 bg-white/50 rounded-full typing-dot" />
              <div className="w-2 h-2 bg-white/50 rounded-full typing-dot" />
              <div className="w-2 h-2 bg-white/50 rounded-full typing-dot" />
            </motion.div>
          )}
          
          <div ref={messagesEndRef} className="h-4" />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-background/50 border-t border-white/10 z-10">
          <form 
            onSubmit={handleSend}
            className="flex relative items-end group"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Type your message here..."
              className="w-full bg-white/5 border border-white/10 focus:border-primary/50 text-foreground rounded-xl pl-4 pr-14 py-4 min-h-[56px] max-h-32 resize-none outline-none transition-all duration-200 focus:bg-white/10 shadow-inner"
              rows={1}
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              className="absolute right-2 bottom-2 w-10 h-10 flex items-center justify-center rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:hover:bg-primary transition-all shadow-md active:scale-95"
            >
              <Send className="w-5 h-5 ml-[-2px] mt-[1px]" />
            </button>
          </form>
          <div className="text-center mt-2 px-2">
            <span className="text-[10px] text-muted-foreground opacity-60">Press Enter to send, Shift+Enter for new line</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper component for Profile items
function ProfileItem({ icon, label, value, delay }: { icon: React.ReactNode, label: string, value?: string, delay: number }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="flex items-start"
    >
      <div className="min-w-[24px] mt-0.5 text-muted-foreground">{React.cloneElement(icon as React.ReactElement<{ className: string }>, { className: "w-4 h-4" })}</div>
      <div>
        <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{label}</span>
        <div className="text-foreground font-medium min-h-[1.5rem]">
          {value ? (
            <motion.span initial={{ backgroundColor: 'rgba(201, 168, 76, 0.4)' }} animate={{ backgroundColor: 'transparent' }} transition={{ duration: 1.5 }}>
              {value}
            </motion.span>
          ) : (
            <span className="opacity-30 italic text-sm">Waiting...</span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
