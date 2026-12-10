import { FormEvent, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { api } from '../lib/api';
import { useSite } from '../components/SiteLayout';

const input = 'w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20';
const INSTITUTION_TYPES = ['School', 'College', 'Higher Secondary', 'Coaching Institute', 'Training Centre', 'Educational Group / Chain', 'Other'];

function Field({ label, error, required, children }: { label: string; error?: string[]; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{label}{required && <span className="text-red-600"> *</span>}</span>
      {children}
      {error?.[0] && <span className="mt-1 block text-xs text-red-600">{error[0]}</span>}
    </label>
  );
}

function Confirmation({ reference, what }: { reference: string; what: string }) {
  return (
    <div role="status" className="rounded-xl2 border border-green-200 bg-green-50 p-8 text-center">
      <h2 className="text-2xl font-bold text-green-800">Thank you — we have received your {what}.</h2>
      <p className="mt-3 text-slate-700">Your reference number is</p>
      <p className="mt-1 font-mono text-2xl font-bold tracking-wide">{reference}</p>
      <p className="mt-3 text-sm text-slate-600">Please quote this number in any follow-up. Our team will get back to you.</p>
    </div>
  );
}

function useSubmit(endpoint: string) {
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState('');
  async function submit(body: unknown) {
    setBusy(true); setErrors({}); setFormError('');
    try { setReference((await api<{ reference: string }>(endpoint, { method: 'POST', body })).reference); }
    catch (e: any) { setErrors(e.issues || {}); setFormError(e.status === 429 ? 'Too many attempts. Please try again in a few minutes.' : e.message); }
    finally { setBusy(false); }
  }
  return { errors, formError, busy, reference, submit };
}

// Hidden honeypot: humans never see/fill it, bots usually do. Server rejects non-empty values.
const Honeypot = () => <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />;
const formData = (e: FormEvent<HTMLFormElement>) => Object.fromEntries(new FormData(e.currentTarget).entries());

export function DemoPage() {
  const { data } = useSite();
  const page = data?.settings?.demoPage || {};
  const modules = useQuery({ queryKey: ['modules'], queryFn: () => api<any[]>('/api/public/modules') });
  const { errors, formError, busy, reference, submit } = useSubmit('/api/public/demo-requests');
  const [picked, setPicked] = useState<string[]>([]);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); submit({ ...formData(e), modulesOfInterest: picked }); };

  return (
    <div className="mx-auto max-w-3xl px-6 py-14">
      <Helmet><title>{page.seoTitle || 'Request a Demo'}</title></Helmet>
      <h1 className="text-4xl font-extrabold">{page.heading || 'Request a Demo'}</h1>
      {page.intro && <p className="mt-3 text-slate-600">{page.intro}</p>}
      <div className="mt-8">
        {reference ? <Confirmation reference={reference} what="demo request" /> : (
          <form onSubmit={onSubmit} className="relative grid gap-4 md:grid-cols-2" noValidate>
            <Honeypot />
            <Field label="Institution Name" required error={errors.institutionName}><input name="institutionName" required maxLength={200} className={input} /></Field>
            <Field label="Contact Person" required error={errors.contactPerson}><input name="contactPerson" required maxLength={120} className={input} /></Field>
            <Field label="Designation" error={errors.designation}><input name="designation" maxLength={120} className={input} /></Field>
            <Field label="Email" required error={errors.email}><input name="email" type="email" required className={input} /></Field>
            <Field label="Mobile Number" required error={errors.mobile}><input name="mobile" type="tel" required className={input} placeholder="+91 …" /></Field>
            <Field label="Institution Type" error={errors.institutionType}>
              <select name="institutionType" className={input} defaultValue=""><option value="" disabled>Select…</option>{INSTITUTION_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
            </Field>
            <Field label="Number of Students" error={errors.studentCount}><input name="studentCount" inputMode="numeric" maxLength={40} className={input} /></Field>
            <Field label="Current Management System" error={errors.currentSystem}><input name="currentSystem" maxLength={200} className={input} placeholder="e.g. none / spreadsheets / other software" /></Field>
            {!!modules.data?.length && (
              <fieldset className="md:col-span-2">
                <legend className="mb-2 text-sm font-medium">Modules of Interest</legend>
                <div className="flex flex-wrap gap-2">
                  {modules.data.map((m) => (
                    <label key={m._id} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${picked.includes(m.name) ? 'border-brand bg-brand text-white' : 'border-slate-300'}`}>
                      <input type="checkbox" className="sr-only" checked={picked.includes(m.name)} onChange={() => setPicked((p) => (p.includes(m.name) ? p.filter((x) => x !== m.name) : [...p, m.name]))} />{m.name}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <div className="md:col-span-2"><Field label="Message" error={errors.message}><textarea name="message" rows={4} maxLength={2000} className={input} /></Field></div>
            {formError && <p role="alert" className="text-sm text-red-600 md:col-span-2">{formError}</p>}
            <div className="md:col-span-2"><button disabled={busy} className="rounded-xl bg-brand px-6 py-3 font-semibold text-white disabled:opacity-60">{busy ? 'Sending…' : 'Submit Request'}</button></div>
          </form>
        )}
      </div>
    </div>
  );
}

// Only Google Maps embed URLs are accepted, so CMS content can't frame arbitrary sites.
const mapOk = (u?: string) => !!u && /^https:\/\/www\.google\.com\/maps\/embed\?/.test(u);

export function ContactPage() {
  const { data } = useSite();
  const s = data?.settings || {};
  const c = s.contact || {};
  const page = s.contactPage || {};
  const { errors, formError, busy, reference, submit } = useSubmit('/api/public/contact-requests');
  const wa = (c.whatsapp || '').replace(/\D/g, '');

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-2">
      <Helmet><title>{page.seoTitle || 'Contact Us'}</title></Helmet>
      <div>
        <h1 className="text-4xl font-extrabold">{page.heading || 'Contact Us'}</h1>
        {page.intro && <p className="mt-3 text-slate-600">{page.intro}</p>}
        <dl className="mt-6 space-y-3 text-sm">
          {c.address && <div><dt className="font-semibold">Address</dt><dd className="text-slate-600">{c.address}</dd></div>}
          {(c.phone || c.mobile) && <div><dt className="font-semibold">Phone</dt><dd className="text-slate-600">{[c.phone, c.mobile].filter(Boolean).join(' · ')}</dd></div>}
          {!!c.emails?.length && <div><dt className="font-semibold">Email</dt>{c.emails.map((e: string) => <dd key={e}><a className="text-brand" href={`mailto:${e}`}>{e}</a></dd>)}</div>}
          {c.hours && <div><dt className="font-semibold">Opening Hours</dt><dd className="text-slate-600">{c.hours}</dd></div>}
        </dl>
        {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block rounded-xl border border-green-600 px-5 py-2.5 text-sm font-semibold text-green-700">Chat on WhatsApp</a>}
        {mapOk(c.mapEmbed) && <iframe title="Map" src={c.mapEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="mt-6 h-64 w-full rounded-xl2 border-0" />}
      </div>

      <div>
        {reference ? <Confirmation reference={reference} what="message" /> : (
          <form onSubmit={(e) => { e.preventDefault(); submit(formData(e)); }} className="relative grid gap-4" noValidate>
            <Honeypot />
            <Field label="Name" required error={errors.name}><input name="name" required maxLength={120} className={input} /></Field>
            <Field label="Email" required error={errors.email}><input name="email" type="email" required className={input} /></Field>
            <Field label="Phone" error={errors.phone}><input name="phone" type="tel" maxLength={30} className={input} /></Field>
            <Field label="Subject" error={errors.subject}><input name="subject" maxLength={200} className={input} /></Field>
            <Field label="Message" required error={errors.message}><textarea name="message" required rows={5} maxLength={3000} className={input} /></Field>
            {formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}
            <div><button disabled={busy} className="rounded-xl bg-brand px-6 py-3 font-semibold text-white disabled:opacity-60">{busy ? 'Sending…' : 'Send Message'}</button></div>
          </form>
        )}
      </div>
    </div>
  );
}
