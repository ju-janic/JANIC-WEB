"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X, Loader2, ExternalLink } from "lucide-react";

interface InternshipRow {
  id: string;
  title: string;
  organization: string;
  location: string;
  mode: string;
  duration: string;
  deadline: string;
  department: string | null;
  description: string;
  requirements: string | null;
  isActive: boolean;
  order: number;
}

interface ApplicationRow {
  id: string;
  internshipId: string | null;
  internship: { title: string } | null;
  fullName: string;
  email: string;
  phone: string;
  university: string;
  department: string | null;
  yearOfStudy: string | null;
  skills: string | null;
  motivation: string;
  cvUrl: string | null;
  status: string;
  createdAt: string;
}

const STATUSES = ["NEW", "SHORTLISTED", "ACCEPTED", "REJECTED"];

const statusStyle: Record<string, string> = {
  NEW: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
  SHORTLISTED: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
  ACCEPTED: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  REJECTED: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800",
};

const emptyForm = {
  title: "",
  organization: "JANIC",
  location: "Mogadishu",
  mode: "On-site",
  duration: "3 months",
  deadline: "Rolling admissions",
  department: "",
  description: "",
  requirements: "",
  isActive: true,
  order: 0,
};

const inputClass =
  "w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0875D1]";
const labelClass =
  "block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1";

