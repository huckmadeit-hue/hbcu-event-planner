'use client';

import { useState, useEffect } from 'react';
import ChatOrchestrator from '@/components/ChatOrchestrator';
import { apiClient, EventConfig, ChatSession } from '@/lib/api';
import { motion } from 'framer-motion';

export default function Home() {
  const [session, setSession] = useState<ChatSession | null>(null);
  const [config, setConfig] = useState<EventConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    async function init() {
      try {
        const isUp = await apiClient.checkHealth();
        if (!isUp) {
          setError("Cannot connect to the AI Orchestrator backend. Please ensure the Python server is running on port 8000.");
          setLoading(false);
          return;
        }

        const evtConfig = await apiClient.getConfig();
        setConfig(evtConfig);

        setLoading(false);
      } catch (err) {
        setError("Failed to initialize the application.");
        setLoading(false);
      }
    }
    
    init();
  }, []);

  const startSession = async () => {
    try {
      setLoading(true);
      const newSession = await apiClient.createSession();
      setSession(newSession);
      setStarted(true);
      setLoading(false);
    } catch (err) {
      setError("Failed to create chat session.");
      setLoading(false);
    }
  };

  if (loading && !started) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin mb-4"></div>
          <p className="text-white/70 animate-pulse">Initializing AI Orchestrator...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center p-4">
        <div className="bg-destructive/20 border border-destructive rounded-xl p-8 max-w-md text-center">
          <h2 className="text-xl font-bold text-white mb-2">Connection Error</h2>
          <p className="text-white/80 mb-6">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="bg-white text-destructive font-semibold px-6 py-2 rounded-lg hover:bg-white/90 transition-colors"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-transparent">
      {!started ? (
        <div className="h-full flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="glass-card max-w-2xl w-full rounded-2xl p-8 md:p-12 text-center"
          >
            <div className="w-20 h-20 bg-gradient-to-br from-[#C9A84C] to-yellow-600 rounded-2xl mx-auto mb-8 shadow-lg flex items-center justify-center">
              <span className="text-4xl">🎓</span>
            </div>
            
            <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-4 tracking-tight">
              {config?.event?.name || "HBCU Week"}
            </h1>
            
            <p className="text-xl text-primary font-medium mb-6">
              {config?.event?.dates?.display || "Coming soon"}
            </p>
            
            <p className="text-white/70 text-lg mb-10 max-w-lg mx-auto leading-relaxed">
              Plan your perfect trip to Chicago. Our multi-agent AI will help you select events, book hotels, and discover the best Black-owned restaurants in the city.
            </p>
            
            <button 
              onClick={startSession}
              disabled={loading}
              className="bg-primary hover:bg-primary/90 text-primary-foreground text-lg font-bold py-4 px-10 rounded-full shadow-[0_0_20px_rgba(201,168,76,0.5)] hover:shadow-[0_0_30px_rgba(201,168,76,0.7)] transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
            >
              {loading ? "Starting Agents..." : "Start Planning Your Trip"}
            </button>
          </motion.div>
        </div>
      ) : (
        <ChatOrchestrator 
          sessionId={session?.session_id} 
          config={config} 
        />
      )}
    </div>
  );
}
