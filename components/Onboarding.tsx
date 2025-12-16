import React, { useState } from 'react';
import { ProductType, PlanType } from '../types';
import { Button, Card, Badge } from './ui/Layouts';
import { CheckCircle2, Shield, Building, CreditCard, Lock, Mail, Check, Activity, Heart, Layers, ArrowLeft, ChevronLeft } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

interface OnboardingProps {
  onComplete: () => void; // Used to return to landing or login
}

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [regId, setRegId] = useState<string | null>(null);

  // Form State
  const [product, setProduct] = useState<ProductType | null>(null);
  const [plan, setPlan] = useState<PlanType>(PlanType.PROFESSIONAL);
  
  const [formData, setFormData] = useState({
      clinicName: '',
      town: '',
      country: 'Kenya',
      contactPerson: '',
      businessLicense: '',
      email: '',
      phone: '',
  });

  const [tempPassword, setTempPassword] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState(''); // In real app, this stays on server

  // STEP 1: Product Selection
  const handleProductSelect = (p: ProductType) => {
      setProduct(p);
      setStep(2);
  };

  // STEP 2: Submit Business Details
  const handleBusinessSubmit = async () => {
      setLoading(true);
      try {
          // Create pending registration in DB
          const { data, error } = await supabase.from('registrations').insert({
              clinic_name: formData.clinicName,
              town: formData.town,
              country: formData.country,
              contact_person: formData.contactPerson,
              business_license: formData.businessLicense,
              email: formData.email,
              phone: formData.phone,
              product: product,
              plan: plan,
              status: 'pending_otp'
          }).select().single();

          if (error) throw error;
          setRegId(data.id);
          setStep(3);
      } catch (err: any) {
          alert("Error: " + err.message);
      } finally {
          setLoading(false);
      }
  };

  // STEP 3: Set Temp Password
  const handleTempPassword = async () => {
      if (!tempPassword || !regId) return;
      setLoading(true);
      
      // Simulate OTP generation
      const mockOtp = Math.floor(100000 + Math.random() * 900000).toString();
      setGeneratedOtp(mockOtp);

      try {
          const { error } = await supabase.from('registrations')
              .update({ 
                  temp_password: tempPassword, // In real app, HASH THIS
                  otp_code: mockOtp
              })
              .eq('id', regId);

          if (error) throw error;
          
          // In real app, trigger Edge Function to send Email
          alert(`DEMO: Your OTP code is ${mockOtp}`); 
          setStep(4);
      } catch (err: any) {
          alert("Error: " + err.message);
      } finally {
          setLoading(false);
      }
  };

  // STEP 4: Verify OTP
  const handleVerifyOtp = async () => {
      if (otpInput !== generatedOtp) {
          alert("Invalid OTP");
          return;
      }
      setLoading(true);
      try {
          const { error } = await supabase.from('registrations')
              .update({ 
                  email_verified: true,
                  status: 'pending_payment'
              })
              .eq('id', regId);

          if (error) throw error;
          setStep(5);
      } catch (err: any) {
          alert("Error: " + err.message);
      } finally {
          setLoading(false);
      }
  };

  // STEP 5: Payment (Pesapal Mock)
  const handlePayment = async () => {
      setLoading(true);
      try {
          // Simulate Payment Gateway delay
          await new Promise(r => setTimeout(r, 2000));

          const { error } = await supabase.from('registrations')
              .update({ 
                  payment_status: 'paid',
                  status: 'pending_activation' // Ready for Super Admin
              })
              .eq('id', regId);

          if (error) throw error;
          setStep(6); // Success Screen
      } catch (err: any) {
          alert("Payment Failed: " + err.message);
      } finally {
          setLoading(false);
      }
  };

  const getPrice = () => {
      if (product === ProductType.BUNDLE) return 'KSH 15,000';
      if (product === ProductType.CORE) return 'KSH 8,000';
      return 'KSH 10,000';
  };

  // RENDER HELPERS
  const renderProductCard = (type: ProductType, icon: any, title: string, desc: string, recommended = false) => (
    <button 
        onClick={() => handleProductSelect(type)}
        className={`relative p-6 rounded-xl border text-left transition-all group flex flex-col h-full ${recommended ? 'border-[#E50914] bg-[#E50914]/5 ring-1 ring-[#E50914]' : 'border-zinc-700 hover:border-zinc-500 bg-zinc-900'}`}
    >
        {recommended && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#E50914] text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Best Value</div>}
        <div className="w-12 h-12 bg-zinc-800 rounded-lg flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform">
            {icon}
        </div>
        <h3 className="font-bold text-white text-lg">{title}</h3>
        <p className="text-sm text-zinc-400 mt-2 mb-4 flex-1">{desc}</p>
        <div className="mt-auto flex items-center text-[#E50914] font-medium text-sm">
            Select Plan <CheckCircle2 size={16} className="ml-2"/>
        </div>
    </button>
  );

  return (
    <div className="min-h-screen bg-black flex flex-col items-center pt-10 px-4 text-white pb-20">
      <div className="w-full max-w-4xl">
        
        {/* Header with Back Button */}
        <div className="mb-8">
          {/* Back Button Row */}
          <div className="flex items-center justify-between mb-6">
            <button 
              onClick={step > 1 ? () => setStep(step - 1) : onComplete}
              className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors px-3 py-2 rounded-lg hover:bg-zinc-800/50"
            >
              <ChevronLeft size={20} />
              <span className="text-sm font-medium">{step > 1 ? 'Back' : 'Exit Setup'}</span>
            </button>
            <h1 className="text-xl font-bold text-white">Setup HURE</h1>
            <div className="w-24" /> {/* Spacer for centering */}
          </div>
          
          {/* Progress Steps */}
          <div className="flex items-center justify-center gap-1">
            {['Product', 'Details', 'Password', 'Verify', 'Payment'].map((label, i) => (
              <div key={i} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div 
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                      step > i + 1 
                        ? 'bg-green-600 text-white' 
                        : step === i + 1 
                          ? 'bg-[#E50914] text-white ring-4 ring-[#E50914]/20' 
                          : 'bg-zinc-800 text-zinc-500'
                    }`}
                  >
                    {step > i + 1 ? <Check size={14} /> : i + 1}
                  </div>
                  <span className={`text-[10px] mt-1 font-medium ${step === i + 1 ? 'text-white' : 'text-zinc-500'}`}>
                    {label}
                  </span>
                </div>
                {i < 4 && (
                  <div className={`w-8 h-0.5 mx-1 mb-4 ${step > i + 1 ? 'bg-green-600' : 'bg-zinc-800'}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        <Card className="min-h-[500px] flex flex-col p-8 relative overflow-hidden">
            {/* STEP 1: SELECTION */}
            {step === 1 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                    <h2 className="text-3xl font-bold text-white mb-2 text-center">Choose your Product</h2>
                    <p className="text-zinc-400 text-center mb-8">Select the module that fits your facility needs.</p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {renderProductCard(ProductType.CORE, <Activity/>, "Hure CORE", "Staff management, HR, Shifts, and Payroll.")}
                        {renderProductCard(ProductType.CARE, <Heart/>, "Hure CARE", "Patient management, EMR, and Clinical workflows.")}
                        {renderProductCard(ProductType.BUNDLE, <Layers/>, "BUNDLE (Core + Care)", "The complete operating system for your clinic.", true)}
                    </div>
                </div>
            )}

            {/* STEP 2: DETAILS */}
            {step === 2 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300 max-w-xl mx-auto w-full">
                    <h2 className="text-2xl font-bold text-white mb-6">Business Details</h2>
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-zinc-400 mb-1">Clinic Name</label>
                                <input type="text" className="w-full bg-zinc-950 border border-zinc-800 rounded p-3 text-white focus:border-[#E50914] outline-none" 
                                    value={formData.clinicName} onChange={e => setFormData({...formData, clinicName: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-zinc-400 mb-1">Contact Person</label>
                                <input type="text" className="w-full bg-zinc-950 border border-zinc-800 rounded p-3 text-white focus:border-[#E50914] outline-none" 
                                    value={formData.contactPerson} onChange={e => setFormData({...formData, contactPerson: e.target.value})} />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-zinc-400 mb-1">Town / City</label>
                                <input type="text" className="w-full bg-zinc-950 border border-zinc-800 rounded p-3 text-white focus:border-[#E50914] outline-none" 
                                    value={formData.town} onChange={e => setFormData({...formData, town: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-zinc-400 mb-1">Country</label>
                                <input type="text" disabled value="Kenya" className="w-full bg-zinc-900 border border-zinc-800 rounded p-3 text-zinc-500 cursor-not-allowed" />
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-zinc-400 mb-1">Email Address</label>
                            <input type="email" className="w-full bg-zinc-950 border border-zinc-800 rounded p-3 text-white focus:border-[#E50914] outline-none" 
                                value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-zinc-400 mb-1">Phone Number</label>
                            <input type="tel" className="w-full bg-zinc-950 border border-zinc-800 rounded p-3 text-white focus:border-[#E50914] outline-none" 
                                value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-zinc-400 mb-1">Business License / Reg No.</label>
                            <input type="text" className="w-full bg-zinc-950 border border-zinc-800 rounded p-3 text-white focus:border-[#E50914] outline-none" 
                                value={formData.businessLicense} onChange={e => setFormData({...formData, businessLicense: e.target.value})} />
                        </div>
                        
                        <div className="pt-4">
                            <label className="block text-xs font-medium text-zinc-400 mb-2">Select Plan</label>
                            <div className="flex gap-2">
                                {Object.values(PlanType).map(p => (
                                    <button key={p} onClick={() => setPlan(p)} className={`flex-1 py-2 text-sm rounded border ${plan === p ? 'bg-white text-black border-white' : 'bg-black text-zinc-400 border-zinc-800'}`}>
                                        {p}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <Button variant="primary" className="w-full mt-4" onClick={handleBusinessSubmit} isLoading={loading}>
                            Create Account
                        </Button>
                    </div>
                </div>
            )}

            {/* STEP 3: TEMP PASSWORD */}
            {step === 3 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300 max-w-md mx-auto w-full text-center">
                    <div className="w-16 h-16 bg-zinc-900 rounded-full flex items-center justify-center mx-auto mb-6 text-[#E50914]">
                        <Lock size={32} />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Secure your account</h2>
                    <p className="text-zinc-400 mb-8 text-sm">Create a temporary password. You will set a username and new password after activation.</p>
                    
                    <input 
                        type="password" 
                        placeholder="Enter temporary password"
                        className="w-full bg-zinc-950 border border-zinc-800 rounded p-4 text-white text-center text-lg focus:border-[#E50914] outline-none mb-6" 
                        value={tempPassword} 
                        onChange={e => setTempPassword(e.target.value)} 
                    />
                    
                    <Button variant="primary" className="w-full" onClick={handleTempPassword} isLoading={loading}>
                        Set Password & Get OTP
                    </Button>
                </div>
            )}

            {/* STEP 4: OTP */}
            {step === 4 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300 max-w-md mx-auto w-full text-center">
                    <div className="w-16 h-16 bg-zinc-900 rounded-full flex items-center justify-center mx-auto mb-6 text-[#E50914]">
                        <Mail size={32} />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Verify Email</h2>
                    <p className="text-zinc-400 mb-8 text-sm">We sent a code to <strong>{formData.email}</strong>.<br/>(Demo Code: {generatedOtp})</p>
                    
                    <input 
                        type="text" 
                        placeholder="Enter 6-digit code"
                        maxLength={6}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded p-4 text-white text-center text-2xl tracking-[1em] focus:border-[#E50914] outline-none mb-6 font-mono" 
                        value={otpInput} 
                        onChange={e => setOtpInput(e.target.value)} 
                    />
                    
                    <Button variant="primary" className="w-full" onClick={handleVerifyOtp} isLoading={loading}>
                        Verify Code
                    </Button>
                </div>
            )}

            {/* STEP 5: PAYMENT */}
            {step === 5 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300 max-w-md mx-auto w-full">
                     <div className="flex justify-between items-center bg-zinc-900 p-4 rounded-lg mb-6 border border-zinc-800">
                        <div>
                            <p className="text-sm text-zinc-400">Total Due Today</p>
                            <p className="text-2xl font-bold text-white">{getPrice()}</p>
                        </div>
                        <Badge color="red">{product} / {plan}</Badge>
                     </div>

                     <h3 className="font-semibold text-white mb-4">Payment Method</h3>
                     <div className="grid grid-cols-2 gap-4 mb-8">
                         <div className="p-4 border border-[#E50914] bg-[#E50914]/10 rounded-lg flex flex-col items-center justify-center cursor-pointer">
                            <span className="font-bold text-[#E50914]">M-PESA</span>
                            <span className="text-xs text-zinc-400">via Pesapal</span>
                         </div>
                         <div className="p-4 border border-zinc-700 bg-zinc-900 rounded-lg flex flex-col items-center justify-center opacity-50 cursor-not-allowed">
                            <CreditCard className="mb-1"/>
                            <span className="text-xs">Card</span>
                         </div>
                     </div>

                     <Button variant="primary" className="w-full py-4 text-lg" onClick={handlePayment} isLoading={loading}>
                        Pay Now
                    </Button>
                    <p className="text-center text-xs text-zinc-500 mt-4">Secure payment processing by Pesapal</p>
                </div>
            )}

            {/* STEP 6: SUCCESS */}
            {step === 6 && (
                <div className="animate-in fade-in zoom-in duration-500 max-w-md mx-auto w-full text-center py-8">
                    {/* Success Icon */}
                    <div className="w-24 h-24 bg-gradient-to-br from-green-500/20 to-green-600/10 border-2 border-green-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-lg shadow-green-500/20">
                        <Check size={48} className="text-green-500" />
                    </div>
                    
                    {/* Title */}
                    <h2 className="text-3xl font-bold text-white mb-3">Submission Received!</h2>
                    
                    {/* Description */}
                    <p className="text-zinc-400 mb-8 leading-relaxed text-base">
                        Your facility <span className="text-white font-semibold">{formData.clinicName}</span> has been registered. 
                        Our admins are reviewing your license. You will receive an activation email shortly.
                    </p>
                    
                    {/* Status Card */}
                    <div className="bg-gradient-to-r from-zinc-900 to-zinc-900/50 p-5 rounded-xl border border-zinc-800 mb-8">
                        <div className="flex items-center justify-center gap-3">
                            <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse" />
                            <span className="text-sm text-zinc-400">Status:</span>
                            <span className="text-yellow-400 font-semibold">Pending Activation</span>
                        </div>
                    </div>

                    {/* Return Button */}
                    <Button variant="primary" className="w-full py-3" onClick={onComplete}>
                        Return to Home
                    </Button>
                </div>
            )}

        </Card>
      </div>
    </div>
  );
};