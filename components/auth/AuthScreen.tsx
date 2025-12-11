
import React, { useState } from 'react';
import { supabase } from '../../services/supabaseClient';
import { ChromeButton } from '../ui/ChromeButton';
import { GlassCard } from '../ui/GlassCard';
import { Loader2, ArrowRight, Lock, Mail } from 'lucide-react';

export const AuthScreen: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
        });
        if (error) throw error;
        alert('Account created! You are now logged in.');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-4 overflow-hidden relative">
      {/* Background Ambience */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-sphere-accent/5 rounded-full blur-3xl pointer-events-none"></div>
      
      <div className="w-full max-w-md relative z-10 animate-fade-in-up">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-light tracking-tighter text-white mb-2" style={{ letterSpacing: '-0.05em' }}>
            JUNO<span className="text-sphere-accent">.</span>
          </h1>
          <p className="text-sphere-muted">Agency Intelligence Hub</p>
        </div>

        <GlassCard className="p-8 border-white/10">
          <div className="flex justify-center mb-8">
            <div className="bg-white/5 p-1 rounded-lg border border-white/10 flex">
              <button
                onClick={() => setIsLogin(true)}
                className={`px-6 py-2 rounded-md text-xs font-medium transition-all ${
                  isLogin ? 'bg-white text-black shadow-lg' : 'text-sphere-muted hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => setIsLogin(false)}
                className={`px-6 py-2 rounded-md text-xs font-medium transition-all ${
                  !isLogin ? 'bg-white text-black shadow-lg' : 'text-sphere-muted hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs text-sphere-muted uppercase tracking-wider font-bold ml-1">Email Access</label>
              <div className="relative group">
                <Mail className="absolute left-4 top-3.5 w-4 h-4 text-sphere-muted group-focus-within:text-white transition-colors" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-sphere-accent/50 transition-all placeholder:text-gray-700"
                  placeholder="agent@juno.design"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-sphere-muted uppercase tracking-wider font-bold ml-1">Security Key</label>
              <div className="relative group">
                <Lock className="absolute left-4 top-3.5 w-4 h-4 text-sphere-muted group-focus-within:text-white transition-colors" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-sphere-accent/50 transition-all placeholder:text-gray-700"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-xs text-center">
                {error}
              </div>
            )}

            <div className="pt-4">
              <ChromeButton type="submit" className="w-full" active>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                  <span className="flex items-center gap-2">
                    {isLogin ? 'Enter Hub' : 'Initialize Account'} <ArrowRight className="w-4 h-4" />
                  </span>
                )}
              </ChromeButton>
            </div>
          </form>

          <p className="mt-6 text-center text-[10px] text-sphere-muted">
            Protected by JUNO Security Protocols. <br/>Authorized personnel only.
          </p>
        </GlassCard>
      </div>
    </div>
  );
};
