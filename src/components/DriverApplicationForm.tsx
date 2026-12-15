import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Truck, CheckCircle2, 
  ArrowRight, ArrowLeft, Upload,
  ShieldCheck, MapPin, ChevronRight, ChevronDown,
  Loader2, TrendingUp
} from 'lucide-react';
import { uploadToBlob, submitApplication, type ApplicationPayload } from '../lib/driverApplicationApi';

interface DriverApplicationFormProps {
  isOpen: boolean;
  onClose: () => void;
}

type PositionType = 'company' | 'owner' | 'investor';

const STEP_COUNT = 4;

const initialFormData = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  location: '',
  cdlType: '',
  experienceYears: '',
  // Company Driver – Experience & License (Step 3)
  licenseFront: null as File | null,
  licenseFrontUrl: '',
  licenseBack: null as File | null,
  licenseBackUrl: '',
  medicalCard: null as File | null,
  medicalCardUrl: '',
  resumeDoc: null as File | null,
  resumeDocUrl: '',
  drivingExperienceYears: 0,
  termsAccepted: false,
  // Owner Operator – Documents & Truck (Step 3)
  annualTruckInspection: null as File | null,
  annualTruckInspectionUrl: '',
  truckEngine: null as File | null,
  truckEngineUrl: '',
  truckUnderEngine: null as File | null,
  truckUnderEngineUrl: '',
  truckTires: null as File | null,
  truckTiresUrl: '',
  // Investor – Contact + Documents (DELO-style questions)
  hearAboutUs: '',
  capCard: null as File | null,
  capCardUrl: '',
};

