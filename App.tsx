import React, { useState, useEffect } from 'react';
import { User, UserRole, AppView, OnboardingData } from './types';
import { Dashboard } from './components/Dashboard';
import { Onboarding } from './components/Onboarding';
import { Button, Badge } from './components/ui/Layouts';
import { Play, ArrowRight, Calendar, Wallet, Lock, User as UserIcon, ShieldAlert, BarChart, Users, CheckCircle, Activity, Zap, Layers, Globe } from 'lucide-react';
import { supabase } from './services/supabaseClient';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.LANDING);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAdminDemo, setIsAdminDemo] = useState(false);
  
  // First Login State
  const [tempEmail, setTempEmail] = useState('');
  const [tempPass, setTempPass] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    let mounted = true;
    const timer = setTimeout(() => { if (mounted && loading) setLoading(false); }, 3000);

    const initSession = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (session && mounted) {
                await fetchProfile(session.user.id, session.user.email!);
            } else if (mounted) {
                if (window.location.pathname.includes('onboard')) { setView(AppView.ONBOARDING); }
                else if (window.location.pathname.includes('first-login')) { setView(AppView.FIRST_LOGIN); }
                else { setView(AppView.LANDING); }
                setLoading(false);
            }
        } catch (err) { console.error(err); if (mounted) setLoading(false); }
    };
    initSession();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) fetchProfile(session.user.id, session.user.email!);
      else if (mounted) { setUser(null); setLoading(false); }
    });
    return () => { mounted = false; clearTimeout(timer); subscription.unsubscribe(); };
  }, [isAdminDemo]);

  const fetchProfile = async (userId: string, email: string) => {
    try {
      const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
      
      // SUPER ADMIN CREDENTIAL CHECK OR DEMO MODE
      // If isAdminDemo is true, we force SUPER_ADMIN regardless of the DB role
      const isSuperAdminUser = email.toLowerCase() === 'test@gmail.com' || isAdminDemo;
      const role = isSuperAdminUser ? UserRole.SUPER_ADMIN : (data?.role as UserRole || UserRole.EMPLOYEE);

      if (data) {
        setUser({ 
            id: data.id, 
            name: data.full_name || email.split('@')[0], 
            email: email, 
            role: role, 
            tenantId: data.tenant_id, 
            isOnboarded: data.is_onboarded, 
            avatarUrl: data.avatar_url 
        });
      } else {
        // Fallback or new user not yet in profiles (should be handled by trigger, but just in case)
        setUser({ 
            id: userId, 
            name: email.split('@')[0], 
            email: email, 
            role: role, 
            isOnboarded: false 
        });
      }
      setView(AppView.DASHBOARD);
    } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  const handleAuth = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError(null); setLoading(true);
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    try {
        if (authMode === 'signup') {
            const { error } = await supabase.auth.signUp({ email, password });
            if (error) throw error;
            alert('Account created! Logging you in...'); 
            // Auto sign-in after signup might happen automatically depending on Supabase config, 
            // but usually requires email confirmation unless disabled. 
            // If email confirmation is disabled, user is signed in.
        } else {
            const { error } = await supabase.auth.signInWithPassword({ email, password });
            if (error) throw error;
            // The onAuthStateChange listener will handle the profile fetch
        }
    } catch (err: any) { setAuthError(err.message); setLoading(false); }
  };

  const handleFirstLogin = async () => {
      setLoading(true);
      try {
          // 1. Check if registration exists with this temp password (DEMO LOGIC)
          const { data: reg, error } = await supabase.from('registrations')
            .select('*')
            .eq('email', tempEmail)
            .eq('temp_password', tempPass) // Plain text check for demo
            .eq('status', 'activated')
            .single();

          if (error || !reg) throw new Error("Invalid credentials or account not yet activated by Admin.");

          // 2. Create the real Supabase Auth Account
          const { data: authData, error: authError } = await supabase.auth.signUp({
              email: tempEmail,
              password: newPassword,
              options: {
                  data: { full_name: newUsername, role: 'EMPLOYER' }
              }
          });
          
          if (authError) {
              const { error: signInError } = await supabase.auth.signInWithPassword({ email: tempEmail, password: newPassword });
              if (signInError) throw new Error("Account setup failed or already exists. Please try normal login.");
          }

          alert("Account Setup Complete! Logging you in...");
          
      } catch (err: any) {
          alert(err.message);
          setLoading(false);
      }
  };

  const handleLogout = async () => { 
      await supabase.auth.signOut(); 
      setIsAdminDemo(false); // Reset demo mode on logout
      setView(AppView.LANDING); 
  };

  const enterAdminDemo = () => {
      setIsAdminDemo(true);
      setView(AppView.AUTH);
  };

  if (loading) return <div className="min-h-screen bg-black flex items-center justify-center text-white"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#E50914]"></div></div>;

  // VIEW: FIRST LOGIN
  if (view === AppView.FIRST_LOGIN) {
      return (
        <div className="min-h-screen bg-black flex items-center justify-center p-4">
             <div className="max-w-md w-full bg-[#09090b] p-8 rounded-xl border border-zinc-800">
                <div className="text-center mb-8">
                    <div className="w-12 h-12 bg-[#E50914] rounded-lg flex items-center justify-center mx-auto mb-4 text-white font-bold text-xl">H</div>
                    <h2 className="text-2xl font-bold text-white">Activate Your Account</h2>
                    <p className="text-zinc-400 text-sm mt-2">Enter the temporary password from your email.</p>
                </div>
                
                <div className="space-y-4">
                    <input type="email" placeholder="Email Address" value={tempEmail} onChange={e => setTempEmail(e.target.value)} className="w-full bg-black border border-zinc-800 rounded p-3 text-white"/>
                    <input type="password" placeholder="Temporary Password" value={tempPass} onChange={e => setTempPass(e.target.value)} className="w-full bg-black border border-zinc-800 rounded p-3 text-white"/>
                    
                    <div className="border-t border-zinc-800 my-4 pt-4">
                        <p className="text-zinc-500 text-xs mb-3 uppercase font-bold">Set New Credentials</p>
                        <input type="text" placeholder="Choose Username" value={newUsername} onChange={e => setNewUsername(e.target.value)} className="w-full bg-black border border-zinc-800 rounded p-3 text-white mb-3"/>
                        <input type="password" placeholder="New Secure Password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full bg-black border border-zinc-800 rounded p-3 text-white"/>
                    </div>

                    <Button variant="primary" className="w-full" onClick={handleFirstLogin} isLoading={loading}>Activate & Login</Button>
                </div>
             </div>
        </div>
      );
  }

  if (view === AppView.ONBOARDING) return <Onboarding onComplete={() => setView(AppView.LANDING)} />;
  if (view === AppView.DASHBOARD && user) return <Dashboard user={user} onLogout={handleLogout} />;

  // VIEW: LANDING / AUTH
  return (
      <div className="min-h-screen bg-black font-sans text-white">
        {view === AppView.AUTH ? (
             <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-black">
                <div className="sm:mx-auto sm:w-full sm:max-w-md">
                    <div className="text-center mb-6">
                         {isAdminDemo && <Badge color="red">Super Admin Demo Mode</Badge>}
                    </div>
                    <h2 className="text-center text-3xl font-bold text-white mb-2">
                        {authMode === 'signin' ? 'Sign In' : 'Create Account'}
                    </h2>
                    <p className="text-center text-zinc-500 mb-8">
                        {authMode === 'signin' ? "Don't have an account? " : "Already have an account? "}
                        <button onClick={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')} className="text-[#E50914] hover:underline">
                             {authMode === 'signin' ? 'Sign up' : 'Sign in'}
                        </button>
                    </p>
                    
                    {!isAdminDemo && (
                        <p className="text-center text-zinc-500 mb-4 -mt-6">
                            <button onClick={() => setView(AppView.FIRST_LOGIN)} className="text-zinc-400 text-sm hover:text-white underline">First time login? Click here.</button>
                        </p>
                    )}

                    <div className="bg-[#09090b] py-8 px-4 shadow border border-zinc-800 sm:rounded-lg sm:px-10">
                        <form className="space-y-6" onSubmit={handleAuth}>
                            <input name="email" type="email" required placeholder="Email" className="w-full bg-black border border-zinc-800 rounded p-3 text-white"/>
                            <input name="password" type="password" required placeholder="Password" className="w-full bg-black border border-zinc-800 rounded p-3 text-white"/>
                            {authError && <div className="text-red-500 text-sm">{authError}</div>}
                            <Button type="submit" className="w-full" isLoading={loading}>{authMode === 'signin' ? 'Sign In' : 'Sign Up'}</Button>
                        </form>
                        <div className="mt-4 text-center"><button onClick={() => { setView(AppView.LANDING); setIsAdminDemo(false); }} className="text-sm text-zinc-500 hover:text-white">Back to Home</button></div>
                    </div>
                </div>
             </div>
        ) : (
             <>
                <nav className="fixed top-0 w-full bg-black/80 backdrop-blur-xl border-b border-zinc-900 z-50">
                  <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
                    <div className="text-xl font-bold tracking-tight text-white uppercase flex items-center gap-2">
                        <div className="w-8 h-8 bg-[#E50914] rounded-md flex items-center justify-center font-bold">H</div> 
                        HURE CORE
                    </div>
                    <div className="flex gap-4 text-sm">
                        <button onClick={() => setView(AppView.AUTH)} className="text-zinc-300 hover:text-white transition-colors">Login</button>
                        <button onClick={() => setView(AppView.ONBOARDING)} className="bg-[#E50914] text-white px-5 py-2 rounded font-medium hover:bg-[#b2070f] transition-colors">Get Started</button>
                    </div>
                  </div>
                </nav>
                
                {/* HERO SECTION */}
                <section className="pt-32 pb-20 px-6 text-center max-w-6xl mx-auto relative overflow-hidden">
                    {/* Background Glow */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-[#E50914] opacity-20 blur-[120px] rounded-full -z-10"></div>
                    
                    <Badge color="red" className="mb-6 animate-in fade-in slide-in-from-bottom-4 duration-500">v2.0 Now Available</Badge>
                    <h1 className="text-5xl md:text-8xl font-bold text-white mb-6 tracking-tight animate-in fade-in slide-in-from-bottom-5 duration-700">
                    Simplify Work. <br/>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-zinc-200 to-zinc-600">Maximize Focus.</span>
                    </h1>
                    <p className="text-xl text-zinc-400 mb-10 max-w-2xl mx-auto leading-relaxed animate-in fade-in slide-in-from-bottom-6 duration-700 delay-100">
                    The intelligent operating system for modern clinics. Manage staff, track attendance, and process payroll in one seamless platform.
                    </p>
                    <div className="flex flex-col md:flex-row gap-4 justify-center mb-20 animate-in fade-in slide-in-from-bottom-6 duration-700 delay-200">
                        <button onClick={() => setView(AppView.ONBOARDING)} className="bg-[#E50914] text-white text-lg px-8 py-4 rounded font-bold hover:bg-[#b2070f] shadow-[0_0_30px_rgba(229,9,20,0.4)] transition-all hover:scale-105">Start Free Trial</button>
                        <button onClick={enterAdminDemo} className="border border-zinc-700 text-zinc-300 text-lg px-8 py-4 rounded font-bold hover:border-white hover:text-white flex items-center justify-center gap-2 transition-all hover:bg-zinc-900">
                            <ShieldAlert size={20}/> Admin Demo
                        </button>
                    </div>

                    {/* Dashboard Preview Mockup */}
                    <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-2 shadow-2xl shadow-red-900/10 mx-auto max-w-5xl transform hover:scale-[1.01] transition-transform duration-500 animate-in fade-in zoom-in duration-1000 delay-300">
                        <div className="flex gap-2 mb-2 px-2">
                            <div className="w-3 h-3 rounded-full bg-red-500/20"></div>
                            <div className="w-3 h-3 rounded-full bg-zinc-800"></div>
                            <div className="w-3 h-3 rounded-full bg-zinc-800"></div>
                        </div>
                        <div className="bg-zinc-950 rounded-lg aspect-[16/9] w-full flex items-center justify-center border border-zinc-900 overflow-hidden relative group">
                            {/* Abstract Dashboard UI */}
                            <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 to-black"></div>
                            
                            {/* Fake Sidebar */}
                            <div className="absolute left-0 top-0 bottom-0 w-16 md:w-48 bg-black border-r border-zinc-800 p-4 hidden md:block">
                                <div className="h-6 w-24 bg-zinc-800 rounded mb-6 opacity-50"></div>
                                <div className="space-y-3">
                                    <div className="h-4 w-full bg-zinc-800 rounded opacity-30"></div>
                                    <div className="h-4 w-full bg-[#E50914] rounded opacity-80"></div>
                                    <div className="h-4 w-full bg-zinc-800 rounded opacity-30"></div>
                                    <div className="h-4 w-full bg-zinc-800 rounded opacity-30"></div>
                                </div>
                            </div>

                            {/* Fake Content */}
                            <div className="absolute top-0 right-0 bottom-0 left-0 md:left-48 p-6 md:p-8">
                                <div className="flex justify-between items-center mb-8">
                                    <div className="h-8 w-48 bg-zinc-800 rounded opacity-50"></div>
                                    <div className="h-8 w-8 bg-zinc-800 rounded-full opacity-50"></div>
                                </div>
                                <div className="grid grid-cols-3 gap-4 mb-8">
                                    <div className="h-24 bg-zinc-900 border border-zinc-800 rounded opacity-80"></div>
                                    <div className="h-24 bg-zinc-900 border border-zinc-800 rounded opacity-80"></div>
                                    <div className="h-24 bg-zinc-900 border border-zinc-800 rounded opacity-80"></div>
                                </div>
                                <div className="h-48 bg-zinc-900 border border-zinc-800 rounded opacity-60 flex items-end justify-around pb-4 px-4">
                                     <div className="w-8 bg-[#E50914] h-[40%] rounded-t opacity-80"></div>
                                     <div className="w-8 bg-zinc-800 h-[70%] rounded-t opacity-40"></div>
                                     <div className="w-8 bg-[#E50914] h-[55%] rounded-t opacity-80"></div>
                                     <div className="w-8 bg-zinc-800 h-[85%] rounded-t opacity-40"></div>
                                     <div className="w-8 bg-[#E50914] h-[60%] rounded-t opacity-80"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* BENTO GRID FEATURES */}
                <section className="py-24 bg-zinc-950 border-t border-zinc-900">
                    <div className="max-w-7xl mx-auto px-6">
                        <div className="text-center mb-16">
                            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">Everything you need to run a world-class clinic.</h2>
                            <p className="text-zinc-400 max-w-2xl mx-auto">Replace fragmented tools with one cohesive operating system.</p>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Card 1: Scheduling */}
                            <div className="bg-[#09090b] border border-zinc-800 p-8 rounded-2xl md:col-span-2 relative overflow-hidden group hover:border-zinc-700 transition-colors">
                                <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                                    <Calendar size={120} className="text-[#E50914]" />
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-2">Smart Scheduling</h3>
                                <p className="text-zinc-400 mb-6 max-w-md">Drag-and-drop shifts, handle swaps automatically, and ensure 24/7 coverage without the headache. AI detects conflicts instantly.</p>
                                <div className="flex gap-2">
                                    <span className="px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs text-zinc-300">Auto-assign</span>
                                    <span className="px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs text-zinc-300">Conflict detection</span>
                                </div>
                            </div>
                            
                            {/* Card 2: Staff */}
                            <div className="bg-[#09090b] border border-zinc-800 p-8 rounded-2xl relative overflow-hidden group hover:border-zinc-700 transition-colors">
                                <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-[#E50914] rounded-full blur-[50px] opacity-20"></div>
                                <Users size={40} className="text-white mb-4" />
                                <h3 className="text-xl font-bold text-white mb-2">Staff Management</h3>
                                <p className="text-zinc-400 text-sm">Digital onboarding, KYC storage, and performance tracking in one place.</p>
                            </div>

                            {/* Card 3: Payroll */}
                            <div className="bg-[#09090b] border border-zinc-800 p-8 rounded-2xl relative overflow-hidden group hover:border-zinc-700 transition-colors">
                                <Wallet size={40} className="text-white mb-4" />
                                <h3 className="text-xl font-bold text-white mb-2">Instant Payroll</h3>
                                <p className="text-zinc-400 text-sm">Convert attendance logs to payroll reports in a single click. M-Pesa ready.</p>
                            </div>
                            
                            {/* Card 4: Analytics */}
                            <div className="bg-[#09090b] border border-zinc-800 p-8 rounded-2xl md:col-span-2 relative overflow-hidden group hover:border-zinc-700 transition-colors">
                                <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                                    <BarChart size={120} className="text-[#E50914]" />
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-2">Real-time Analytics</h3>
                                <p className="text-zinc-400 mb-6 max-w-md">Visualize labor costs, attendance trends, and facility performance instantly.</p>
                                <div className="w-full h-32 bg-zinc-900/50 rounded-lg border border-zinc-800 mt-4 relative overflow-hidden">
                                    <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between px-4 pb-2 h-full">
                                        <div className="w-8 bg-zinc-800 h-[40%] rounded-t"></div>
                                        <div className="w-8 bg-zinc-800 h-[70%] rounded-t"></div>
                                        <div className="w-8 bg-[#E50914] h-[50%] rounded-t opacity-80"></div>
                                        <div className="w-8 bg-zinc-800 h-[85%] rounded-t"></div>
                                        <div className="w-8 bg-zinc-800 h-[60%] rounded-t"></div>
                                        <div className="w-8 bg-[#E50914] h-[75%] rounded-t opacity-80"></div>
                                    </div>
                                </div>
                            </div>

                             {/* Card 5: AI */}
                             <div className="bg-[#09090b] border border-zinc-800 p-8 rounded-2xl relative overflow-hidden group hover:border-zinc-700 transition-colors">
                                <Zap size={40} className="text-[#E50914] mb-4" />
                                <h3 className="text-xl font-bold text-white mb-2">Gemini AI Assistant</h3>
                                <p className="text-zinc-400 text-sm">Draft policies, analyze documents, and answer HR queries instantly with AI.</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* DEEP DIVE SECTION */}
                <section className="py-24 bg-black">
                    <div className="max-w-7xl mx-auto px-6">
                        <div className="flex flex-col md:flex-row items-center gap-16 mb-24">
                            <div className="flex-1">
                                <Badge color="red" className="mb-4">Geofencing Technology</Badge>
                                <h2 className="text-4xl font-bold text-white mb-4">Precision Attendance.</h2>
                                <p className="text-zinc-400 text-lg leading-relaxed mb-6">
                                    Eliminate time theft. Staff can only clock in when they are physically within your facility's geofence. GPS-verified attendance logs ensure you pay for actual work hours, not estimates.
                                </p>
                                <ul className="space-y-4">
                                    <li className="flex items-center gap-3 text-zinc-300"><CheckCircle className="text-[#E50914]" size={20}/> <span className="font-medium text-white">GPS Coordinate Validation</span></li>
                                    <li className="flex items-center gap-3 text-zinc-300"><CheckCircle className="text-[#E50914]" size={20}/> <span className="font-medium text-white">Biometric Integration Ready</span></li>
                                    <li className="flex items-center gap-3 text-zinc-300"><CheckCircle className="text-[#E50914]" size={20}/> <span className="font-medium text-white">Automatic Lateness Flags</span></li>
                                </ul>
                            </div>
                            <div className="flex-1 relative">
                                <div className="absolute inset-0 bg-gradient-to-r from-[#E50914] to-purple-900 blur-[100px] opacity-20"></div>
                                <div className="relative bg-[#09090b] border border-zinc-800 rounded-2xl p-6 aspect-square flex items-center justify-center">
                                    {/* Abstract Map visual */}
                                    <div className="w-64 h-64 rounded-full border border-zinc-800 flex items-center justify-center relative bg-black/50">
                                        <div className="w-48 h-48 rounded-full border-2 border-[#E50914] border-dashed animate-[spin_10s_linear_infinite] flex items-center justify-center relative"></div>
                                        <div className="w-4 h-4 bg-[#E50914] rounded-full absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 shadow-[0_0_20px_#E50914]"></div>
                                        <div className="w-32 h-32 bg-[#E50914]/10 rounded-full absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-ping"></div>
                                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 mt-16 ml-16 bg-zinc-900 px-3 py-1 rounded-md border border-zinc-700 text-xs text-white shadow-lg flex items-center gap-2">
                                            <div className="w-2 h-2 bg-green-500 rounded-full"></div> Located
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
                
                {/* BUNDLE PROMO */}
                <section className="py-24 bg-zinc-900 border-y border-zinc-800 relative overflow-hidden">
                    <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10"></div>
                    <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
                        <div className="inline-flex items-center gap-2 bg-black/50 border border-zinc-700 rounded-full px-4 py-1 text-sm text-zinc-300 mb-6">
                            <Layers size={14} className="text-[#E50914]"/> Best Value for Hospitals
                        </div>
                        <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">The Power of the Bundle.</h2>
                        <p className="text-xl text-zinc-400 mb-8 max-w-2xl mx-auto">Get <span className="text-white font-bold">HURE Core (HR)</span> + <span className="text-white font-bold">HURE Care (EMR)</span> together and save 15%. A unified platform for clinical and administrative excellence.</p>
                        <button onClick={() => setView(AppView.ONBOARDING)} className="bg-white text-black px-8 py-4 rounded font-bold text-lg hover:bg-zinc-200 transition-colors shadow-xl">Get the Bundle</button>
                    </div>
                </section>

                {/* FOOTER */}
                <footer className="bg-black py-16 border-t border-zinc-900">
                    <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
                        <div>
                            <div className="text-xl font-bold tracking-tight text-white uppercase flex items-center gap-2 mb-6">
                                <div className="w-6 h-6 bg-[#E50914] rounded flex items-center justify-center text-xs">H</div> HURE CORE
                            </div>
                            <p className="text-zinc-600 text-sm mb-4">Empowering healthcare providers with intelligent workforce management.</p>
                            <div className="flex gap-4">
                                <div className="w-8 h-8 rounded bg-zinc-900 flex items-center justify-center text-zinc-500 hover:bg-zinc-800 cursor-pointer"><Globe size={16}/></div>
                            </div>
                        </div>
                        <div>
                            <h4 className="text-white font-bold mb-4">Product</h4>
                            <ul className="space-y-3 text-zinc-500 text-sm">
                                <li><a href="#" className="hover:text-white transition-colors">Core Features</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Care EMR</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Pricing</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Enterprise</a></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-white font-bold mb-4">Company</h4>
                            <ul className="space-y-3 text-zinc-500 text-sm">
                                <li><a href="#" className="hover:text-white transition-colors">About Us</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Careers</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
                            </ul>
                        </div>
                        <div className="text-right">
                             <p className="text-zinc-500 text-sm mb-2">Designed for Kenya 🇰🇪</p>
                             <p className="text-zinc-700 text-xs">© 2024 Hure Core Inc.<br/>Nairobi, Kenya.</p>
                        </div>
                    </div>
                </footer>
             </>
        )}
      </div>
  );
};

export default App;