export function InternshipManager({
  initialInternships,
  initialApplications,
}: {
  initialInternships: InternshipRow[];
  initialApplications: ApplicationRow[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"internships" | "applications">("internships");
  const [internships, setInternships] = useState(initialInternships);
  const [applications, setApplications] = useState(initialApplications);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [openApp, setOpenApp] = useState<string | null>(null);
  const [filter, setFilter] = useState("ALL");

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm, order: internships.length + 1 });
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (i: InternshipRow) => {
    setEditingId(i.id);
    setForm({
      title: i.title,
      organization: i.organization,
      location: i.location,
      mode: i.mode,
      duration: i.duration,
      deadline: i.deadline,
      department: i.department || "",
      description: i.description,
      requirements: i.requirements || "",
      isActive: i.isActive,
      order: i.order,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const res = await fetch(
        editingId ? `/api/admin/internships/${editingId}` : "/api/admin/internships",
        {
          method: editingId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, order: Number(form.order) || 0 }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setFormError(data.error || "Failed to save internship");
        return;
      }
      const saved: InternshipRow = data.internship;
      setInternships((prev) =>
        editingId ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev]
      );
      setFormOpen(false);
      router.refresh();
    } catch {
      setFormError("Network error");
    } finally {
      setSaving(false);
    }
  };

  const removeInternship = async (i: InternshipRow) => {
    if (!window.confirm(`Delete "${i.title}"? Existing applications will be kept.`)) return;
    const res = await fetch(`/api/admin/internships/${i.id}`, { method: "DELETE" });
    if (res.ok) {
      setInternships((prev) => prev.filter((p) => p.id !== i.id));
      router.refresh();
    } else {
      window.alert("Failed to delete internship");
    }
  };

  const toggleActive = async (i: InternshipRow) => {
    const res = await fetch(`/api/admin/internships/${i.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !i.isActive }),
    });
    if (res.ok) {
      setInternships((prev) =>
        prev.map((p) => (p.id === i.id ? { ...p, isActive: !i.isActive } : p))
      );
      router.refresh();
    }
  };

  const setStatus = async (a: ApplicationRow, status: string) => {
    const res = await fetch(`/api/admin/internship-applications/${a.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setApplications((prev) => prev.map((p) => (p.id === a.id ? { ...p, status } : p)));
      router.refresh();
    } else {
      window.alert("Failed to update status");
    }
  };

  const removeApplication = async (a: ApplicationRow) => {
    if (!window.confirm(`Delete the application from ${a.fullName}?`)) return;
    const res = await fetch(`/api/admin/internship-applications/${a.id}`, { method: "DELETE" });
    if (res.ok) {
      setApplications((prev) => prev.filter((p) => p.id !== a.id));
      router.refresh();
    } else {
      window.alert("Failed to delete application");
    }
  };

  const visibleApps =
    filter === "ALL" ? applications : applications.filter((a) => a.status === filter);

  const countFor = (id: string) => applications.filter((a) => a.internshipId === id).length;

  return (
    <div className="space-y-5">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(["internships", "applications"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-full text-sm font-bold transition-colors cursor-pointer ${
              tab === t
                ? "bg-[#0875D1] text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
            }`}
          >
            {t === "internships"
              ? `Internships (${internships.length})`
              : `Applications (${applications.length})`}
          </button>
        ))}
      </div>

      {tab === "internships" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0875D1] hover:bg-[#0664b3] text-white text-sm font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Internship
            </button>
          </div>

          <div className="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Organization</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Deadline</th>
                  <th className="py-3 px-4">Applications</th>
                  <th className="py-3 px-4">Visible</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {internships.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      No internships yet. Click &quot;Add Internship&quot;.
                    </td>
                  </tr>
                )}
                {internships.map((i) => (
                  <tr key={i.id} className="border-b border-slate-100 dark:border-slate-800/60">
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">{i.title}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{i.organization}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">{i.duration}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">{i.deadline}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{countFor(i.id)}</td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => toggleActive(i)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                          i.isActive
                            ? statusStyle.ACCEPTED
                            : "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                        }`}
                      >
                        {i.isActive ? "Open" : "Hidden"}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex justify-end gap-1">
                        <a
                          href={`/admin/internships/${i.id}/certificates`}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#0875D1] hover:bg-sky-50 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          Certificates
                        </a>
                        <button
                          type="button"
                          onClick={() => openEdit(i)}
                          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeInternship(i)}
                          className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "applications" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {["ALL", ...STATUSES].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setFilter(s)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                  filter === s
                    ? "bg-[#0875D1] text-white border-[#0875D1]"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800"
                }`}
              >
                {s === "ALL" ? "All" : s.charAt(0) + s.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3 px-4">Applicant</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Internship</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleApps.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      No applications.
                    </td>
                  </tr>
                )}
                {visibleApps.map((a) => (
                  <React.Fragment key={a.id}>
                    <tr className="border-b border-slate-100 dark:border-slate-800/60 align-top">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{a.fullName}</p>
                        <p className="text-xs text-slate-500">
                          {a.university}
                          {a.department ? ` • ${a.department}` : ""}
                          {a.yearOfStudy ? ` • ${a.yearOfStudy}` : ""}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        <p>{a.email}</p>
                        <p className="text-xs text-slate-500">{a.phone}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {a.internship?.title || "General application"}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {new Date(a.createdAt).toLocaleDateString("en-GB")}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={a.status}
                          onChange={(e) => setStatus(a, e.target.value)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                            statusStyle[a.status] || statusStyle.NEW
                          }`}
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s.charAt(0) + s.slice(1).toLowerCase()}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setOpenApp(openApp === a.id ? null : a.id)}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {openApp === a.id ? "Hide" : "Details"}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeApplication(a)}
                            className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {openApp === a.id && (
                      <tr className="bg-slate-50 dark:bg-slate-950/50 border-b border-slate-100 dark:border-slate-800/60">
                        <td colSpan={6} className="px-4 py-4 space-y-3 text-sm">
                          <div>
                            <p className={labelClass}>Why this internship</p>
                            <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line">{a.motivation}</p>
                          </div>
                          {a.skills && (
                            <div>
                              <p className={labelClass}>Skills</p>
                              <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line">{a.skills}</p>
                            </div>
                          )}
                          {a.cvUrl && (
                            <a
                              href={a.cvUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-[#0875D1] font-semibold hover:underline"
                            >
                              <ExternalLink className="w-4 h-4" /> Open CV / Portfolio
                            </a>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / edit modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4">
          <form
            onSubmit={save}
            className="w-full max-w-2xl my-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingId ? "Edit Internship" : "Add Internship"}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className={labelClass}>Title *</label>
              <input
                className={inputClass}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Organization *</label>
                <input
                  className={inputClass}
                  value={form.organization}
                  onChange={(e) => setForm({ ...form, organization: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Department</label>
                <input
                  className={inputClass}
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Location *</label>
                <input
                  className={inputClass}
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Mode</label>
                <select
                  className={inputClass}
                  value={form.mode}
                  onChange={(e) => setForm({ ...form, mode: e.target.value })}
                >
                  <option>On-site</option>
                  <option>Remote</option>
                  <option>Hybrid</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Duration *</label>
                <input
                  className={inputClass}
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  placeholder="e.g. 3 months"
                />
              </div>
              <div>
                <label className={labelClass}>Deadline *</label>
                <input
                  className={inputClass}
                  value={form.deadline}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                  placeholder="e.g. 31 Jan 2027 or Rolling admissions"
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Description *</label>
              <textarea
                rows={4}
                className={inputClass}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div>
              <label className={labelClass}>Requirements (one per line)</label>
              <textarea
                rows={4}
                className={inputClass}
                value={form.requirements}
                onChange={(e) => setForm({ ...form, requirements: e.target.value })}
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="w-4 h-4"
                />
                Open (visible on the public page)
              </label>
              <div className="flex items-center gap-2">
                <span className={labelClass + " mb-0"}>Order</span>
                <input
                  type="number"
                  className={inputClass + " w-20"}
                  value={form.order}
                  onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
                />
              </div>
            </div>

            {formError && (
              <p className="text-sm text-red-600 dark:text-red-400">{formError}</p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0875D1] hover:bg-[#0664b3] disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {editingId ? "Save changes" : "Create internship"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
