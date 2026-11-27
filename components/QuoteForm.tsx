'use client';

import React, { useState, useEffect, useRef, useActionState, startTransition } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, AlertCircle, ArrowRight, MessageSquare, Loader2 } from 'lucide-react';
import { sendQuoteRequest, type ContactState } from '@/app/contact/actions';

const initialState: ContactState = { status: 'idle' };

export default function QuoteForm() {
  const searchParams = useSearchParams();
  const [state, formAction, pending] = useActionState(sendQuoteRequest, initialState);
  const [dismissed, setDismissed] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const [service, setService] = useState('');
  const [more, setMore] = useState('');
  const formRef = useRef<HTMLFormElement>(null);

  // Pre-fill from query params
  useEffect(() => {
    const serviceParam = searchParams.get('service');
    const enquiryParam = searchParams.get('enquiry');

    if (serviceParam) {
      const serviceMap: Record<string, string> = {
        'consultancy': 'Consultancy & Design',
        'structural': 'Structural & Civil Works',
        'building': 'Building Construction',
        'roads': 'Road Works & Civil Works',
        'water': 'Water & Sanitation',
        'electrical': 'Electrical & Mechanical',
        'project-management': 'Project Management & Supervision',
        'procurement': 'Procurement & Maintenance',
        'consulting': 'Consulting & Project Management'
      };
      setService(serviceMap[serviceParam] || serviceParam);
    }

    if (enquiryParam === 'documents') {
      setMore('Please share the compliance documents for a tender.');
    } else if (enquiryParam === 'references') {
      setMore('Please share project references.');
    }
  }, [searchParams]);

  useEffect(() => {
    setStartedAt(Date.now());
  }, []);

  const submitted = state.status === 'success' && !dismissed;
  const waLink =
    state.status === 'success' && state.waText
      ? `https://wa.me/254722902688?text=${encodeURIComponent(state.waText)}`
      : 'https://wa.me/254722902688';

  // Synchronize aria-invalid with :user-invalid state (Modern Web Guidance)
  const syncAria = (el: HTMLElement | null) => {
    if (!el || !(el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement)) return;
    el.setAttribute('aria-invalid', el.matches(':user-invalid') ? 'true' : 'false');
  };

  // Client-side check before handing off to the server action.
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    // Submitting manually (rather than via the form's action prop) keeps what
    // the visitor typed if sending fails, instead of React resetting the form.
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      form.querySelectorAll<HTMLElement>('input, select, textarea').forEach((el) => syncAria(el));
      const firstInvalid = form.querySelector<HTMLElement>(':invalid');
      firstInvalid?.focus();
      return;
    }
    const data = new FormData(form);
    setDismissed(false);
    startTransition(() => formAction(data));
  };

  return (
    <div className="bg-white p-8 sm:p-10 rounded-2xl border border-slate-200 shadow-sm space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-brand-navy">Tell us about your project</h2>
      </div>

      {submitted ? (
        <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 space-y-4">
          <div className="flex items-center gap-3 font-bold text-lg text-emerald-900">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
            <span>Thank you. Your request has been sent to our team.</span>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            Our civil and structural engineering team will review your brief and contact you shortly with clear next steps. For immediate assistance or urgent tenders, you can hand over this request directly via WhatsApp:
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-emerald-600 text-white rounded-lg text-sm font-bold hover:bg-emerald-700 transition-colors shadow-md"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Forward Enquiry to WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => {
                setDismissed(true);
                setStartedAt(Date.now());
                setMore('');
              }}
              className="inline-flex items-center justify-center px-4 py-3 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
            >
              Submit Another Request
            </button>
          </div>
        </div>
      ) : (
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
          {state.status === 'error' ? (
            <div role="alert" className="flex items-start gap-2 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{state.message}</span>
            </div>
          ) : null}

          {/* Spam protection: hidden from people, tempting to bots */}
          <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
            <label htmlFor="website">Website</label>
            <input type="text" id="website" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          <input type="hidden" name="started_at" value={startedAt} />

          {/* Full Name */}
          <div className="field">
            <label htmlFor="full-name" className="block text-sm font-semibold text-slate-800 mb-1">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="full-name"
              name="full_name"
              required
              autoComplete="name"
              className="form-input"
              placeholder="e.g. David Mwangi"
              onBlur={(e) => syncAria(e.currentTarget)}
              onInput={(e) => syncAria(e.currentTarget)}
              aria-describedby="full-name-error"
            />
            <div id="full-name-error" className="field-error-msg">
              <AlertCircle className="w-3.5 h-3.5" /> Please enter your full name.
            </div>
          </div>

          {/* Organisation */}
          <div className="field">
            <label htmlFor="organization" className="block text-sm font-semibold text-slate-800 mb-1">
              Organisation / Company <span className="text-xs text-slate-500 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              id="organization"
              name="organization"
              autoComplete="organization"
              className="form-input"
              placeholder="e.g. County Department, NGO name or Company"
            />
          </div>

          {/* Phone & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="field">
              <label htmlFor="phone" className="block text-sm font-semibold text-slate-800 mb-1">
                Phone Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                required
                autoComplete="tel"
                className="form-input"
                placeholder="e.g. 0722 000 000"
                onBlur={(e) => syncAria(e.currentTarget)}
                onInput={(e) => syncAria(e.currentTarget)}
                aria-describedby="phone-error"
              />
              <div id="phone-error" className="field-error-msg">
                <AlertCircle className="w-3.5 h-3.5" /> Please enter a valid phone number.
              </div>
            </div>
            <div className="field">
              <label htmlFor="email" className="block text-sm font-semibold text-slate-800 mb-1">
                Email Address <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                required
                autoComplete="email"
                className="form-input"
                placeholder="e.g. name@organisation.co.ke"
                onBlur={(e) => syncAria(e.currentTarget)}
                onInput={(e) => syncAria(e.currentTarget)}
                aria-describedby="email-error"
              />
              <div id="email-error" className="field-error-msg">
                <AlertCircle className="w-3.5 h-3.5" /> Please enter a valid email address.
              </div>
            </div>
          </div>

          {/* Service Needed */}
          <div className="field">
            <label htmlFor="service-needed" className="block text-sm font-semibold text-slate-800 mb-1">
              Service Needed <span className="text-red-500">*</span>
            </label>
            <select
              id="service-needed"
              name="service_needed"
              required
              value={service}
              onChange={(e) => setService(e.target.value)}
              className="form-select"
              onBlur={(e) => syncAria(e.currentTarget)}
              onInput={(e) => syncAria(e.currentTarget)}
              aria-describedby="service-needed-error"
            >
              <option value="" disabled>Select the primary service required</option>
              <option value="Consultancy & Design">Consultancy &amp; Design</option>
              <option value="Structural & Civil Works">Structural &amp; Civil Works</option>
              <option value="Building Construction">Building Construction</option>
              <option value="Road Works & Civil Works">Road Works &amp; Civil Works (NCA 8)</option>
              <option value="Water & Sanitation">Water &amp; Sanitation (NCA 8)</option>
              <option value="Electrical & Mechanical">Electrical &amp; Mechanical</option>
              <option value="Project Management & Supervision">Project Management &amp; Supervision</option>
              <option value="Procurement & Maintenance">Procurement &amp; Maintenance</option>
              <option value="Consulting & Project Management">Consulting &amp; Project Management</option>
              <option value="Not sure yet">Not sure yet (Need Engineering Advisory)</option>
            </select>
            <div id="service-needed-error" className="field-error-msg">
              <AlertCircle className="w-3.5 h-3.5" /> Please select the service needed.
            </div>
          </div>

          <div className="field">
            <label htmlFor="location" className="block text-sm font-semibold text-slate-800 mb-1">
              Project Location <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="location"
              name="location"
              required
              className="form-input"
              placeholder="e.g. Ongata Rongai, Kajiado"
              onBlur={(e) => syncAria(e.currentTarget)}
              onInput={(e) => syncAria(e.currentTarget)}
              aria-describedby="location-error"
            />
            <div id="location-error" className="field-error-msg">
              <AlertCircle className="w-3.5 h-3.5" /> Please provide the project location.
            </div>
          </div>

          <div className="field">
            <label htmlFor="more" className="block text-sm font-semibold text-slate-800 mb-1">
              More information
            </label>
            <textarea
              id="more"
              name="more"
              rows={4}
              value={more}
              onChange={(e) => setMore(e.target.value)}
              className="form-textarea"
            />
          </div>

          {/* Consent */}
          <div className="flex items-start gap-3 pt-2">
            <input
              type="checkbox"
              id="consent"
              name="consent"
              required
              className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-gold focus:ring-amber-400"
            />
            <label htmlFor="consent" className="text-xs text-slate-600">
              I agree to Jortin Limited contacting me about this enquiry. <span className="text-red-500">*</span>
            </label>
          </div>

          {/* Submit Button */}
          <div className="pt-4">
            <button
              type="submit"
              disabled={pending}
              aria-busy={pending}
              className="btn-gold w-full text-base py-3 cursor-pointer disabled:opacity-70 disabled:cursor-wait"
            >
              {pending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending…</span>
                </>
              ) : (
                <>
                  <span>Send My Request</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
