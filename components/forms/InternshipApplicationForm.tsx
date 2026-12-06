"use client";

import React, { useState } from "react";
import { CheckCircle2, AlertCircle, Loader2, Send } from "lucide-react";

interface InternshipOption {
  id: string;
  title: string;
  organization: string;
}

interface Props {
  internships: InternshipOption[];
  defaultInternshipId?: string;
}

const inputClass =
  "w-full px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00A3E0]/60";
const labelClass =
  "block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5";

const emptyForm = {
  fullName: "",
  email: "",
  phone: "",
  university: "Jazeera University",
  department: "",
  yearOfStudy: "",
  skills: "",
  cvUrl: "",
  motivation: "",
  website: "",
};

export function InternshipApplicationForm({ internships, defaultInternshipId }: Props) {
  const initialId =
    defaultInternshipId && internships.some((i) => i.id === defaultInternshipId)
      ? defaultInternshipId
      : "";

  const [internshipId, setInternshipId] = useState(initialId);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update =
    (field: keyof typeof emptyForm) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (form.fullName.trim().length < 2) return setError("Please enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      return setError("Please enter a valid email address.");
    if (form.phone.trim().length < 5) return setError("Please enter a valid phone number.");
    if (form.motivation.trim().length < 20)
      return setError("Please tell us why you want this internship (at least 20 characters).");

    setLoading(true);
    try {
      const res = await fetch("/api/internships/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, internshipId: internshipId || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.error || "Something went wrong. Please try again.");
      } else {
        setSuccess(true);
      }
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="text-center py-10">
        <span className="grid place-items-center w-16 h-16 mx-auto mb-5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-8 h-8" />
        </span>
        <h3 className="text-xl font-bold text-slate-900 dark:text-white">Application received</h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Thank you. The JANIC team will review your application and contact you by email or phone.
        </p>
        <button
          type="button"
          onClick={() => {
            setForm(emptyForm);
            setSuccess(false);
          }}
          className="mt-6 px-6 py-2.5 rounded-full border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          Submit another application
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div>
        <label className={labelClass}>Internship</label>
        <select
          value={internshipId}
          onChange={(e) => setInternshipId(e.target.value)}
          className={inputClass}
        >
          <option value="">General application (any internship)</option>
          {internships.map((i) => (
            <option key={i.id} value={i.id}>
              {i.title} — {i.organization}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className={labelClass}>Full name *</label>
          <input className={inputClass} value={form.fullName} onChange={update("fullName")} />
        </div>
        <div>
          <label className={labelClass}>Email *</label>
          <input
            type="email"
            className={inputClass}
            value={form.email}
            onChange={update("email")}
            placeholder="student@example.com"
          />
        </div>
        <div>
          <label className={labelClass}>Phone *</label>
          <input
            className={inputClass}
            value={form.phone}
            onChange={update("phone")}
            placeholder="+252 ..."
          />
        </div>
        <div>
          <label className={labelClass}>University</label>
          <input
            className={inputClass}
            value={form.university}
            onChange={update("university")}
          />
        </div>
        <div>
          <label className={labelClass}>Department / Faculty</label>
          <input
            className={inputClass}
            value={form.department}
            onChange={update("department")}
            placeholder="e.g. Computer Science & IT"
          />
        </div>
        <div>
          <label className={labelClass}>Year of study</label>
          <select className={inputClass} value={form.yearOfStudy} onChange={update("yearOfStudy")}>
            <option value="">Select...</option>
            <option value="Year 1">Year 1</option>
            <option value="Year 2">Year 2</option>
            <option value="Year 3">Year 3</option>
            <option value="Year 4">Year 4</option>
            <option value="Graduate">Graduate</option>
          </select>
        </div>
      </div>

      <div>
        <label className={labelClass}>Skills</label>
        <textarea
          rows={2}
          className={inputClass}
          value={form.skills}
          onChange={update("skills")}
          placeholder="e.g. Next.js, Python, networking, graphic design"
        />
      </div>

      <div>
        <label className={labelClass}>CV / Portfolio link (optional)</label>
        <input
          className={inputClass}
          value={form.cvUrl}
          onChange={update("cvUrl")}
          placeholder="https://drive.google.com/... or LinkedIn / GitHub link"
        />
      </div>

      <div>
        <label className={labelClass}>Why do you want this internship? *</label>
        <textarea
          rows={5}
          className={inputClass}
          value={form.motivation}
          onChange={update("motivation")}
        />
      </div>

      {/* Honeypot (hidden from people, bots tend to fill it) */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={form.website}
            onChange={update("website")}
          />
        </label>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#0075ff] hover:bg-[#0064dd] disabled:opacity-60 text-white text-sm font-bold shadow-md shadow-blue-500/20 transition-colors cursor-pointer"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        {loading ? "Submitting..." : "Submit Application"}
      </button>
    </form>
  );
}
