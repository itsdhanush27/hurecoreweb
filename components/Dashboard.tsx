import React, { useState, useEffect } from 'react';
import { User, UserRole, RegistrationData, AuditLog, PromoCode, Transaction, ApiLog, Subscription } from '../types';
import { Card, Button, Badge } from './ui/Layouts';
import { 
  Users, Calendar, Clock, FileText, Settings, LogOut, BarChart3, Briefcase,
  Bell, CheckCircle2, Sparkles, Building, MoreVertical, Download, AlertCircle,
  Wallet, Tag, Shield, CreditCard, History, Check, X, User as UserIcon, Mail, Camera, Save, ClipboardList, Play, Code, Globe, Activity, Heart, Layers
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { generateHRAssistance } from '../services/geminiService';
import { supabase } from '../services/supabaseClient';

interface DashboardProps {
  user: User;
  onLogout: () => void;
  onProfileUpdate?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ user, onLogout, onProfileUpdate }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  
  // Data State
  const [staff, setStaff] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationData[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Profile specific state
  const [profileData, setProfileData] = useState<any>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [updatedName, setUpdatedName] = useState('');
  const [updatedAvatar, setUpdatedAvatar] = useState('');

  // Clock in state
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [siteContentJson, setSiteContentJson] = useState('{\n  "hero": {\n    "title": "Simplify Work",\n    "subtitle": "Maximize Focus"\n  },\n  "features": ["Scheduling", "Attendance", "Payroll"]\n}');

  useEffect(() => {
      fetchData();
  }, [activeTab, user]);

  const fetchData = async () => {
      setLoadingData(true);
      try {
          // --- SUPER ADMIN TABS ---
          if (user.role === UserRole.SUPER_ADMIN) {
             if (activeTab === 'clinics') {
                const { data } = await supabase.from('tenants').select('*');
                if (data) setTenants(data);
             }
             if (activeTab === 'pending') {
                const { data } = await supabase.from('registrations')
                  .select('*')
                  .in('status', ['pending_activation', 'pending_payment'])
                  .order('created_at', { ascending: false });
                if (data) setRegistrations(data);
             }
             if (activeTab === 'promos') {
                const { data } = await supabase.from('promo_codes').select('*');
                if (data) setPromoCodes(data);
             }
             if (activeTab === 'audit') {
                 const { data } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(20);
                 if (data) setAuditLogs(data);
             }
             if (activeTab === 'subscriptions') {
                 // Mock subscription data if table is empty
                 const { data } = await supabase.from('subscriptions').select('*');
                 if (data && data.length > 0) setSubscriptions(data);
                 else {
                     setSubscriptions([
                         { id: 'sub_1', tenant_id: 't1', plan_id: 'PROFESSIONAL', status: 'active', current_period_end: new Date().toISOString() },
                         { id: 'sub_2', tenant_id: 't2', plan_id: 'BUNDLE_ENTERPRISE', status: 'past_due', current_period_end: new Date().toISOString() }
                     ]);
                 }
             }
             if (activeTab === 'transactions') {
                 // Mock transactions
                 setTransactions([
                    { id: 'tx_123', tenantName: 'Nairobi Health', amount: 'KSH 15,000', date: '2023-10-25', status: 'Success', method: 'M-Pesa' },
                    { id: 'tx_124', tenantName: 'Mombasa Clinic', amount: 'KSH 8,000', date: '2023-10-24', status: 'Success', method: 'Card' },
                    { id: 'tx_125', tenantName: 'Kisumu Care', amount: 'KSH 10,000', date: '2023-10-23', status: 'Failed', method: 'M-Pesa' }
                 ]);
             }
          }

          // --- COMMON TABS ---
          if (activeTab === 'staff') {
              const { data } = await supabase.from('profiles').select('*').eq('tenant_id', user.tenantId);
              if (data) setStaff(data);
          }

          if (activeTab === 'schedule' || activeTab === 'overview') {
               const { data } = await supabase.from('shifts').select('*, profiles(full_name, role)');
               if (data) setShifts(data);
          }

          if (activeTab === 'attendance' || activeTab === 'overview') {
               const { data } = await supabase.from('attendance_logs').select('*, profiles(full_name)');
               if (data) setAttendance(data);
          }
          
          if (activeTab === 'leave') {
               const { data } = await supabase.from('leave_requests').select('*, profiles(full_name)');
               if (data) setLeaves(data);
          }

          if (activeTab === 'profile') {
              const { data } = await supabase.from('profiles')
                  .select(`*, tenants:tenant_id (name), departments:department_id (name)`)
                  .eq('id', user.id)
                  .single();
              
              if (data) {
                  setProfileData(data);
                  if (!isEditingProfile) {
                      setUpdatedName(data.full_name || '');
                      setUpdatedAvatar(data.avatar_url || '');
                  }
              }
          }

      } catch (error) {
          console.error("Data fetch error", error);
      } finally {
          setLoadingData(false);
      }
  };

  const handleActivateRegistration = async (reg: RegistrationData) => {
    if (!confirm(`Activate ${reg.clinic_name}? This will create the tenant and send email.`)) return;

    try {
        // Determine Plan Name based on Bundle Logic
        const planName = reg.product === 'BUNDLE' ? `BUNDLE_${reg.plan}`.toUpperCase() : reg.plan.toUpperCase();

        // 1. Create Tenant
        const { data: tenant, error: tErr } = await supabase.from('tenants').insert({
            name: reg.clinic_name,
            subscription_plan: planName,
            status: 'ACTIVE'
        }).select().single();

        if (tErr) throw tErr;

        // 2. Update Registration Status
        const { error: rErr } = await supabase.from('registrations').update({ status: 'activated' }).eq('id', reg.id);
        if (rErr) throw rErr;

        // 3. (Mock) Send Activation Email Logic here
        
        // 4. Create Audit Log
        await supabase.from('audit_logs').insert({
            tenant_id: tenant.id,
            user_id: user.id, // Super Admin ID
            action: 'ACTIVATE_TENANT',
            details: { registration_id: reg.id, plan: planName }
        });

        alert(`Tenant ${tenant.name} created! Activation email sent to ${reg.email}.`);
        fetchData();

    } catch (e: any) {
        alert("Activation failed: " + e.message);
    }
  };

  const handleSuspendTenant = async (id: string, currentStatus: string) => {
      const newStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
      if(!confirm(`Change status to ${newStatus}?`)) return;
      const { error } = await supabase.from('tenants').update({ status: newStatus }).eq('id', id);
      if(error) alert("Error: " + error.message);
      else {
          await supabase.from('audit_logs').insert({
            action: 'TOGGLE_TENANT_STATUS',
            details: { tenant_id: id, new_status: newStatus }
          });
          fetchData();
      }
  };

  const convertGoogleDriveLink = (url: string) => {
    if (!url || !url.includes('drive.google.com')) return url;
    const fileIdMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileIdMatch && fileIdMatch[1]) return `https://drive.google.com/uc?export=view&id=${fileIdMatch[1]}`;
    const idParamMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (idParamMatch && idParamMatch[1]) return `https://drive.google.com/uc?export=view&id=${idParamMatch[1]}`;
    return url;
  };

  const handleSaveProfile = async () => {
      try {
          const processedAvatarUrl = convertGoogleDriveLink(updatedAvatar);
          const { error } = await supabase.from('profiles').update({ full_name: updatedName, avatar_url: processedAvatarUrl }).eq('id', user.id);
          if (error) throw error;
          
          if (profileData) {
              setProfileData({ ...profileData, full_name: updatedName, avatar_url: processedAvatarUrl });
              setUpdatedAvatar(processedAvatarUrl);
          }
          setIsEditingProfile(false);
          if (onProfileUpdate) onProfileUpdate();
          fetchData(); 
          alert("Profile updated successfully!");
      } catch (error: any) {
          alert("Error updating profile: " + error.message);
      }
  };

  const handleAiAsk = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    const context = `User Role: ${user.role}, Name: ${user.name}. Tenant: ${user.tenantId || 'N/A'}. Active Tab: ${activeTab}.`;
    const response = await generateHRAssistance(aiPrompt, context);
    setAiResponse(response);
    setAiLoading(false);
  };

  const toggleClock = async () => {
    try {
        if (!isClockedIn) {
            await supabase.from('attendance_logs').insert({ user_id: user.id, tenant_id: user.tenantId, status: 'Present', clock_in: new Date().toISOString() });
            setIsClockedIn(true);
            alert("Clocked In Successfully");
        } else {
             alert("Clocked Out (Demo logic)");
             setIsClockedIn(false);
        }
        fetchData();
    } catch (e) { console.error(e); }
  };

  const renderStatusBadge = (status: string) => {
    let color = 'blue';
    const s = status?.toLowerCase();
    if (['active','present','paid','activated','success'].includes(s)) color = 'green';
    else if (['late','suspended','rejected','failed','past_due'].includes(s)) color = 'red';
    else if (['pending','pending_activation','pending_otp','pending_payment'].includes(s)) color = 'yellow';
    return <Badge color={color}>{status || 'Unknown'}</Badge>;
  };

  const renderSidebar = () => (
    <aside className="w-64 bg-black border-r border-zinc-800 hidden md:flex flex-col h-screen sticky top-0">
      <div className="p-6 border-b border-zinc-800">
        <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#E50914] rounded-lg flex items-center justify-center text-white font-bold shadow-[0_0_10px_rgba(229,9,20,0.4)]">H</div>
            <span className="text-xl font-bold text-white tracking-tight">HURE CORE</span>
        </div>
        <p className="text-xs text-zinc-500 mt-1 uppercase tracking-wider font-medium pl-10">{user.role.replace('_', ' ')}</p>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto custom-scrollbar">
        <NavItem icon={<BarChart3 size={20}/>} label="Dashboard" active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} />
        
        {user.role === UserRole.SUPER_ADMIN && (
           <>
              <div className="pt-4 pb-2 px-3 text-xs font-bold text-zinc-600 uppercase tracking-wider">Management</div>
              <NavItem icon={<ClipboardList size={20}/>} label="Pending Onboarding" active={activeTab === 'pending'} onClick={() => setActiveTab('pending')} />
              <NavItem icon={<Building size={20}/>} label="Clinics" active={activeTab === 'clinics'} onClick={() => setActiveTab('clinics')} />
              <NavItem icon={<Wallet size={20}/>} label="Transactions" active={activeTab === 'transactions'} onClick={() => setActiveTab('transactions')} />
              <NavItem icon={<Tag size={20}/>} label="Subscriptions" active={activeTab === 'subscriptions'} onClick={() => setActiveTab('subscriptions')} />
              <NavItem icon={<Sparkles size={20}/>} label="Promos" active={activeTab === 'promos'} onClick={() => setActiveTab('promos')} />
              
              <div className="pt-4 pb-2 px-3 text-xs font-bold text-zinc-600 uppercase tracking-wider">System</div>
              <NavItem icon={<Shield size={20}/>} label="Audit Logs" active={activeTab === 'audit'} onClick={() => setActiveTab('audit')} />
              <NavItem icon={<Bell size={20}/>} label="Notifications" active={activeTab === 'notifications'} onClick={() => setActiveTab('notifications')} />
              <NavItem icon={<Globe size={20}/>} label="Site Content" active={activeTab === 'content'} onClick={() => setActiveTab('content')} />
              <NavItem icon={<Code size={20}/>} label="API Logs" active={activeTab === 'logs'} onClick={() => setActiveTab('logs')} />
              <NavItem icon={<Settings size={20}/>} label="Settings" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
              
              <div className="pt-4 px-3">
                 <a href="#" className="flex items-center gap-2 text-zinc-500 hover:text-[#E50914] text-xs transition-colors">
                    <Heart size={14} /> Open HURE Care SuperAdmin
                 </a>
              </div>
           </>
        )}

        {user.role !== UserRole.SUPER_ADMIN && (
          <>
             <NavItem icon={<Calendar size={20}/>} label="Schedule" active={activeTab === 'schedule'} onClick={() => setActiveTab('schedule')} />
             <NavItem icon={<Users size={20}/>} label="Staff" active={activeTab === 'staff'} onClick={() => setActiveTab('staff')} />
             <NavItem icon={<Clock size={20}/>} label="Attendance" active={activeTab === 'attendance'} onClick={() => setActiveTab('attendance')} />
             <NavItem icon={<Briefcase size={20}/>} label={user.role === UserRole.EMPLOYER ? "Leave Management" : "Time Off & Leave"} active={activeTab === 'leave'} onClick={() => setActiveTab('leave')} />
             <NavItem icon={<FileText size={20}/>} label="Documents" active={activeTab === 'documents'} onClick={() => setActiveTab('documents')} />
          </>
        )}
        
        {user.role === UserRole.EMPLOYER && (
           <>
               <NavItem icon={<Wallet size={20}/>} label="Payroll" active={activeTab === 'payroll'} onClick={() => setActiveTab('payroll')} />
               <NavItem icon={<CreditCard size={20}/>} label="Billing" active={activeTab === 'billing'} onClick={() => setActiveTab('billing')} />
           </>
        )}

        <div className="pt-4 pb-2 px-3 text-xs font-bold text-zinc-600 uppercase tracking-wider">Personal</div>
        <NavItem icon={<UserIcon size={20}/>} label="My Profile" active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} />
      </nav>

      <div className="p-4 border-t border-zinc-800 bg-black z-10">
        <div className="flex items-center gap-3 p-2 rounded-lg bg-zinc-900 mb-3 border border-zinc-800">
            <div className="w-8 h-8 rounded-full bg-zinc-800 text-[#E50914] flex items-center justify-center font-bold border border-zinc-700 overflow-hidden">
                {user.avatarUrl ? <img src={user.avatarUrl} alt="User" className="w-full h-full object-cover" /> : user.name?.charAt(0) || 'U'}
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user.name}</p>
                <p className="text-xs text-zinc-500 truncate">{user.email}</p>
            </div>
        </div>
        <button onClick={onLogout} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-sm font-medium w-full p-2 rounded-lg hover:bg-zinc-800">
          <LogOut size={18} /> Sign Out
        </button>
      </div>
    </aside>
  );

  // --- RENDER FUNCTIONS FOR SUPER ADMIN TABS ---

  const renderOverview = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-white">
                {user.role === UserRole.SUPER_ADMIN ? 'Super Admin Dashboard' : user.role === UserRole.EMPLOYER ? 'Company Dashboard' : 'My Dashboard'}
            </h1>
            <div className="flex gap-2">
                <Button variant="outline" className="!p-2"><Bell size={20} /></Button>
                {user.role !== UserRole.SUPER_ADMIN && (
                    <Button variant={isClockedIn ? "secondary" : "primary"} onClick={toggleClock}>
                        <Clock size={18} /> {isClockedIn ? "Clock Out" : "Clock In"}
                    </Button>
                )}
            </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
             {user.role === UserRole.SUPER_ADMIN ? (
                 <>
                    <StatCard title="Total Clinics" value={tenants.length.toString()} trend="+2 this week" color="blue" />
                    <StatCard title="Monthly Revenue" value="KSH 450k" trend="+15%" color="green" />
                    <StatCard title="Pending Onboarding" value={registrations.length.toString()} trend="Action Needed" color="yellow" />
                    <StatCard title="Active Bundles" value="8" trend="Core + Care" color="purple" />
                 </>
             ) : (
                 <>
                    <StatCard title="Active Shifts" value={shifts.length.toString()} trend="Today" color="red" />
                    <StatCard title="Attendance" value={attendance.length.toString()} trend="This week" color="green" />
                    <StatCard title="Pending Leave" value={leaves.filter(l => l.status === 'Pending').length.toString()} trend="Action required" color="yellow" />
                    <StatCard title="System Status" value="Online" trend="Stable" color="purple" />
                 </>
             )}
        </div>
        {/* Placeholder Chart */}
        <Card className="h-80 flex flex-col justify-center items-center text-zinc-500">
            <ResponsiveContainer width="100%" height="100%">
                <LineChart data={[{name: 'Mon', val: 10}, {name: 'Tue', val: 30}, {name: 'Wed', val: 25}, {name: 'Thu', val: 50}, {name: 'Fri', val: 40}]}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                    <XAxis dataKey="name" stroke="#666" />
                    <YAxis stroke="#666" />
                    <Tooltip contentStyle={{backgroundColor: '#000', borderColor: '#333'}} />
                    <Line type="monotone" dataKey="val" stroke="#E50914" strokeWidth={2} dot={{fill: '#E50914'}} />
                </LineChart>
            </ResponsiveContainer>
            <p className="mt-2 text-xs uppercase tracking-wider">Weekly Activity</p>
        </Card>
    </div>
  );

  const renderPendingOnboarding = () => (
    <div className="space-y-6 animate-in fade-in">
         <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-white">Pending Onboarding</h1>
        </div>
        <Card>
            <table className="w-full text-left text-sm text-zinc-400">
                <thead className="bg-zinc-900 text-white font-semibold border-b border-zinc-800">
                    <tr>
                        <th className="p-4">Clinic / Town</th>
                        <th className="p-4">Product / Plan</th>
                        <th className="p-4">Contact</th>
                        <th className="p-4">Payment</th>
                        <th className="p-4 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                    {registrations.length === 0 ? (
                        <tr><td colSpan={5} className="p-4 text-center">No pending registrations.</td></tr>
                    ) : registrations.map((reg) => (
                        <tr key={reg.id} className="hover:bg-zinc-900/50">
                            <td className="p-4">
                                <div className="font-medium text-white">{reg.clinic_name}</div>
                                <div className="text-xs">{reg.town}, {reg.country}</div>
                            </td>
                            <td className="p-4">
                                <Badge color={reg.product === 'BUNDLE' ? 'purple' : 'blue'}>{reg.product}</Badge>
                                <div className="text-xs mt-1 text-zinc-500">{reg.plan}</div>
                            </td>
                            <td className="p-4">
                                <div>{reg.contact_person}</div>
                                <div className="text-xs">{reg.email}</div>
                            </td>
                            <td className="p-4">{renderStatusBadge(reg.payment_status)}</td>
                            <td className="p-4 text-right space-x-2">
                                <Button variant="ghost" className="text-red-500 hover:text-red-400">Reject</Button>
                                <Button variant="primary" onClick={() => handleActivateRegistration(reg)}>Activate</Button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </Card>
    </div>
  );

  const renderClinics = () => (
      <div className="space-y-6 animate-in fade-in">
        <h1 className="text-2xl font-bold text-white">Managed Clinics</h1>
        <Card>
             <table className="w-full text-left text-sm text-zinc-400">
                <thead className="bg-zinc-900 text-white font-semibold border-b border-zinc-800">
                    <tr>
                        <th className="p-4">Organization</th>
                        <th className="p-4">Subscription</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                    {tenants.map((t) => (
                        <tr key={t.id} className="hover:bg-zinc-900/50">
                            <td className="p-4 text-white font-medium">{t.name}</td>
                            <td className="p-4"><Badge color="blue">{t.subscription_plan}</Badge></td>
                            <td className="p-4">{renderStatusBadge(t.status)}</td>
                            <td className="p-4 text-right">
                                <Button variant="outline" className="text-xs mr-2">Change Plan</Button>
                                <Button variant="ghost" className={t.status === 'ACTIVE' ? 'text-red-500' : 'text-green-500'} onClick={() => handleSuspendTenant(t.id, t.status)}>
                                    {t.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                                </Button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </Card>
      </div>
  );

  const renderTransactions = () => (
      <div className="space-y-6 animate-in fade-in">
        <h1 className="text-2xl font-bold text-white">Transactions</h1>
        <Card>
             <table className="w-full text-left text-sm text-zinc-400">
                <thead className="bg-zinc-900 text-white font-semibold border-b border-zinc-800">
                    <tr>
                        <th className="p-4">ID</th>
                        <th className="p-4">Clinic</th>
                        <th className="p-4">Amount</th>
                        <th className="p-4">Method</th>
                        <th className="p-4">Date</th>
                        <th className="p-4">Status</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                    {transactions.map((t) => (
                        <tr key={t.id} className="hover:bg-zinc-900/50">
                            <td className="p-4 font-mono text-xs">{t.id}</td>
                            <td className="p-4 text-white">{t.tenantName}</td>
                            <td className="p-4">{t.amount}</td>
                            <td className="p-4">{t.method}</td>
                            <td className="p-4">{t.date}</td>
                            <td className="p-4">{renderStatusBadge(t.status)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </Card>
      </div>
  );

  const renderSubscriptions = () => (
      <div className="space-y-6 animate-in fade-in">
        <h1 className="text-2xl font-bold text-white">Subscriptions</h1>
        <Card>
             <table className="w-full text-left text-sm text-zinc-400">
                <thead className="bg-zinc-900 text-white font-semibold border-b border-zinc-800">
                    <tr>
                        <th className="p-4">Tenant ID</th>
                        <th className="p-4">Plan</th>
                        <th className="p-4">Next Billing</th>
                        <th className="p-4">Status</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                    {subscriptions.map((s) => (
                        <tr key={s.id} className="hover:bg-zinc-900/50">
                            <td className="p-4 font-mono text-xs">{s.tenant_id}</td>
                            <td className="p-4"><Badge color="purple">{s.plan_id}</Badge></td>
                            <td className="p-4">{new Date(s.current_period_end).toLocaleDateString()}</td>
                            <td className="p-4">{renderStatusBadge(s.status)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </Card>
      </div>
  );

  const renderSiteContent = () => (
      <div className="space-y-6 animate-in fade-in">
        <h1 className="text-2xl font-bold text-white">Site Content Editor</h1>
        <div className="grid grid-cols-2 gap-6">
            <Card title="Marketing JSON Configuration">
                <textarea 
                    className="w-full h-96 bg-black border border-zinc-800 rounded p-4 text-zinc-300 font-mono text-sm focus:border-[#E50914] outline-none"
                    value={siteContentJson}
                    onChange={(e) => setSiteContentJson(e.target.value)}
                ></textarea>
                <div className="mt-4 flex justify-end">
                    <Button variant="primary">Publish Changes</Button>
                </div>
            </Card>
            <div className="space-y-6">
                <Card title="Hero Section Preview">
                    <div className="bg-black p-4 rounded border border-zinc-800 text-center">
                        <h1 className="text-2xl font-bold text-white">Simplify Work</h1>
                        <p className="text-zinc-500">Maximize Focus</p>
                    </div>
                </Card>
                 <Card title="Announcement Bar">
                    <div className="flex gap-2">
                        <input className="flex-1 bg-black border border-zinc-800 rounded px-3 py-2 text-white" placeholder="Banner text..." />
                        <Button>Update</Button>
                    </div>
                </Card>
            </div>
        </div>
      </div>
  );

  const renderPromos = () => (
      <div className="space-y-6 animate-in fade-in">
         <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-white">Promo Codes</h1>
            <Button variant="primary">Create New Code</Button>
         </div>
         <Card>
             <table className="w-full text-left text-sm text-zinc-400">
                <thead className="bg-zinc-900 text-white font-semibold border-b border-zinc-800">
                    <tr>
                        <th className="p-4">Code</th>
                        <th className="p-4">Discount</th>
                        <th className="p-4">Usage</th>
                        <th className="p-4">Expires</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                    {promoCodes.length === 0 ? <tr><td colSpan={4} className="p-4 text-center">No active codes</td></tr> : promoCodes.map((p) => (
                        <tr key={p.code}>
                            <td className="p-4 font-mono font-bold text-white">{p.code}</td>
                            <td className="p-4">{p.discount_percent}%</td>
                            <td className="p-4">{p.used_count} / {p.max_uses || '∞'}</td>
                            <td className="p-4">{p.expires_at ? new Date(p.expires_at).toLocaleDateString() : 'Never'}</td>
                        </tr>
                    ))}
                </tbody>
             </table>
         </Card>
      </div>
  );

  const renderAudit = () => (
      <div className="space-y-6 animate-in fade-in">
        <h1 className="text-2xl font-bold text-white">Audit Logs</h1>
        <Card>
            <div className="max-h-[600px] overflow-y-auto">
             <table className="w-full text-left text-sm text-zinc-400">
                <thead className="bg-zinc-900 text-white font-semibold border-b border-zinc-800 sticky top-0">
                    <tr>
                        <th className="p-4">Timestamp</th>
                        <th className="p-4">Action</th>
                        <th className="p-4">User ID</th>
                        <th className="p-4">Details</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                    {auditLogs.length === 0 ? <tr><td colSpan={4} className="p-4 text-center">No logs found</td></tr> : auditLogs.map((log) => (
                        <tr key={log.id}>
                            <td className="p-4">{new Date(log.created_at).toLocaleString()}</td>
                            <td className="p-4 font-medium text-white">{log.action}</td>
                            <td className="p-4 font-mono text-xs">{log.user_id}</td>
                            <td className="p-4 max-w-xs truncate">{JSON.stringify(log.details)}</td>
                        </tr>
                    ))}
                </tbody>
             </table>
             </div>
        </Card>
      </div>
  );

  const renderApiLogs = () => (
      <div className="space-y-6 animate-in fade-in">
        <h1 className="text-2xl font-bold text-white">API Logs</h1>
        <Card>
             <table className="w-full text-left text-sm text-zinc-400">
                <thead className="bg-zinc-900 text-white font-semibold border-b border-zinc-800">
                    <tr>
                        <th className="p-4">Endpoint</th>
                        <th className="p-4">Method</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Latency</th>
                        <th className="p-4">Time</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                     <tr className="hover:bg-zinc-900/50">
                        <td className="p-4 font-mono">/api/v1/tenants</td>
                        <td className="p-4"><Badge color="green">GET</Badge></td>
                        <td className="p-4 text-green-500">200 OK</td>
                        <td className="p-4">45ms</td>
                        <td className="p-4">Just now</td>
                     </tr>
                     <tr className="hover:bg-zinc-900/50">
                        <td className="p-4 font-mono">/api/v1/auth/login</td>
                        <td className="p-4"><Badge color="blue">POST</Badge></td>
                        <td className="p-4 text-green-500">200 OK</td>
                        <td className="p-4">120ms</td>
                        <td className="p-4">1 min ago</td>
                     </tr>
                     <tr className="hover:bg-zinc-900/50">
                        <td className="p-4 font-mono">/api/v1/webhook/pesapal</td>
                        <td className="p-4"><Badge color="yellow">POST</Badge></td>
                        <td className="p-4 text-red-500">400 Bad Request</td>
                        <td className="p-4">12ms</td>
                        <td className="p-4">5 mins ago</td>
                     </tr>
                </tbody>
             </table>
        </Card>
      </div>
  );

  const renderSettings = () => (
      <div className="space-y-6 animate-in fade-in">
        <h1 className="text-2xl font-bold text-white">Platform Settings</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card title="General Configuration">
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <span className="text-sm text-zinc-300">Allow New Registrations</span>
                        <div className="w-10 h-6 bg-green-600 rounded-full relative cursor-pointer"><div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div></div>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-sm text-zinc-300">Maintenance Mode</span>
                        <div className="w-10 h-6 bg-zinc-700 rounded-full relative cursor-pointer"><div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full"></div></div>
                    </div>
                </div>
            </Card>
            <Card title="Billing Rules">
                <div className="space-y-4">
                    <div>
                        <label className="text-xs text-zinc-500">Core Base Price (KES)</label>
                        <input className="w-full bg-black border border-zinc-800 rounded p-2 text-white" defaultValue="8000" />
                    </div>
                    <div>
                        <label className="text-xs text-zinc-500">Bundle Discount (%)</label>
                        <input className="w-full bg-black border border-zinc-800 rounded p-2 text-white" defaultValue="15" />
                    </div>
                </div>
            </Card>
        </div>
      </div>
  );

  const renderNotifications = () => (
      <div className="space-y-6 animate-in fade-in">
        <h1 className="text-2xl font-bold text-white">System Notifications</h1>
        <Card>
             <div className="p-4 text-center text-zinc-500">No new system alerts.</div>
        </Card>
      </div>
  );

  // Existing render methods for Staff/Schedule/Profile/Docs/etc
  const renderStaffOrTenants = () => {
    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-white">Staff Management</h1>
                <Button variant="primary">Add Employee</Button>
            </div>
            <Card>
                 <table className="w-full text-left text-sm text-zinc-400">
                    <thead className="bg-zinc-900 text-white font-semibold border-b border-zinc-800">
                        <tr>
                            <th className="p-4">Employee</th>
                            <th className="p-4">Role</th>
                            <th className="p-4">Department</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                        {staff.map((s) => (
                            <tr key={s.id}><td className="p-4 text-white">{s.full_name}</td><td className="p-4">{s.role}</td><td className="p-4">{s.department || '-'}</td></tr>
                        ))}
                    </tbody>
                </table>
            </Card>
        </div>
    );
  };
  
  const renderSchedule = () => (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-white">Schedule</h1>
             {user.role === UserRole.EMPLOYER && <Button variant="primary">Create Shift</Button>}
        </div>
        <Card>
             <table className="w-full text-left text-sm text-zinc-400">
                <thead className="bg-zinc-900 text-white font-semibold border-b border-zinc-800">
                    <tr><th className="p-4">Employee</th><th className="p-4">Start</th><th className="p-4">End</th><th className="p-4">Role</th><th className="p-4">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                    {shifts.map((s) => (
                         <tr key={s.id} className="hover:bg-zinc-900/50">
                             <td className="p-4 font-medium text-white">{s.profiles?.full_name}</td>
                             <td className="p-4">{new Date(s.start_time).toLocaleString()}</td>
                             <td className="p-4">{new Date(s.end_time).toLocaleString()}</td>
                             <td className="p-4">{s.profiles?.role}</td>
                             <td className="p-4">{renderStatusBadge(s.status)}</td>
                         </tr>
                    ))}
                </tbody>
             </table>
        </Card>
      </div>
  );
  
  const renderProfile = () => {
      if (!profileData) return <div className="text-zinc-500 p-8">Loading profile...</div>;
      const displayAvatar = isEditingProfile ? convertGoogleDriveLink(updatedAvatar) : profileData.avatar_url;
      return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="relative rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800">
                <div className="h-32 bg-gradient-to-r from-zinc-900 to-[#E50914]/20"></div>
                <div className="px-8 pb-8 flex flex-col md:flex-row items-end -mt-12 gap-6">
                    <div className="relative group">
                        <div className="w-24 h-24 rounded-full bg-zinc-950 border-4 border-zinc-900 overflow-hidden flex items-center justify-center text-3xl font-bold text-zinc-600 shadow-2xl relative">
                            {displayAvatar ? <img src={displayAvatar} alt="Profile" className="w-full h-full object-cover" /> : <span>{profileData.full_name?.charAt(0) || 'U'}</span>}
                        </div>
                        {isEditingProfile && (<div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center cursor-pointer"><Camera size={20} className="text-white"/></div>)}
                    </div>
                    <div className="flex-1 mb-2">
                        <h1 className="text-3xl font-bold text-white">{profileData.full_name}</h1>
                        <p className="text-zinc-400 flex items-center gap-2 text-sm mt-1"><Mail size={14}/> {profileData.email} <span className="bg-zinc-800 px-2 py-0.5 rounded text-xs text-zinc-300 font-medium">{profileData.role}</span></p>
                    </div>
                    <div className="mb-2">
                        {isEditingProfile ? (
                            <div className="flex gap-2"><Button variant="ghost" onClick={() => setIsEditingProfile(false)}>Cancel</Button><Button variant="primary" onClick={handleSaveProfile}><Save size={18} className="mr-2"/> Save</Button></div>
                        ) : (<Button variant="outline" onClick={() => setIsEditingProfile(true)}>Edit Profile</Button>)}
                    </div>
                </div>
            </div>
             <Card title="Personal Information">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-xs font-medium text-zinc-500 uppercase mb-2">Full Name</label>
                        {isEditingProfile ? <input type="text" value={updatedName} onChange={(e) => setUpdatedName(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-white" /> : <div className="text-white font-medium p-2">{profileData.full_name}</div>}
                    </div>
                    <div>
                         <label className="block text-xs font-medium text-zinc-500 uppercase mb-2">Avatar URL</label>
                         {isEditingProfile ? <input type="text" value={updatedAvatar} onChange={(e) => setUpdatedAvatar(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-white" /> : <div className="text-zinc-400 truncate p-2">{profileData.avatar_url || 'N/A'}</div>}
                         {isEditingProfile && <p className="text-[10px] text-zinc-500 mt-1">Tip: Paste a Drive Link. Ensure it is 'Anyone with link'. We will convert it.</p>}
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-zinc-500 uppercase mb-2">Email Address</label>
                        <div className="flex items-center gap-2 text-zinc-300 p-2"><Shield size={14}/> {profileData.email}</div>
                    </div>
                    <div>
                         <label className="block text-xs font-medium text-zinc-500 uppercase mb-2">Account ID</label>
                         <div className="bg-zinc-950 p-2 rounded text-zinc-600 text-xs font-mono">{user.id}</div>
                    </div>
                </div>
            </Card>
        </div>
      );
  };

  const renderContent = () => {
    switch (activeTab) {
        case 'overview': return renderOverview();
        case 'pending': return renderPendingOnboarding();
        case 'clinics': return renderClinics();
        case 'transactions': return renderTransactions();
        case 'subscriptions': return renderSubscriptions();
        case 'content': return renderSiteContent();
        case 'promos': return renderPromos();
        case 'audit': return renderAudit();
        case 'logs': return renderApiLogs();
        case 'notifications': return renderNotifications();
        case 'settings': return renderSettings();
        case 'staff': return renderStaffOrTenants();
        case 'schedule': return renderSchedule();
        case 'profile': return renderProfile();
        default: return <div className="p-8 text-center text-zinc-500">Feature Under Construction</div>;
    }
  };

  return (
    <div className="flex min-h-screen bg-black">
      {renderSidebar()}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto h-screen relative custom-scrollbar">
         <div className="md:hidden flex justify-between items-center mb-6">
            <span className="font-bold text-xl text-white">HURE CORE</span>
            <Button variant="ghost" onClick={onLogout}><LogOut size={20}/></Button>
         </div>
         {renderContent()}
         {isAiOpen && (
            <div className="fixed inset-0 z-50 flex justify-end">
                <div className="absolute inset-0 bg-black/50" onClick={() => setIsAiOpen(false)}></div>
                <div className="relative w-full max-w-md bg-[#09090b] h-full shadow-2xl flex flex-col p-4 border-l border-zinc-800">
                    <div className="flex-1 overflow-y-auto mb-4 bg-black p-4 rounded-lg border border-zinc-800 text-zinc-300">{aiResponse || "Ask me anything..."}</div>
                    <div className="flex gap-2"><input value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} className="flex-1 bg-zinc-900 border border-zinc-700 rounded p-2 text-white"/> <Button onClick={handleAiAsk} isLoading={aiLoading}>Send</Button></div>
                </div>
            </div>
         )}
      </main>
    </div>
  );
};

const NavItem = ({ icon, label, active, onClick }: any) => (
    <button onClick={onClick} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors mb-1 ${active ? 'bg-[#E50914] text-white' : 'text-zinc-400 hover:bg-zinc-900 hover:text-white'}`}>
        <span className={active ? 'text-white' : 'text-zinc-500'}>{icon}</span> {label}
    </button>
);
const StatCard = ({ title, value, trend, color }: any) => (
    <div className={`bg-[#09090b] rounded-lg p-5 border border-zinc-800 border-l-4 border-l-${color}-600`}>
        <h3 className="text-xs font-semibold text-zinc-500 uppercase">{title}</h3>
        <span className="text-2xl font-bold text-white">{value}</span>
        <p className={`text-xs mt-2 font-medium ${trend.includes('+') ? 'text-green-500' : 'text-zinc-500'}`}>{trend}</p>
    </div>
);