"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Download, Link2, Trash2, Pencil, Loader2, ArrowLeft } from "lucide-react";

interface Participant {
  id: string;
  fullName: string;
  projectTitle: string | null;
  category: string | null;
  certificateCode: string;
  status: string;
}

interface Props {
  internship: { id: string; title: string; startDate: string; endDate: string; isCompleted: boolean };
  participants: Participant[];
  categories: { name: string; count: number }[];
}

const inputClass =
  "px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0875D1]";
const labelClass =
  "block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1";
const card =
  "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5";

export function CertificateManager({ internship, participants: initial, categories }: Props) {
  const [participants, setParticipants] = useState(initial);
  const [start, setStart] = useState(internship.startDate);
  const [end, setEnd] = useState(internship.endDate);
  const [completed, setCompleted] = useState(internship.isCompleted);
  const [periodMsg, setPeriodMsg] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const base = `/api/admin/internships/${internship.id}`;

  const savePeriod = async () => {
    setPeriodMsg(null);
    const res = await fetch(`${base}/period`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ startDate: start || null, endDate: end || null, isCompleted: completed }),
    });
    const data = await res.json().catch(() => ({}));
    setPeriodMsg(res.ok && data.success ? "Saved" : data.error || "Failed to save");
  };

  const toggleCategory = (name: string) =>
    setSelected((prev) => (prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]));

  const importStudents = async () => {
    setImporting(true);
    setImportMsg(null);
    try {
      const res = await fetch(`${base}/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categories: selected }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setImportMsg(data.error || "Import failed");
        return;
      }
      setImportMsg(`Added ${data.created} student(s). Skipped ${data.skipped} already added.`);
      setTimeout(() => window.location.reload(), 900);
    } catch {
      setImportMsg("Network error");
    } finally {
      setImporting(false);
    }
  };

  const update = async (p: Participant, body: { fullName?: string; status?: string }) => {
    const res = await fetch(`${base}/participants/${p.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      setParticipants((prev) => prev.map((x) => (x.id === p.id ? { ...x, ...body } : x)));
    } else {
      window.alert("Failed to update");
    }
  };

  const rename = (p: Participant) => {
    const name = window.prompt("Correct the name on the certificate:", p.fullName);
    if (name && name.trim() && name.trim() !== p.fullName) update(p, { fullName: name.trim() });
  };

  const remove = async (p: Participant) => {
    if (!window.confirm(`Remove ${p.fullName}? Their certificate link will stop working.`)) return;
    const res = await fetch(`${base}/participants/${p.id}`, { method: "DELETE" });
    if (res.ok) setParticipants((prev) => prev.filter((x) => x.id !== p.id));
    else window.alert("Failed to delete");
  };

  const copyLink = async (code: string) => {
    const link = `${window.location.origin}/verify/certificate/${code}`;
    try {
      await navigator.clipboard.writeText(link);
      window.alert("Verification link copied");
    } catch {
      window.prompt("Copy this link:", link);
    }
  };

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return participants;
    return participants.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        (p.projectTitle || "").toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q) ||
        p.certificateCode.toLowerCase().includes(q)
    );
  }, [participants, search]);

  const issued = participants.filter((p) => p.status === "ISSUED").length;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/internships"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0875D1] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to internships
        </Link>
        <h1 className="mt-2 text-2xl font-extrabold text-foreground tracking-tight">Certificates</h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">{internship.title}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={card}>
          <h2 className="font-bold text-slate-900 dark:text-white mb-3">1. Internship period</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Start date</label>
              <input type="date" className={inputClass + " w-full"} value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div>
              <label className={labelClass}>End date</label>
              <input type="date" className={inputClass + " w-full"} value={end} onChange={(e) => setEnd(e.target.value)} />
            </div>
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={completed}
              onChange={(e) => setCompleted(e.target.checked)}
              className="w-4 h-4"
            />
            Show on the public Internships page as a completed programme
          </label>
          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={savePeriod}
              className="px-5 py-2 rounded-xl bg-[#0875D1] hover:bg-[#0664b3] text-white text-sm font-bold cursor-pointer"
            >
              Save period
            </button>
            {periodMsg && <span className="text-xs text-slate-500">{periodMsg}</span>}
          </div>
        </div>

        <div className={card}>
          <h2 className="font-bold text-slate-900 dark:text-white mb-1">2. Import students (innovation projects)</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            Pick categories, or leave all unchecked to import every innovation project&apos;s students.
          </p>
          <div className="flex flex-wrap gap-2 mb-3">
            {categories.map((c) => (
              <label
                key={c.name}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                  selected.includes(c.name)
                    ? "bg-[#0875D1] text-white border-[#0875D1]"
                    : "bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800"
                }`}
              >
                <input
                  type="checkbox"
                  className="hidden"
                  checked={selected.includes(c.name)}
                  onChange={() => toggleCategory(c.name)}
                />
                {c.name} ({c.count})
              </label>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={importStudents}
              disabled={importing}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#0875D1] hover:bg-[#0664b3] disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
            >
              {importing && <Loader2 className="w-4 h-4 animate-spin" />}
              Import students
            </button>
            {importMsg && <span className="text-xs text-slate-500">{importMsg}</span>}
          </div>
        </div>
      </div>

      <div className={card}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="font-bold text-slate-900 dark:text-white">
            3. Participants ({participants.length}) <span className="text-xs text-slate-500">• {issued} issued</span>
          </h2>
          <div className="flex items-center gap-2">
            <input
              className={inputClass}
              placeholder="Search name, project, code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <a
              href={`${base}/certificates-zip`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold whitespace-nowrap"
            >
              <Download className="w-4 h-4" /> Download all (ZIP)
            </a>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3">Project</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Certificate No</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No participants yet. Use &quot;Import students&quot; above.
                  </td>
                </tr>
              )}
              {visible.map((p) => (
                <tr key={p.id} className="border-b border-slate-100 dark:border-slate-800/60">
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100">{p.fullName}</td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{p.projectTitle || "-"}</td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">{p.category || "-"}</td>
                  <td className="py-2.5 px-3 font-mono text-xs text-slate-600 dark:text-slate-300">{p.certificateCode}</td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => update(p, { status: p.status === "ISSUED" ? "REVOKED" : "ISSUED" })}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                        p.status === "ISSUED"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                          : "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800"
                      }`}
                      title="Click to toggle"
                    >
                      {p.status === "ISSUED" ? "Issued" : "Revoked"}
                    </button>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex justify-end gap-1">
                      <a
                        href={`/api/certificates/${p.certificateCode}/pdf`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Open PDF"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                      <button type="button" onClick={() => copyLink(p.certificateCode)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" title="Copy verification link">
                        <Link2 className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => rename(p)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" title="Fix name">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => remove(p)} className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 cursor-pointer" title="Remove">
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
    </div>
  );
}