const DriverApplicationForm: React.FC<DriverApplicationFormProps> = ({ isOpen, onClose }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedPosition, setSelectedPosition] = useState<PositionType | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [cdlDropdownOpen, setCdlDropdownOpen] = useState(false);
  const [hearAboutOpen, setHearAboutOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const cdlDropdownRef = useRef<HTMLDivElement>(null);
  const hearAboutRef = useRef<HTMLDivElement>(null);
  
  // Form State
  const [formData, setFormData] = useState(initialFormData);

  // Handle open/close animation and state reset
  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
      document.body.style.overflow = 'hidden';
      
      // Reset form on open
      setCurrentStep(1);
      setSelectedPosition(null);
      setFormData(initialFormData);
      setCdlDropdownOpen(false);
      setHearAboutOpen(false);
      setIsSubmitting(false);
      setSubmitError(null);
    } else {
      setIsVisible(false);
      document.body.style.overflow = 'unset';
    }
  }, [isOpen]);

  const licenseFrontRef = useRef<HTMLInputElement>(null);
  const licenseBackRef = useRef<HTMLInputElement>(null);
  const medicalRef = useRef<HTMLInputElement>(null);
  const resumeRef = useRef<HTMLInputElement>(null);
  const annualInspectionRef = useRef<HTMLInputElement>(null);
  const truckEngineRef = useRef<HTMLInputElement>(null);
  const truckUnderEngineRef = useRef<HTMLInputElement>(null);
  const truckTiresRef = useRef<HTMLInputElement>(null);
  const capCardRef = useRef<HTMLInputElement>(null);

  const CDL_OPTIONS = [
    { value: 'Class A', label: 'CLASS A CDL' },
    { value: 'Class B', label: 'CLASS B CDL' },
    { value: 'Class C', label: 'CLASS C CDL' },
  ];

  const HEAR_ABOUT_OPTIONS = [
    'Facebook',
    'Instagram',
    'Referral / Friend',
    'Google Search',
    'Job Board',
    'Other',
  ];

  useEffect(() => {
    if (!cdlDropdownOpen) return;
    const close = (e: MouseEvent) => {
      if (cdlDropdownRef.current && !cdlDropdownRef.current.contains(e.target as Node)) setCdlDropdownOpen(false);
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [cdlDropdownOpen]);

  useEffect(() => {
    if (!hearAboutOpen) return;
    const close = (e: MouseEvent) => {
      if (hearAboutRef.current && !hearAboutRef.current.contains(e.target as Node)) setHearAboutOpen(false);
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [hearAboutOpen]);

  if (!isOpen && !isVisible) return null;

  const contactComplete =
    formData.firstName.trim() !== '' &&
    formData.lastName.trim() !== '' &&
    formData.email.trim() !== '' &&
    formData.phone.trim() !== '' &&
    formData.location.trim() !== '' &&
    (selectedPosition !== 'investor' || formData.hearAboutUs.trim() !== '');

  const investorDocsComplete =
    !!formData.capCardUrl &&
    !!formData.annualTruckInspectionUrl &&
    !!formData.truckEngineUrl &&
    !!formData.truckUnderEngineUrl &&
    !!formData.truckTiresUrl;

  const companyDocsComplete =
    !!formData.licenseFrontUrl &&
    !!formData.licenseBackUrl &&
    !!formData.medicalCardUrl &&
    formData.termsAccepted;

  const ownerDocsComplete =
    !!formData.licenseFrontUrl &&
    !!formData.licenseBackUrl &&
    !!formData.medicalCardUrl &&
    !!formData.annualTruckInspectionUrl &&
    !!formData.truckEngineUrl &&
    !!formData.truckUnderEngineUrl &&
    !!formData.truckTiresUrl &&
    formData.termsAccepted;

  const canContinue =
    currentStep === 1
      ? !!selectedPosition
      : currentStep === 2
        ? contactComplete
        : currentStep === 3
          ? selectedPosition === 'investor'
            ? investorDocsComplete
            : selectedPosition === 'company'
              ? companyDocsComplete
              : selectedPosition === 'owner'
                ? ownerDocsComplete
                : false
          : true;

  const nextStep = () => {
    if (!canContinue) return;
    setSubmitError(null);
    setCurrentStep((prev) => Math.min(prev + 1, STEP_COUNT));
  };
  const prevStep = () => setCurrentStep((prev) => Math.max(prev - 1, 1));

  async function handleSubmitApplication() {
    if (!selectedPosition || !formData.termsAccepted) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const documents: ApplicationPayload['documents'] = {};

      if (selectedPosition === 'company') {
        documents.licenseFront = formData.licenseFrontUrl || undefined;
        documents.licenseBack = formData.licenseBackUrl || undefined;
        documents.medicalCard = formData.medicalCardUrl || undefined;
        documents.resume = formData.resumeDocUrl || undefined;
      } else if (selectedPosition === 'owner') {
        documents.licenseFront = formData.licenseFrontUrl || undefined;
        documents.licenseBack = formData.licenseBackUrl || undefined;
        documents.medicalCard = formData.medicalCardUrl || undefined;
        documents.truckInspection = formData.annualTruckInspectionUrl || undefined;
        documents.enginePhoto = formData.truckEngineUrl || undefined;
        documents.underEnginePhoto = formData.truckUnderEngineUrl || undefined;
        documents.tirePhoto = formData.truckTiresUrl || undefined;
      } else if (selectedPosition === 'investor') {
        documents.capCard = formData.capCardUrl || undefined;
        documents.truckInspection = formData.annualTruckInspectionUrl || undefined;
        documents.enginePhoto = formData.truckEngineUrl || undefined;
        documents.underEnginePhoto = formData.truckUnderEngineUrl || undefined;
        documents.tirePhoto = formData.truckTiresUrl || undefined;
      }

      const positionLabel =
        selectedPosition === 'company'
          ? 'Company Driver'
          : selectedPosition === 'owner'
            ? 'Owner Operator'
            : 'Investor';
      const experience = selectedPosition === 'company'
        ? String(formData.drivingExperienceYears)
        : (formData.experienceYears || '');

      const payload: ApplicationPayload = {
        position: positionLabel,
        name: [formData.firstName, formData.lastName].filter(Boolean).join(' ') || '—',
        phone: formData.phone || '—',
        email: formData.email || '—',
        address: formData.location || '—',
        experience: selectedPosition === 'investor' ? '' : experience,
        cdlType: selectedPosition === 'investor' ? '' : `${formData.cdlType || 'Class A'} CDL`,
        hearAboutUs: selectedPosition === 'investor' ? (formData.hearAboutUs || '—') : undefined,
        documents,
      };
      await submitApplication(payload);
      onClose();
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Submission failed');
    } finally {
      setIsSubmitting(false);
    }
  }

  const positions = [
    {
      id: 'company' as PositionType,
      title: 'Company Driver',
      description: 'Drive our late-model equipment and consistent freight.',
      tags: ['Weekly Pay', 'Modern Fleet', 'Home Time'],
      icon: Truck
    },
    {
      id: 'owner' as PositionType,
      title: 'Owner Operator',
      description: 'Bring your own truck and leverage our nationwide network for maximum earnings.',
      tags: ['High % Pay', 'Fuel Cards', '24/7 Dispatch', 'Flexibility'],
      icon: ShieldCheck
    },
    {
      id: 'investor' as PositionType,
      title: 'Investor',
      description: 'Partner with AKA FS LLC and grow your capital with us.',
      tags: ['Profit Share', 'Transparent Reports', 'Fleet Growth', 'Safe Returns'],
      icon: TrendingUp
    }
  ];

  return (
    <div className={`fixed inset-0 z-[10000] flex items-center justify-center p-4 md:p-6 lg:p-8 transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
      {/* Backdrop */}
      <div 
        onClick={onClose}
        className="absolute inset-0 bg-navy/95 backdrop-blur-xl transition-all duration-500"
      />

      {/* Main Container */}
      <div 
        className={`relative w-full max-w-4xl bg-background border border-foreground/10 rounded-sm overflow-hidden flex flex-col max-h-[90vh] shadow-[0_30px_60px_rgba(0,0,0,0.5)] transition-all duration-500 transform ${isVisible ? 'scale-100 translate-y-0 opacity-100' : 'scale-95 translate-y-4 opacity-0'}`}
      >
        {/* Header */}
        <div className="p-6 md:p-8 border-b border-foreground/5 flex items-center justify-between bg-secondary">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-lime-dark/10 dark:bg-lime/10 border border-lime-dark/20 dark:border-lime/20 rounded-full mb-3 text-[10px] font-black tracking-widest text-lime-dark dark:text-lime uppercase font-mono">
              <Truck className="w-3 h-3" />
              AKA FS LLC
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-text-primary uppercase tracking-tighter">
              Driver Application
            </h2>
            <p className="text-text-secondary font-mono text-xs mt-1 uppercase tracking-wider">
              Step {currentStep} of {STEP_COUNT} — {
                currentStep === 1 ? 'Position Selection' :
                currentStep === 2 ? 'Contact Details' :
                currentStep === 3 ? (
                  selectedPosition === 'company'
                    ? 'Experience & License'
                    : selectedPosition === 'owner'
                      ? 'Documents & Truck'
                      : selectedPosition === 'investor'
                        ? 'Documents & Truck'
                        : 'Professional Experience'
                ) : 'Application Review'
              }
            </p>
          </div>
          <button 
            onClick={onClose}
            className="p-3 hover:bg-foreground/5 rounded-full transition-colors text-text-secondary hover:text-text-primary"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1 bg-foreground/5 w-full relative">
          <div 
            className="h-full bg-lime-dark dark:bg-lime shadow-[0_0_10px_rgba(93,133,0,0.4)] dark:shadow-[0_0_10px_rgba(184,255,44,0.4)] transition-all duration-500"
            style={{ width: `${(currentStep / STEP_COUNT) * 100}%` }}
          />
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-10 scrollbar-hide">
          <div className="relative">
            {currentStep === 1 && (
              <div className="animate-in fade-in slide-in-from-right-4 duration-500 space-y-6">
                <p className="text-text-secondary text-lg font-space italic">
                  "Choose the path that fits your goals. We're looking for partners, not just drivers."
                </p>
                
                <div className="grid grid-cols-1 gap-4">
                  {positions.map((pos) => (
                    <button
                      key={pos.id}
                      onClick={() => setSelectedPosition(pos.id)}
                      className={`group relative p-6 text-left border transition-all duration-300 ${
                        selectedPosition === pos.id 
                        ? 'bg-lime-dark/5 dark:bg-lime/5 border-lime-dark dark:border-lime shadow-[0_0_30px_rgba(184,255,44,0.1)]' 
                        : 'bg-foreground/[0.02] border-foreground/5 hover:border-foreground/20'
                      }`}
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex gap-4">
                          <div className={`p-4 rounded-sm transition-colors ${
                            selectedPosition === pos.id ? 'bg-lime-dark dark:bg-lime text-white dark:text-[#0A0F1A]' : 'bg-foreground/5 text-text-secondary'
                          }`}>
                            <pos.icon className="w-6 h-6" />
                          </div>
                          <div>
                             <h3 className="font-space font-black text-xl text-text-primary uppercase tracking-tight">
                              {pos.title}
                            </h3>
                            <p className="text-text-secondary text-sm leading-relaxed max-w-md mt-1">
                              {pos.description}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {pos.tags.map(tag => (
                            <span key={tag} className="px-2 py-1 bg-foreground/5 text-[9px] font-mono text-text-secondary uppercase tracking-widest border border-foreground/10">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                      
                      {selectedPosition === pos.id && (
                        <div className="absolute top-4 right-4 text-lime-dark dark:text-lime drop-shadow-glow">
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="animate-in fade-in slide-in-from-right-4 duration-500 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-mono text-text-secondary uppercase tracking-[0.2em]">First Name</label>
                  <input 
                    type="text" 
                    placeholder="Enter your first name"
                    className="w-full bg-foreground/[0.03] border border-foreground/10 p-4 text-text-primary placeholder:text-text-secondary/50 focus:border-lime-dark dark:focus:border-lime focus:outline-none transition-all uppercase font-medium"
                    value={formData.firstName}
                    onChange={(e) => setFormData({...formData, firstName: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-mono text-text-secondary uppercase tracking-[0.2em]">Last Name</label>
                  <input 
                    type="text" 
                    placeholder="Enter your last name"
                    className="w-full bg-foreground/[0.03] border border-foreground/10 p-4 text-text-primary placeholder:text-text-secondary/50 focus:border-lime-dark dark:focus:border-lime focus:outline-none transition-all uppercase font-medium"
                    value={formData.lastName}
                    onChange={(e) => setFormData({...formData, lastName: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-mono text-text-secondary uppercase tracking-[0.2em]">Email Address</label>
                  <input 
                    type="email" 
                    placeholder="name@example.com"
                    className="w-full bg-foreground/[0.03] border border-foreground/10 p-4 text-text-primary placeholder:text-text-secondary/50 focus:border-lime-dark dark:focus:border-lime focus:outline-none transition-all uppercase font-medium"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-mono text-text-secondary uppercase tracking-[0.2em]">Phone Number</label>
                  <input 
                    type="tel" 
                    placeholder="+1 (---) --- ----"
                    className="w-full bg-foreground/[0.03] border border-foreground/10 p-4 text-text-primary placeholder:text-text-secondary/50 focus:border-lime-dark dark:focus:border-lime focus:outline-none transition-all uppercase font-medium"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-[10px] font-mono text-text-secondary uppercase tracking-[0.2em]">
                    {selectedPosition === 'investor' ? 'Home Address' : 'Current Location (City, State)'}
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary/30 w-5 h-5" />
                    <input 
                      type="text" 
                      placeholder={selectedPosition === 'investor' ? 'Enter your home address' : 'e.g. Chicago, IL'}
                      className="w-full bg-foreground/[0.03] border border-foreground/10 p-4 pl-12 text-text-primary placeholder:text-text-secondary/50 focus:border-lime-dark dark:focus:border-lime focus:outline-none transition-all uppercase font-medium"
                      value={formData.location}
                      onChange={(e) => setFormData({...formData, location: e.target.value})}
                    />
                  </div>
                </div>
                {selectedPosition === 'investor' && (
                  <div className="space-y-2 md:col-span-2" ref={hearAboutRef}>
                    <label className="text-[10px] font-mono text-text-secondary uppercase tracking-[0.2em]">
                      How did you hear about us? <span className="text-lime-dark dark:text-lime">*</span>
                    </label>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setHearAboutOpen((o) => !o)}
                        className="w-full flex items-center justify-between px-4 py-4 border border-foreground/10 bg-foreground/[0.03] text-left font-medium uppercase transition-all hover:border-foreground/25"
                      >
                        <span className={formData.hearAboutUs ? 'text-text-primary' : 'text-text-secondary/50'}>
                          {formData.hearAboutUs || 'Select an option...'}
                        </span>
                        <ChevronDown className={`w-5 h-5 text-text-secondary transition-transform ${hearAboutOpen ? 'rotate-180' : ''}`} />
                      </button>
                      {hearAboutOpen && (
                        <div className="absolute top-full left-0 right-0 mt-1 border border-foreground/10 overflow-hidden rounded-sm bg-background z-10 shadow-xl">
                          {HEAR_ABOUT_OPTIONS.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                setFormData({ ...formData, hearAboutUs: opt });
                                setHearAboutOpen(false);
                              }}
                              className={`w-full text-left px-4 py-3 border-b border-foreground/5 last:border-b-0 transition-all font-medium ${
                                formData.hearAboutUs === opt
                                  ? 'bg-lime-dark/10 dark:bg-lime/10 text-lime-dark dark:text-lime font-bold'
                                  : 'bg-foreground/[0.03] text-text-secondary hover:bg-foreground/5 hover:text-text-primary'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {currentStep === 3 && selectedPosition === 'company' && (
              /* Company Driver – Step 3: Experience & License (3-rasm) */
              <div className="animate-in fade-in slide-in-from-right-4 duration-500 space-y-6">
                <h3 className="text-xl font-space font-black text-text-primary uppercase tracking-tight">Experience & License</h3>

                <div className="space-y-3" ref={cdlDropdownRef}>
                  <label className="text-[10px] font-mono font-bold text-text-primary uppercase tracking-[0.25em] block">Choose your CDL type</label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setCdlDropdownOpen((o) => !o)}
                      className="w-full flex items-center justify-between px-4 py-3 border border-foreground/10 rounded-sm bg-lime-dark dark:bg-lime text-white dark:text-[#0A0F1A] font-space font-bold uppercase tracking-wide transition-all hover:opacity-90"
                    >
                      {(formData.cdlType || 'Class A') === 'Class A' && 'CLASS A CDL'}
                      {(formData.cdlType || 'Class A') === 'Class B' && 'CLASS B CDL'}
                      {(formData.cdlType || 'Class A') === 'Class C' && 'CLASS C CDL'}
                      <ChevronDown className={`w-5 h-5 transition-transform ${cdlDropdownOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {cdlDropdownOpen && (
                      <div className="absolute top-full left-0 right-0 mt-1 border border-foreground/10 overflow-hidden rounded-sm bg-background z-10 shadow-xl">
                        {CDL_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setFormData({ ...formData, cdlType: opt.value });
                              setCdlDropdownOpen(false);
                            }}
                            className={`w-full text-left px-4 py-3 border-b border-foreground/5 last:border-b-0 transition-all font-medium ${
                              (formData.cdlType || 'Class A') === opt.value
                                ? 'bg-lime-dark dark:bg-lime text-white dark:text-[#0A0F1A] font-bold'
                                : 'bg-foreground/[0.03] text-text-secondary hover:bg-foreground/5 hover:text-text-primary'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
 
                 <div className="space-y-2">
                   <label className="text-[10px] font-mono text-text-secondary uppercase tracking-[0.2em]">Years of commercial driving experience?</label>
                  <input
                    type="number"
                    min={0}
                    className="w-full bg-foreground/[0.03] border border-foreground/10 p-4 text-text-primary focus:border-lime-dark dark:focus:border-lime focus:outline-none transition-all font-medium"
                    value={formData.drivingExperienceYears}
                    onChange={(e) => setFormData({ ...formData, drivingExperienceYears: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                  />
                </div>

                <div className="space-y-3 p-4 rounded-sm border border-foreground/15 bg-foreground/[0.02]">
                  <label className="text-[10px] font-mono font-bold text-text-primary uppercase tracking-[0.2em] block">Driver License (Both Sides)</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-wrap items-center gap-3 p-3 rounded border border-dashed border-foreground/10 bg-foreground/5">
                    <input
                      ref={licenseFrontRef}
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0] ?? null;
                        setFormData((prev) => ({ ...prev, licenseFront: file, licenseFrontUrl: '' }));
                        if (file) {
                          try {
                            const url = await uploadToBlob(file);
                            setFormData((prev) => ({ ...prev, licenseFrontUrl: url }));
                          } catch {}
                        }
                      }}
                    />
                      <button type="button" onClick={() => licenseFrontRef.current?.click()} className="px-5 py-3 border-2 border-foreground/30 bg-foreground/5 text-text-primary text-xs font-mono font-bold uppercase tracking-widest hover:border-lime-dark dark:hover:border-lime hover:bg-lime-dark/10 dark:hover:bg-lime/10 transition-all shrink-0">Choose file</button>
                      <span className={`text-sm font-mono truncate min-w-0 ${formData.licenseFrontUrl ? 'text-lime-dark dark:text-lime' : 'text-text-secondary'}`}>{formData.licenseFront ? (formData.licenseFrontUrl ? 'UPLOAD' : formData.licenseFront.name) : 'File not selected'}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 p-3 rounded border border-dashed border-foreground/10 bg-foreground/5">
                      <input
                        ref={licenseBackRef}
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0] ?? null;
                          setFormData((prev) => ({ ...prev, licenseBack: file, licenseBackUrl: '' }));
                          if (file) {
                            try {
                              const url = await uploadToBlob(file);
                              setFormData((prev) => ({ ...prev, licenseBackUrl: url }));
                            } catch {}
                          }
                        }}
                      />
                      <button type="button" onClick={() => licenseBackRef.current?.click()} className="px-5 py-3 border-2 border-foreground/30 bg-foreground/5 text-text-primary text-xs font-mono font-bold uppercase tracking-widest hover:border-lime-dark dark:hover:border-lime hover:bg-lime-dark/10 dark:hover:bg-lime/10 transition-all shrink-0">Choose file</button>
                      <span className={`text-sm font-mono truncate min-w-0 ${formData.licenseBackUrl ? 'text-lime-dark dark:text-lime' : 'text-text-secondary'}`}>{formData.licenseBack ? (formData.licenseBackUrl ? 'UPLOAD' : formData.licenseBack.name) : 'File not selected'}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 p-4 rounded-sm border border-foreground/15 bg-foreground/[0.02]">
                  <label className="text-[10px] font-mono font-bold text-text-primary uppercase tracking-[0.2em] block">Medical Card</label>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      ref={medicalRef}
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0] ?? null;
                        setFormData((prev) => ({ ...prev, medicalCard: file, medicalCardUrl: '' }));
                        if (file) {
                          try {
                            const url = await uploadToBlob(file);
                            setFormData((prev) => ({ ...prev, medicalCardUrl: url }));
                          } catch {}
                        }
                      }}
                    />
                    <button type="button" onClick={() => medicalRef.current?.click()} className="px-5 py-3 border-2 border-foreground/30 bg-foreground/5 text-text-primary text-xs font-mono font-bold uppercase tracking-widest hover:border-lime-dark dark:hover:border-lime hover:bg-lime-dark/10 dark:hover:bg-lime/10 transition-all">Choose file</button>
                    <span className={`text-sm font-mono ${formData.medicalCardUrl ? 'text-lime-dark dark:text-lime' : 'text-text-secondary'}`}>{formData.medicalCard ? (formData.medicalCardUrl ? 'UPLOAD' : formData.medicalCard.name) : 'File not selected'}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-mono font-bold text-text-primary uppercase tracking-[0.2em] block">Resume / Document (Optional)</label>
                  <div
                    className="p-8 border-2 border-dashed border-foreground/10 bg-foreground/[0.02] hover:border-lime-dark dark:hover:border-lime hover:bg-lime-dark/5 dark:hover:bg-lime/5 transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-2 rounded-sm"
                    onClick={() => resumeRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('border-lime-dark', 'dark:border-lime', 'bg-lime-dark/10', 'dark:bg-lime/10'); }}
                    onDragLeave={(e) => { e.currentTarget.classList.remove('border-lime-dark', 'dark:border-lime', 'bg-lime-dark/10', 'dark:bg-lime/10'); }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.currentTarget.classList.remove('border-lime-dark', 'dark:border-lime', 'bg-lime-dark/10', 'dark:bg-lime/10');
                      const f = e.dataTransfer.files?.[0];
                      if (f) setFormData((prev) => ({ ...prev, resumeDoc: f }));
                    }}
                  >
                    <input
                      ref={resumeRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0] ?? null;
                        setFormData((prev) => ({ ...prev, resumeDoc: file, resumeDocUrl: '' }));
                        if (file) {
                          try {
                            const url = await uploadToBlob(file);
                            setFormData((prev) => ({ ...prev, resumeDocUrl: url }));
                          } catch {}
                        }
                      }}
                    />
                    <div className={`p-3 rounded-full ${formData.resumeDoc ? 'bg-lime-dark/20 dark:bg-lime/20 text-lime-dark dark:text-lime' : 'bg-foreground/5 text-text-secondary/50'}`}>
                      <Upload className="w-6 h-6" />
                    </div>
                    <p className="text-text-primary/70 text-sm">to upload or drag and drop</p>
                    <p className="text-[10px] font-mono text-text-secondary/60">PDF, JPEG, JPG, PNG (Max 10MB)</p>
                    {formData.resumeDoc && (
                      <p className={`text-sm font-mono font-bold ${formData.resumeDocUrl ? 'text-lime-dark dark:text-lime' : 'text-text-primary/70'}`}>
                        {formData.resumeDocUrl ? 'UPLOAD' : formData.resumeDoc.name}
                      </p>
                    )}
                  </div>
                </div>

                <label className="flex items-start gap-4 cursor-pointer group">
                  <div className="relative mt-1">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={formData.termsAccepted}
                      onChange={(e) => setFormData({ ...formData, termsAccepted: e.target.checked })}
                    />
                      <div className="w-5 h-5 bg-foreground/5 border-2 border-foreground/10 peer-checked:bg-lime-dark dark:peer-checked:bg-lime peer-checked:border-lime-dark dark:peer-checked:border-lime transition-all rounded" />
                      <CheckCircle2 className="absolute top-0 left-0 w-5 h-5 text-white dark:text-black opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none" />
                  </div>
                  <span className="text-sm text-text-secondary">Accept terms and conditions</span>
                </label>
              </div>
            )}

            {currentStep === 3 && selectedPosition === 'owner' && (
              /* Owner Operator – Step 3: Documents & Truck (3-rasm) */
              <div className="animate-in fade-in slide-in-from-right-4 duration-500 space-y-6">
                <h3 className="text-xl font-space font-black text-text-primary uppercase tracking-tight">Owner Operator – Documents & Truck</h3>

                <div className="space-y-3 p-4 rounded-sm border border-foreground/15 bg-foreground/[0.02]">
                  <label className="text-[10px] font-mono font-bold text-text-primary uppercase tracking-[0.2em] block">Driver License (Both Sides)</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-wrap items-center gap-3 p-3 rounded border border-dashed border-foreground/10 bg-foreground/5">
                    <input
                      ref={licenseFrontRef}
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0] ?? null;
                        setFormData((prev) => ({ ...prev, licenseFront: file, licenseFrontUrl: '' }));
                        if (file) {
                          try {
                            const url = await uploadToBlob(file);
                            setFormData((prev) => ({ ...prev, licenseFrontUrl: url }));
                          } catch {}
                        }
                      }}
                    />
                      <button type="button" onClick={() => licenseFrontRef.current?.click()} className="px-5 py-3 border-2 border-foreground/30 bg-foreground/5 text-text-primary text-xs font-mono font-bold uppercase tracking-widest hover:border-lime-dark dark:hover:border-lime hover:bg-lime-dark/10 dark:hover:bg-lime/10 transition-all shrink-0">Choose file</button>
                      <span className={`text-sm font-mono truncate min-w-0 ${formData.licenseFrontUrl ? 'text-lime-dark dark:text-lime' : 'text-text-secondary'}`}>{formData.licenseFront ? (formData.licenseFrontUrl ? 'UPLOAD' : formData.licenseFront.name) : 'File not selected'}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 p-3 rounded border border-dashed border-foreground/15 bg-foreground/5">
                      <input
                        ref={licenseBackRef}
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0] ?? null;
                          setFormData((prev) => ({ ...prev, licenseBack: file, licenseBackUrl: '' }));
                          if (file) {
                            try {
                              const url = await uploadToBlob(file);
                              setFormData((prev) => ({ ...prev, licenseBackUrl: url }));
                            } catch {}
                          }
                        }}
                      />
                      <button type="button" onClick={() => licenseBackRef.current?.click()} className="px-5 py-3 border-2 border-foreground/30 bg-foreground/5 text-text-primary text-xs font-mono font-bold uppercase tracking-widest hover:border-lime-dark dark:hover:border-lime hover:bg-lime-dark/10 dark:hover:bg-lime/10 transition-all shrink-0">Choose file</button>
                      <span className={`text-sm font-mono truncate min-w-0 ${formData.licenseBackUrl ? 'text-lime-dark dark:text-lime' : 'text-text-secondary'}`}>{formData.licenseBack ? (formData.licenseBackUrl ? 'UPLOAD' : formData.licenseBack.name) : 'File not selected'}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 p-4 rounded-sm border border-foreground/15 bg-foreground/[0.02]">
                  <label className="text-[10px] font-mono font-bold text-text-primary uppercase tracking-[0.2em] block">Medical Card</label>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      ref={medicalRef}
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0] ?? null;
                        setFormData((prev) => ({ ...prev, medicalCard: file, medicalCardUrl: '' }));
                        if (file) {
                          try {
                            const url = await uploadToBlob(file);
                            setFormData((prev) => ({ ...prev, medicalCardUrl: url }));
                          } catch {}
                        }
                      }}
                    />
                    <button type="button" onClick={() => medicalRef.current?.click()} className="px-5 py-3 border-2 border-foreground/30 bg-foreground/5 text-text-primary text-xs font-mono font-bold uppercase tracking-widest hover:border-lime-dark dark:hover:border-lime hover:bg-lime-dark/10 dark:hover:bg-lime/10 transition-all">Choose file</button>
                    <span className={`text-sm font-mono ${formData.medicalCardUrl ? 'text-lime-dark dark:text-lime' : 'text-text-secondary'}`}>{formData.medicalCard ? (formData.medicalCardUrl ? 'UPLOAD' : formData.medicalCard.name) : 'File not selected'}</span>
                  </div>
                </div>

                <div className="space-y-2 p-4 rounded-sm border border-foreground/15 bg-foreground/[0.02]">
                  <label className="text-[10px] font-mono font-bold text-text-primary uppercase tracking-[0.2em] block">Annual truck inspection</label>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      ref={annualInspectionRef}
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0] ?? null;
                        setFormData((prev) => ({ ...prev, annualTruckInspection: file, annualTruckInspectionUrl: '' }));
                        if (file) {
                          try {
                            const url = await uploadToBlob(file);
                            setFormData((prev) => ({ ...prev, annualTruckInspectionUrl: url }));
                          } catch {}
                        }
                      }}
                    />
                    <button type="button" onClick={() => annualInspectionRef.current?.click()} className="px-5 py-3 border-2 border-foreground/30 bg-foreground/5 text-text-primary text-xs font-mono font-bold uppercase tracking-widest hover:border-lime-dark dark:hover:border-lime hover:bg-lime-dark/10 dark:hover:bg-lime/10 transition-all">Choose file</button>
                    <span className={`text-sm font-mono ${formData.annualTruckInspectionUrl ? 'text-lime-dark dark:text-lime' : 'text-text-secondary'}`}>{formData.annualTruckInspection ? (formData.annualTruckInspectionUrl ? 'UPLOAD' : formData.annualTruckInspection.name) : 'File not selected'}</span>
                  </div>
                </div>

                <div className="space-y-3 p-4 rounded-sm border border-foreground/15 bg-foreground/[0.02]">
                  <label className="text-[10px] font-mono font-bold text-text-primary uppercase tracking-[0.2em] block">Please upload truck pictures (engine, under engine, tires)</label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <div className="text-[9px] font-mono text-text-secondary/60 uppercase">Engine</div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={truckEngineRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0] ?? null;
                            setFormData((prev) => ({ ...prev, truckEngine: file, truckEngineUrl: '' }));
                            if (file) {
                              try {
                                const url = await uploadToBlob(file);
                                setFormData((prev) => ({ ...prev, truckEngineUrl: url }));
                              } catch {}
                            }
                          }}
                        />
                        <button type="button" onClick={() => truckEngineRef.current?.click()} className="px-4 py-2 border-2 border-foreground/30 bg-foreground/5 text-text-primary text-xs font-mono uppercase tracking-wider hover:border-lime-dark dark:hover:border-lime transition-all">Choose file</button>
                        <span className={`text-xs font-mono truncate ${formData.truckEngineUrl ? 'text-lime-dark dark:text-lime' : 'text-text-secondary/50'}`}>{formData.truckEngine ? (formData.truckEngineUrl ? 'UPLOAD' : formData.truckEngine.name) : 'File not selected'}</span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[9px] font-mono text-text-secondary/60 uppercase">Under engine</div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={truckUnderEngineRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0] ?? null;
                            setFormData((prev) => ({ ...prev, truckUnderEngine: file, truckUnderEngineUrl: '' }));
                            if (file) {
                              try {
                                const url = await uploadToBlob(file);
                                setFormData((prev) => ({ ...prev, truckUnderEngineUrl: url }));
                              } catch {}
                            }
                          }}
                        />
                        <button type="button" onClick={() => truckUnderEngineRef.current?.click()} className="px-4 py-2 border-2 border-foreground/30 bg-foreground/5 text-text-primary text-xs font-mono uppercase tracking-wider hover:border-lime-dark dark:hover:border-lime transition-all">Choose file</button>
                        <span className={`text-xs font-mono truncate ${formData.truckUnderEngineUrl ? 'text-lime-dark dark:text-lime' : 'text-text-secondary/50'}`}>{formData.truckUnderEngine ? (formData.truckUnderEngineUrl ? 'UPLOAD' : formData.truckUnderEngine.name) : 'File not selected'}</span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[9px] font-mono text-text-secondary/60 uppercase">Tires</div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={truckTiresRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0] ?? null;
                            setFormData((prev) => ({ ...prev, truckTires: file, truckTiresUrl: '' }));
                            if (file) {
                              try {
                                const url = await uploadToBlob(file);
                                setFormData((prev) => ({ ...prev, truckTiresUrl: url }));
                              } catch {}
                            }
                          }}
                        />
                        <button type="button" onClick={() => truckTiresRef.current?.click()} className="px-4 py-2 border-2 border-foreground/30 bg-foreground/5 text-text-primary text-xs font-mono uppercase tracking-wider hover:border-lime-dark dark:hover:border-lime transition-all">Choose file</button>
                        <span className={`text-xs font-mono truncate ${formData.truckTiresUrl ? 'text-lime-dark dark:text-lime' : 'text-text-secondary/50'}`}>{formData.truckTires ? (formData.truckTiresUrl ? 'UPLOAD' : formData.truckTires.name) : 'File not selected'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <label className="flex items-start gap-4 cursor-pointer group">
                  <div className="relative mt-0.5">
                    <input type="checkbox" className="peer sr-only" checked={formData.termsAccepted} onChange={(e) => setFormData({ ...formData, termsAccepted: e.target.checked })} />
                    <div className="w-5 h-5 bg-transparent border-2 border-foreground/30 rounded-sm peer-checked:bg-lime-dark dark:peer-checked:bg-lime peer-checked:border-lime-dark dark:peer-checked:border-lime transition-all" />
                    <CheckCircle2 className="absolute top-0 left-0 w-5 h-5 text-white dark:text-black opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none" />
                  </div>
                  <span className="text-sm text-text-primary leading-relaxed">Accept terms and conditions</span>
                </label>
              </div>
            )}

            {currentStep === 3 && selectedPosition === 'investor' && (
              <div className="animate-in fade-in slide-in-from-right-4 duration-500 space-y-6">
                <h3 className="text-xl font-space font-black text-text-primary uppercase tracking-tight">Documents & Truck</h3>

                <div className={`space-y-2 p-4 rounded-sm border ${formData.capCardUrl ? 'border-lime-dark/40 dark:border-lime/40 bg-lime-dark/5 dark:bg-lime/5' : 'border-foreground/15 bg-foreground/[0.02]'}`}>
                  <label className="text-[10px] font-mono font-bold text-text-primary uppercase tracking-[0.2em] block">Registration Card (CAP Card)</label>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      ref={capCardRef}
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0] ?? null;
                        setFormData((prev) => ({ ...prev, capCard: file, capCardUrl: '' }));
                        if (file) {
                          try {
                            const url = await uploadToBlob(file);
                            setFormData((prev) => ({ ...prev, capCardUrl: url }));
                          } catch {}
                        }
                      }}
                    />
                    <button type="button" onClick={() => capCardRef.current?.click()} className="px-5 py-3 border-2 border-foreground/30 bg-foreground/5 text-text-primary text-xs font-mono font-bold uppercase tracking-widest hover:border-lime-dark dark:hover:border-lime hover:bg-lime-dark/10 dark:hover:bg-lime/10 transition-all">
                      Choose file
                    </button>
                    <span className={`text-sm font-mono ${formData.capCardUrl ? 'text-lime-dark dark:text-lime' : 'text-text-secondary'}`}>
                      {formData.capCard ? (formData.capCardUrl ? 'Uploaded' : formData.capCard.name) : 'PDF, JPG, PNG up to 10MB'}
                    </span>
                    {formData.capCardUrl && <CheckCircle2 className="w-5 h-5 text-lime-dark dark:text-lime" />}
                  </div>
                </div>

                <div className={`space-y-2 p-4 rounded-sm border ${formData.annualTruckInspectionUrl ? 'border-lime-dark/40 dark:border-lime/40 bg-lime-dark/5 dark:bg-lime/5' : 'border-foreground/15 bg-foreground/[0.02]'}`}>
                  <label className="text-[10px] font-mono font-bold text-text-primary uppercase tracking-[0.2em] block">Annual Truck Inspection</label>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      ref={annualInspectionRef}
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0] ?? null;
                        setFormData((prev) => ({ ...prev, annualTruckInspection: file, annualTruckInspectionUrl: '' }));
                        if (file) {
                          try {
                            const url = await uploadToBlob(file);
                            setFormData((prev) => ({ ...prev, annualTruckInspectionUrl: url }));
                          } catch {}
                        }
                      }}
                    />
                    <button type="button" onClick={() => annualInspectionRef.current?.click()} className="px-5 py-3 border-2 border-foreground/30 bg-foreground/5 text-text-primary text-xs font-mono font-bold uppercase tracking-widest hover:border-lime-dark dark:hover:border-lime hover:bg-lime-dark/10 dark:hover:bg-lime/10 transition-all">
                      Choose file
                    </button>
                    <span className={`text-sm font-mono ${formData.annualTruckInspectionUrl ? 'text-lime-dark dark:text-lime' : 'text-text-secondary'}`}>
                      {formData.annualTruckInspection ? (formData.annualTruckInspectionUrl ? 'Uploaded' : formData.annualTruckInspection.name) : 'PDF, JPG, PNG up to 10MB'}
                    </span>
                    {formData.annualTruckInspectionUrl && <CheckCircle2 className="w-5 h-5 text-lime-dark dark:text-lime" />}
                  </div>
                </div>

                <div className="space-y-3 p-4 rounded-sm border border-foreground/15 bg-foreground/[0.02]">
                  <label className="text-[10px] font-mono font-bold text-text-primary uppercase tracking-[0.2em] block">Truck Pictures</label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {([
                      { key: 'truckEngine', urlKey: 'truckEngineUrl', label: 'Engine', ref: truckEngineRef },
                      { key: 'truckUnderEngine', urlKey: 'truckUnderEngineUrl', label: 'Under Engine', ref: truckUnderEngineRef },
                      { key: 'truckTires', urlKey: 'truckTiresUrl', label: 'Tires', ref: truckTiresRef },
                    ] as const).map((item) => (
                      <div
                        key={item.key}
                        className={`space-y-2 p-3 rounded border ${formData[item.urlKey] ? 'border-lime-dark/40 dark:border-lime/40 bg-lime-dark/5 dark:bg-lime/5' : 'border-dashed border-foreground/15 bg-foreground/5'}`}
                      >
                        <div className="text-[9px] font-mono text-text-secondary/70 uppercase tracking-widest">{item.label}</div>
                        <input
                          ref={item.ref}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0] ?? null;
                            setFormData((prev) => ({ ...prev, [item.key]: file, [item.urlKey]: '' }));
                            if (file) {
                              try {
                                const url = await uploadToBlob(file);
                                setFormData((prev) => ({ ...prev, [item.urlKey]: url }));
                              } catch {}
                            }
                          }}
                        />
                        <button type="button" onClick={() => item.ref.current?.click()} className="px-3 py-2 border border-foreground/30 bg-foreground/5 text-text-primary text-[10px] font-mono uppercase tracking-wider hover:border-lime-dark dark:hover:border-lime transition-all">
                          Choose file
                        </button>
                        <div className={`text-xs font-mono truncate ${formData[item.urlKey] ? 'text-lime-dark dark:text-lime' : 'text-text-secondary/50'}`}>
                          {formData[item.key] ? (formData[item.urlKey] ? 'Uploaded' : formData[item.key]?.name) : 'Required'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {currentStep === 4 && (
              <div className="animate-in fade-in slide-in-from-right-4 duration-500 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                  <div className="space-y-6">
                    <div>
                      <div className="text-[10px] font-mono text-text-secondary/60 uppercase tracking-[0.2em] mb-1">Selected Position</div>
                      <div className="text-lime-dark dark:text-lime font-space font-black uppercase text-lg md:text-xl">
                        {selectedPosition === 'company' ? 'Company Driver' : selectedPosition === 'owner' ? 'Owner Operator' : selectedPosition === 'investor' ? 'Investor' : ''}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono text-text-secondary/60 uppercase tracking-[0.2em] mb-1">Full Name</div>
                      <div className="text-text-primary font-space font-bold uppercase">{formData.firstName && formData.lastName ? `${formData.firstName} ${formData.lastName}` : '—'}</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono text-text-secondary/60 uppercase tracking-[0.2em] mb-1">Phone</div>
                      <div className="text-text-primary font-space font-bold uppercase">{formData.phone || '—'}</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono text-text-secondary/60 uppercase tracking-[0.2em] mb-1">
                        {selectedPosition === 'investor' ? 'Location' : 'Address'}
                      </div>
                      <div className="text-text-primary font-space font-bold uppercase">{formData.location || '—'}</div>
                    </div>
                  </div>
                  <div className="space-y-6">
                    <div>
                      <div className="text-[10px] font-mono text-text-secondary/60 uppercase tracking-[0.2em] mb-1">Email</div>
                      <div className="text-text-primary font-space font-bold uppercase">{formData.email || '—'}</div>
                    </div>
                    {selectedPosition === 'investor' ? (
                      <div>
                        <div className="text-[10px] font-mono text-text-secondary/60 uppercase tracking-[0.2em] mb-1">How did you hear about us?</div>
                        <div className="text-text-primary font-space font-bold uppercase">{formData.hearAboutUs || '—'}</div>
                      </div>
                    ) : (
                      <div>
                        <div className="text-[10px] font-mono text-text-secondary/60 uppercase tracking-[0.2em] mb-1">CDL / Experience</div>
                        <div className="text-text-primary font-space font-bold uppercase">
                          {selectedPosition === 'company'
                            ? `${(formData.cdlType || 'Class A').toUpperCase()} • ${formData.drivingExperienceYears} YRS`
                            : `${(formData.cdlType || 'Class A').toUpperCase()} • ${formData.experienceYears || '—'}`
                          }
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                {selectedPosition === 'investor' && (formData.capCard || formData.annualTruckInspection || formData.truckEngine || formData.truckUnderEngine || formData.truckTires) && (
                  <div>
                    <div className="text-[10px] font-mono text-text-secondary/60 uppercase tracking-[0.2em] mb-1">Documents</div>
                    <div className="text-text-primary/80 text-sm font-mono space-y-1">
                      {formData.capCard && (
                        <div>
                          Registration Card (CAP):{' '}
                          {formData.capCardUrl ? (
                            <a href={formData.capCardUrl} target="_blank" rel="noreferrer" className="text-lime-dark dark:text-lime underline break-all">{formData.capCardUrl}</a>
                          ) : formData.capCard.name}
                        </div>
                      )}
                      {formData.annualTruckInspection && (
                        <div>
                          Annual Truck Inspection:{' '}
                          {formData.annualTruckInspectionUrl ? (
                            <a href={formData.annualTruckInspectionUrl} target="_blank" rel="noreferrer" className="text-lime-dark dark:text-lime underline break-all">{formData.annualTruckInspectionUrl}</a>
                          ) : formData.annualTruckInspection.name}
                        </div>
                      )}
                      {formData.truckEngine && (
                        <div>
                          Truck Photo – Engine:{' '}
                          {formData.truckEngineUrl ? (
                            <a href={formData.truckEngineUrl} target="_blank" rel="noreferrer" className="text-lime-dark dark:text-lime underline break-all">{formData.truckEngineUrl}</a>
                          ) : formData.truckEngine.name}
                        </div>
                      )}
                      {formData.truckUnderEngine && (
                        <div>
                          Truck Photo – Under Engine:{' '}
                          {formData.truckUnderEngineUrl ? (
                            <a href={formData.truckUnderEngineUrl} target="_blank" rel="noreferrer" className="text-lime-dark dark:text-lime underline break-all">{formData.truckUnderEngineUrl}</a>
                          ) : formData.truckUnderEngine.name}
                        </div>
                      )}
                      {formData.truckTires && (
                        <div>
                          Truck Photo – Tires:{' '}
                          {formData.truckTiresUrl ? (
                            <a href={formData.truckTiresUrl} target="_blank" rel="noreferrer" className="text-lime-dark dark:text-lime underline break-all">{formData.truckTiresUrl}</a>
                          ) : formData.truckTires.name}
                        </div>
                      )}
                    </div>
                  </div>
                )}
                {selectedPosition === 'company' && (formData.licenseFront || formData.licenseBack || formData.medicalCard || formData.resumeDoc) && (
                  <div>
                    <div className="text-[10px] font-mono text-text-secondary/60 uppercase tracking-[0.2em] mb-1">Documents</div>
                    <div className="text-text-primary/80 text-sm font-mono">
                      {formData.licenseFront && <>License (front): {formData.licenseFront.name}</>}
                      {formData.licenseBack && <> · License (back): {formData.licenseBack.name}</>}
                      {formData.medicalCard && <> · Medical: {formData.medicalCard.name}</>}
                      {formData.resumeDoc && <> · Resume: {formData.resumeDoc.name}</>}
                    </div>
                  </div>
                )}
                {selectedPosition === 'owner' && (formData.licenseFront || formData.licenseBack || formData.medicalCard || formData.annualTruckInspection || formData.truckEngine || formData.truckUnderEngine || formData.truckTires) && (
                  <div>
                    <div className="text-[10px] font-mono text-text-secondary/60 uppercase tracking-[0.2em] mb-1">Documents & Truck</div>
                    <div className="text-text-primary/80 text-sm font-mono space-y-1">
                      {formData.licenseFront && <div>License (front): {formData.licenseFront.name}</div>}
                      {formData.licenseBack && <div>License (back): {formData.licenseBack.name}</div>}
                      {formData.medicalCard && <div>Medical card: {formData.medicalCard.name}</div>}
                      {formData.annualTruckInspection && <div>Annual truck inspection: {formData.annualTruckInspection.name}</div>}
                      {formData.truckEngine && <div>Truck (engine): {formData.truckEngine.name}</div>}
                      {formData.truckUnderEngine && <div>Truck (under engine): {formData.truckUnderEngine.name}</div>}
                      {formData.truckTires && <div>Truck (tires): {formData.truckTires.name}</div>}
                    </div>
                  </div>
                )}
                {submitError && (
                  <p className="text-red-500 dark:text-red-400 text-sm font-mono">{submitError}</p>
                )}
                <label className="flex items-start gap-4 cursor-pointer group">
                  <div className="relative mt-0.5">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={formData.termsAccepted}
                      onChange={(e) => setFormData({ ...formData, termsAccepted: e.target.checked })}
                    />
                    <div className="w-5 h-5 bg-transparent border-2 border-foreground/30 rounded-sm peer-checked:bg-lime-dark dark:peer-checked:bg-lime peer-checked:border-lime-dark dark:peer-checked:border-lime transition-all" />
                    <CheckCircle2 className="absolute top-0 left-0 w-5 h-5 text-white dark:text-black opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none" />
                  </div>
                  <span className="text-sm text-text-primary leading-relaxed">
                    I confirm that the information provided is accurate and I agree to AKA FS LLC’ terms and conditions regarding driver recruitment and data handling.
                  </span>
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Footer / Navigation Buttons */}
        <div className="p-6 md:p-8 border-t border-foreground/5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-secondary">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-[10px] text-text-secondary/70 uppercase tracking-widest">
              Submission ID: #AKA-{Math.random().toString(36).substr(2, 6).toUpperCase()}
            </span>
          </div>

          <div className="flex gap-4 w-full md:w-auto">
            {currentStep > 1 && (
              <button 
                onClick={prevStep}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-4 border border-foreground/10 text-text-primary font-space font-bold text-xs uppercase tracking-widest hover:bg-foreground/5 transition-all"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            )}

            {currentStep < STEP_COUNT ? (
              <button 
                onClick={nextStep}
                disabled={!canContinue}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-8 py-4 bg-lime-dark dark:bg-lime text-white dark:text-[#0A0F1A] font-space font-black text-xs uppercase tracking-widest hover:opacity-90 disabled:opacity-30 transition-all group"
              >
                Continue
                <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
            ) : (
              <button
                onClick={handleSubmitApplication}
                disabled={!formData.termsAccepted || isSubmitting}
                className="group flex-1 md:flex-none flex items-center justify-center gap-2 px-8 py-4 bg-lime-dark dark:bg-lime text-white dark:text-[#0A0F1A] font-space font-black text-xs uppercase tracking-widest hover:opacity-90 disabled:opacity-30 transition-all shadow-[0_0_30_rgba(184,255,44,0.3)]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Submitting…
                  </>
                ) : (
                  <>
                    Submit Application
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DriverApplicationForm;

