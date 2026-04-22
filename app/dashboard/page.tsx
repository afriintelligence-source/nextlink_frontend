"use client";

import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { useRequireAuth } from "@/lib/useRequireAuth";
import { useAuth } from "@/components/auth/AuthContext";
import { api } from "@/lib/api";
import {
  Plus, Trash2, Sparkles, Loader2, Check, FilePlus, Download, X, GripVertical,
} from "lucide-react";
import { createPortal } from "react-dom";
import { Reorder, useDragControls } from "framer-motion";

// ─── Types ────────────────────────────────────────────────────────────────────

interface WorkExperience {
  id: string; jobTitle: string; companyName: string;
  startDate: string | null; endDate: string | null; bullets: string[];
}
interface Education {
  id: string; institution: string; degree: string; fieldOfStudy: string | null;
  startDate: string | null; endDate: string | null;
}
interface Project {
  id: string; projectName: string; description: string | null; technologies: string[];
}
interface Certification {
  id: string; certificationName: string;
  issuingOrganization: string | null; issueDate: string | null;
}
interface Reference {
  id: string; referentName: string;
  referentTitle: string | null; company: string | null;
  email: string | null; phone: string | null;
}
interface Skill {
  id: string; name: string;
  level: string | null; category: string | null;
}
interface CandidateProfile {
  id: string; fullName: string; professionalSummary: string | null;
  phone: string | null; location: string | null;
  email?: string | null;
  linkedinUrl: string | null; portfolioUrl: string | null;
  targetJobTitle: string | null; workPreference: string | null;
  workExperiences: WorkExperience[]; education: Education[];
  projects: Project[]; certifications: Certification[];
  references: Reference[]; skills: Skill[];
  customLinks?: { label: string; url: string }[];
}
// ─── Section Registry ─────────────────────────────────────────────────────────

const SECTION_DEFS = [
  { key: "summary", label: "Professional Summary", description: "A short intro about yourself" },
  { key: "work", label: "Work Experience", description: "Jobs and roles you've held" },
  { key: "edu", label: "Education", description: "Degrees and academic history" },
  { key: "projects", label: "Projects", description: "Personal or professional projects" },
  { key: "certs", label: "Certifications", description: "Courses, licenses, credentials" },
  { key: "skills", label: "Skills", description: "Technical and soft skills" },
  { key: "refs", label: "References", description: "Professional references" },
] as const;

type SectionKey = typeof SECTION_DEFS[number]["key"];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric" });
}
function toInputDate(iso: string | null) {
  if (!iso) return "";
  return iso.split("T")[0];
}

// ─── Inline editable text (transparent, doc-native feel) ─────────────────────

// Auto-expanding textarea — grows to show all content, never scrolls
function AutoTextarea({ value, onChange, placeholder, className = "" }: {
  value: string; onChange: (v: string) => void;
  placeholder?: string; className?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }, [value]);

  return (
    <textarea
      ref={ref}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={`input-doc w-full ${className}`}
      style={{ resize: "none", overflow: "hidden" }}
    />
  );
}

function InlineEdit({
  value, placeholder, className = "", multiline = false, onSave, style = {},
}: {
  value: string; placeholder: string; className?: string;
  multiline?: boolean; onSave: (v: string) => Promise<void>;
  style?: React.CSSProperties;
}) {
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLTextAreaElement & HTMLInputElement>(null);

  useEffect(() => { setDraft(value); }, [value]);

  function resize() {
    if (ref.current && multiline) {
      ref.current.style.height = "auto";
      ref.current.style.height = ref.current.scrollHeight + "px";
    }
  }
  useEffect(resize, [draft, multiline]);

  async function handleBlur() {
    const trimmed = draft.trim();
    if (trimmed === value.trim()) return;
    try { await onSave(trimmed); } catch { setDraft(value); }
  }

  const cls = `bg-transparent outline-none placeholder:text-slate-300 transition-colors ${className}`;

  if (multiline) {
    return (
      <textarea
        ref={ref as React.RefObject<HTMLTextAreaElement>}
        value={draft} placeholder={placeholder}
        onChange={(e) => { setDraft(e.target.value); resize(); }}
        onBlur={handleBlur} rows={1}
        className={cls} style={{ ...style, resize: "none", overflow: "hidden" }}
      />
    );
  }

  return (
    <div className="inline-grid align-top">
      <span className={`${cls} invisible row-start-1 col-start-1 whitespace-pre`} style={style}>
        {draft || placeholder}
      </span>
      <input
        ref={ref as React.RefObject<HTMLInputElement>}
        type="text" value={draft} placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={handleBlur} className={`${cls} row-start-1 col-start-1 p-0 m-0 border-none outline-none`} style={style}
      />
    </div>
  );
}

// ─── Document section heading ─────────────────────────────────────────────────

function DocSection({ title, onAdd, onEnhance, enhancing, children }: {
  title: string; onAdd: () => void;
  onEnhance?: () => void; enhancing?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-6 break-inside-auto">
      <div className="flex items-center justify-between mb-1 no-print">
        <div className="flex items-center gap-2">
          <h2 className="text-[20px] font-bold text-slate-900 uppercase tracking-wide" style={{ fontFamily: "var(--font-montserrat), sans-serif" }}>{title}</h2>
          {onEnhance && (
            <button
              onClick={onEnhance}
              disabled={enhancing}
              title="Enhance with AI"
              className="flex items-center gap-0.5 text-[11px] text-indigo-400 hover:text-indigo-600 disabled:opacity-50 transition-colors"
            >
              {enhancing ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : <Sparkles className="w-2.5 h-2.5" />}
            </button>
          )}
        </div>
        <button
          onClick={onAdd}
          className="flex items-center gap-0.5 text-[13px] text-indigo-400 hover:text-indigo-600 transition-colors"
        >
          <Plus className="w-2.5 h-2.5" /> Add
        </button>
      </div>
      <h2 className="text-[20px] font-bold text-slate-900 uppercase tracking-wide mb-1 hidden print:block" style={{ fontFamily: "var(--font-montserrat), sans-serif" }}>{title}</h2>
      <div className="border-t border-dashed border-slate-400 pt-3 space-y-4">{children}</div>
    </div>
  );
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────

function EditModal({ title, onClose, children }: {
  title: string; onClose: () => void; children: React.ReactNode;
}) {
  // Close on Escape key
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      {/* Panel */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-6 py-5 space-y-3 max-h-[80vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ─── Work Experience item ─────────────────────────────────────────────────────

function BulletEditor({ bullets: rawBullets, onChange }: { bullets: string[]; onChange: (b: string[]) => void }) {
  const bullets = rawBullets ?? [];
  function update(i: number, val: string) { const b = [...bullets]; b[i] = val; onChange(b); }
  function remove(i: number) { onChange(bullets.filter((_, idx) => idx !== i)); }
  function add() { if (bullets.length < 8) onChange([...bullets, ""]); }
  return (
    <div className="space-y-2">
      {bullets.map((b, i) => (
        <div key={i} className="flex items-start gap-2">
          <span className="mt-2 text-slate-400 text-xs select-none">•</span>
          <AutoTextarea
            value={b}
            onChange={(v) => update(i, v)}
            placeholder="Impact-driven achievement…"
            className="flex-1 bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all"
          />
          <button onClick={() => remove(i)} className="mt-1.5 text-slate-300 hover:text-red-400 transition-colors flex-shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
      {bullets.length < 8 && (
        <button onClick={add} className="flex items-center gap-1 text-xs text-indigo-500 hover:text-indigo-700 font-medium transition-colors">
          <Plus className="w-3 h-3" /> Add bullet {bullets.length > 0 ? `(${bullets.length}/5)` : ""}
        </button>
      )}
      {bullets.length === 5 && (
        <p className="text-[10px] text-slate-400">Maximum 5 bullets reached</p>
      )}
    </div>
  );
}

function WorkItem({ item, onUpdate, onDelete }: {
  item: WorkExperience; onUpdate: (u: WorkExperience) => void; onDelete: () => void;
}) {
  const safeBullets = item.bullets ?? [];
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ ...item, bullets: safeBullets });
  const [saving, setSaving] = useState(false);

  function close() { setDraft({ ...item, bullets: safeBullets }); setEditing(false); }

  async function save() {
    setSaving(true);
    try {
      const bullets = draft.bullets.map((b) => b.trim()).filter(Boolean);
      await api.patch(`/candidate-profiles/work-experience/${item.id}`, {
        jobTitle: draft.jobTitle, companyName: draft.companyName,
        startDate: draft.startDate || null, endDate: draft.endDate || null,
        bullets,
      });
      onUpdate({ ...draft, bullets }); setEditing(false);
    } finally { setSaving(false); }
  }

  return (
    <>
      <div className="cursor-pointer break-inside-avoid" onClick={() => setEditing(true)} style={{ fontFamily: "var(--font-inter), sans-serif" }}>
        <div className="flex items-baseline justify-between">
          <p className="text-[14px] font-semibold text-slate-800">
            {item.jobTitle || "Untitled"}{" "}
            <span className="font-normal text-slate-500">· {item.companyName}</span>
          </p>
          <span className="text-[14px] text-slate-400 shrink-0 ml-2">
            {fmtDate(item.startDate)}{item.startDate ? " – " : ""}{item.endDate ? fmtDate(item.endDate) : item.startDate ? "Present" : ""}
          </span>
        </div>
        {safeBullets.length > 0 ? (
          <ul className="mt-1 space-y-0.5">
            {safeBullets.map((b, i) => (
              <li key={i} className="flex items-start gap-1.5 text-[13px] text-slate-600 leading-relaxed">
                <span className="mt-0.5 text-slate-400 select-none">•</span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="no-print mt-1 text-[12px] text-slate-300 italic">Click to add bullet points…</p>
        )}
      </div>

      {editing && (
        <EditModal title="Edit Work Experience" onClose={close}>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Job Title</label>
              <input className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. Senior Developer" value={draft.jobTitle} onChange={(e) => setDraft({ ...draft, jobTitle: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Company</label>
              <input className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. Acme Inc" value={draft.companyName} onChange={(e) => setDraft({ ...draft, companyName: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">From</label>
              <input type="date" className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" value={toInputDate(draft.startDate)} onChange={(e) => setDraft({ ...draft, startDate: e.target.value || null })} />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">To</label>
              <input type="date" className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" value={toInputDate(draft.endDate)} onChange={(e) => setDraft({ ...draft, endDate: e.target.value || null })} />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Bullets <span className="normal-case font-normal text-slate-400">(5–8, impact-driven)</span></label>
            <BulletEditor bullets={draft.bullets} onChange={(b) => setDraft({ ...draft, bullets: b })} />
          </div>
          <div className="flex justify-between items-center pt-3 border-t border-slate-100">
            <button onClick={onDelete} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-500 hover:bg-red-50 transition-colors">
              <Trash2 className="w-3.5 h-3.5" /> Delete Entry
            </button>
            <div className="flex gap-2">
              <button onClick={close} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors">Cancel</button>
              <button onClick={save} disabled={saving} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-sm shadow-indigo-200">
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save Changes
              </button>
            </div>
          </div>
        </EditModal>
      )}
    </>
  );
}

// ─── Education item ───────────────────────────────────────────────────────────

function EduItem({ item, onUpdate, onDelete }: {
  item: Education; onUpdate: (u: Education) => void; onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item);
  const [saving, setSaving] = useState(false);

  function close() { setDraft(item); setEditing(false); }

  async function save() {
    setSaving(true);
    try {
      await api.patch(`/candidate-profiles/education/${item.id}`, {
        institution: draft.institution, degree: draft.degree,
        fieldOfStudy: draft.fieldOfStudy || null,
        startDate: draft.startDate || null, endDate: draft.endDate || null,
      });
      onUpdate(draft); setEditing(false);
    } finally { setSaving(false); }
  }

  return (
    <>
      <div className="cursor-pointer break-inside-avoid" onClick={() => setEditing(true)} style={{ fontFamily: "var(--font-inter), sans-serif" }}>
        <div className="flex items-baseline justify-between">
          <p className="text-[14px] font-semibold text-slate-800">
            {item.degree || "Degree"}{item.fieldOfStudy ? `, ${item.fieldOfStudy}` : ""}
          </p>
          <span className="text-[14px] text-slate-400 shrink-0 ml-2">
            {fmtDate(item.startDate)}{item.startDate ? " – " : ""}{item.endDate ? fmtDate(item.endDate) : item.startDate ? "Present" : ""}
          </span>
        </div>
        <p className="text-[13px] text-slate-500">{item.institution}</p>
      </div>

      {editing && (
        <EditModal title="Edit Education" onClose={close}>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Institution</label>
            <input className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. University of Cape Town" value={draft.institution} onChange={(e) => setDraft({ ...draft, institution: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Degree</label>
              <input className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. Bachelor of Science" value={draft.degree} onChange={(e) => setDraft({ ...draft, degree: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Field of Study</label>
              <input className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. Computer Science" value={draft.fieldOfStudy ?? ""} onChange={(e) => setDraft({ ...draft, fieldOfStudy: e.target.value || null })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">From</label>
              <input type="date" className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" value={toInputDate(draft.startDate)} onChange={(e) => setDraft({ ...draft, startDate: e.target.value || null })} />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">To</label>
              <input type="date" className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" value={toInputDate(draft.endDate)} onChange={(e) => setDraft({ ...draft, endDate: e.target.value || null })} />
            </div>
          </div>
          <div className="flex justify-between items-center pt-3 border-t border-slate-100">
            <button onClick={onDelete} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-500 hover:bg-red-50 transition-colors">
              <Trash2 className="w-3.5 h-3.5" /> Delete Entry
            </button>
            <div className="flex gap-2">
              <button onClick={close} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors">Cancel</button>
              <button onClick={save} disabled={saving} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-sm shadow-indigo-200">
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save Changes
              </button>
            </div>
          </div>
        </EditModal>
      )}
    </>
  );
}

// ─── Project item ─────────────────────────────────────────────────────────────

function ProjectItem({ item, onUpdate, onDelete }: {
  item: Project; onUpdate: (u: Project) => void; onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item);
  const [techInput, setTechInput] = useState(item.technologies.join(", "));
  const [saving, setSaving] = useState(false);

  function close() { setDraft(item); setTechInput(item.technologies.join(", ")); setEditing(false); }

  async function save() {
    setSaving(true);
    const techs = techInput.split(",").map((t) => t.trim()).filter(Boolean);
    const updated = { ...draft, technologies: techs };
    try {
      await api.patch(`/candidate-profiles/projects/${item.id}`, {
        projectName: updated.projectName, description: updated.description || null, technologies: techs,
      });
      onUpdate(updated); setEditing(false);
    } finally { setSaving(false); }
  }

  return (
    <>
      <div className="cursor-pointer break-inside-avoid" onClick={() => setEditing(true)} style={{ fontFamily: "var(--font-inter), sans-serif" }}>
        <p className="text-[14px] font-semibold text-slate-800">{item.projectName || "Untitled"}</p>
        {item.description && <p className="text-[13px] text-slate-600 leading-relaxed mt-0.5">{item.description}</p>}
        {item.technologies.length > 0 && (
          <p className="text-[14px] text-slate-400 mt-0.5">{item.technologies.join(" · ")}</p>
        )}
      </div>

      {editing && (
        <EditModal title="Edit Project" onClose={close}>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Project Name</label>
            <input className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all font-semibold" placeholder="e.g. Portfolio Website" value={draft.projectName} onChange={(e) => setDraft({ ...draft, projectName: e.target.value })} />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Description</label>
            <textarea className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all min-h-[80px]" placeholder="What did you build and why?" value={draft.description ?? ""} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Technologies</label>
            <input className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. React, Next.js, Tailwind CSS" value={techInput} onChange={(e) => setTechInput(e.target.value)} />
          </div>
          <div className="flex justify-between items-center pt-3 border-t border-slate-100">
            <button onClick={onDelete} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-500 hover:bg-red-50 transition-colors">
              <Trash2 className="w-3.5 h-3.5" /> Delete Entry
            </button>
            <div className="flex gap-2">
              <button onClick={close} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors">Cancel</button>
              <button onClick={save} disabled={saving} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-sm shadow-indigo-200">
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save Changes
              </button>
            </div>
          </div>
        </EditModal>
      )}
    </>
  );
}

// ─── Certification item ───────────────────────────────────────────────────────

function CertItem({ item, onUpdate, onDelete }: {
  item: Certification; onUpdate: (u: Certification) => void; onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item);
  const [saving, setSaving] = useState(false);

  function close() { setDraft(item); setEditing(false); }

  async function save() {
    setSaving(true);
    try {
      await api.patch(`/candidate-profiles/certifications/${item.id}`, {
        certificationName: draft.certificationName,
        issuingOrganization: draft.issuingOrganization || null,
        issueDate: draft.issueDate || null,
      });
      onUpdate(draft); setEditing(false);
    } finally { setSaving(false); }
  }

  return (
    <>
      <div className="cursor-pointer break-inside-avoid" onClick={() => setEditing(true)} style={{ fontFamily: "var(--font-inter), sans-serif" }}>
        <div className="flex items-baseline justify-between">
          <p className="text-[14px] font-semibold text-slate-800">{item.certificationName || "Untitled"}</p>
          {item.issueDate && <span className="text-[14px] text-slate-400 shrink-0 ml-2">{fmtDate(item.issueDate)}</span>}
        </div>
        {item.issuingOrganization && <p className="text-[13px] text-slate-500">{item.issuingOrganization}</p>}
      </div>

      {editing && (
        <EditModal title="Edit Certification" onClose={close}>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Certification Name</label>
            <input className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all font-semibold" placeholder="e.g. AWS Certified Solutions Architect" value={draft.certificationName} onChange={(e) => setDraft({ ...draft, certificationName: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Issuing Organization</label>
              <input className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. Amazon Web Services" value={draft.issuingOrganization ?? ""} onChange={(e) => setDraft({ ...draft, issuingOrganization: e.target.value || null })} />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Issue Date</label>
              <input type="date" className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" value={toInputDate(draft.issueDate)} onChange={(e) => setDraft({ ...draft, issueDate: e.target.value || null })} />
            </div>
          </div>
          <div className="flex justify-between items-center pt-3 border-t border-slate-100">
            <button onClick={onDelete} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-500 hover:bg-red-50 transition-colors">
              <Trash2 className="w-3.5 h-3.5" /> Delete Entry
            </button>
            <div className="flex gap-2">
              <button onClick={close} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors">Cancel</button>
              <button onClick={save} disabled={saving} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-sm shadow-indigo-200">
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save Changes
              </button>
            </div>
          </div>
        </EditModal>
      )}
    </>
  );
}

// ─── Reference item ─────────────────────────────────────────────────────────────

function RefItem({ item, onUpdate, onDelete }: {
  item: Reference; onUpdate: (u: Reference) => void; onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await api.patch(`/candidate-profiles/references/${item.id}`, {
        referentName: draft.referentName,
        referentTitle: draft.referentTitle || null,
        company: draft.company || null,
        email: draft.email || null,
        phone: draft.phone || null,
      });
      onUpdate(draft); setEditing(false);
    } finally { setSaving(false); }
  }

  if (editing) {
    return (
      <div className="space-y-3 bg-white border border-indigo-200 rounded-xl p-4 shadow-sm break-inside-avoid ring-4 ring-indigo-50/50">
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Reference Name</label>
          <input className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all font-semibold" placeholder="e.g. Jane Doe" value={draft.referentName} onChange={(e) => setDraft({ ...draft, referentName: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Title</label>
            <input className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. Senior Manager" value={draft.referentTitle ?? ""} onChange={(e) => setDraft({ ...draft, referentTitle: e.target.value || null })} />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Company</label>
            <input className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. Acme Corp" value={draft.company ?? ""} onChange={(e) => setDraft({ ...draft, company: e.target.value || null })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Email</label>
            <input type="email" className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="jane@acme.com" value={draft.email ?? ""} onChange={(e) => setDraft({ ...draft, email: e.target.value || null })} />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Phone</label>
            <input type="tel" className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="+1 234 567 890" value={draft.phone ?? ""} onChange={(e) => setDraft({ ...draft, phone: e.target.value || null })} />
          </div>
        </div>
        <div className="flex justify-between items-center pt-2 border-t border-slate-100">
          <button onClick={onDelete} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-500 hover:bg-red-50 transition-colors">
            <Trash2 className="w-3.5 h-3.5" /> Delete Entry
          </button>
          <div className="flex gap-2">
            <button onClick={() => { setDraft(item); setEditing(false); }} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors">Cancel</button>
            <button onClick={save} disabled={saving} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-sm shadow-indigo-200">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save Changes
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cursor-pointer break-inside-avoid" onClick={() => setEditing(true)} style={{ fontFamily: "var(--font-inter), sans-serif" }}>
      <p className="text-[14px] font-semibold text-slate-800">{item.referentName || "Untitled"}</p>
      {(item.referentTitle || item.company) && (
        <p className="text-[13px] text-slate-500">{[item.referentTitle, item.company].filter(Boolean).join(", ")}</p>
      )}
      <div className="flex gap-3 mt-0.5">
        {item.email && <span className="text-[12px] text-blue-600">{item.email}</span>}
        {item.phone && <span className="text-[12px] text-slate-400">{item.phone}</span>}
      </div>
    </div>
  );
}

// ─── Skill section helpers ────────────────────────────────────────────────────

const SKILL_GROUPS = ["Technical", "Interpersonal"] as const;
type SkillGroup = (typeof SKILL_GROUPS)[number];

/** Category is stored as `"Group::Sub-category"` or just `"Sub-category"` (no group). */
function parseSkillCat(cat: string | null): { group: SkillGroup | null; sub: string | null } {
  if (!cat) return { group: null, sub: null };
  for (const g of SKILL_GROUPS) {
    if (cat.startsWith(`${g}::`)) return { group: g, sub: cat.slice(g.length + 2) };
  }
  return { group: null, sub: cat };
}

function buildSkillCat(group: string, sub: string): string {
  return group ? `${group}::${sub}` : sub;
}

// Proficiency dots — only used for uncategorised skills
const LEVEL_DOTS: Record<string, number> = { Beginner: 1, Intermediate: 2, Advanced: 3, Expert: 4 };
function SkillDots({ level }: { level: string | null }) {
  if (!level) return null;
  const filled = LEVEL_DOTS[level] ?? 0;
  return (
    <span className="flex items-center gap-[3px] ml-1.5" title={level}>
      {Array.from({ length: 4 }).map((_, i) => (
        <span key={i} className={`w-[5px] h-[5px] rounded-full ${i < filled ? "bg-slate-500" : "bg-slate-300"}`} />
      ))}
    </span>
  );
}

/**
 * Renders the entire skills section as a structured layout:
 *  • Technical Skills  — table of sub-categories + comma-separated skill names
 *  • Interpersonal Skills — same
 *  • Uncategorised     — pill cloud (legacy / no-category skills)
 * Each skill name is clickable (edit modal).
 */
function SkillsBlock({ skills, onUpdate, onDelete }: {
  skills: Skill[]; onUpdate: (u: Skill) => void; onDelete: (id: string) => void;
}) {
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);
  const [draft, setDraft] = useState<Skill | null>(null);
  const [saving, setSaving] = useState(false);

  function openEdit(s: Skill) { setEditingSkill(s); setDraft({ ...s }); }
  function closeEdit() { setEditingSkill(null); setDraft(null); }

  async function save() {
    if (!draft) return;
    setSaving(true);
    try {
      await api.patch(`/candidate-profiles/skills/${draft.id}`, {
        name: draft.name, level: draft.level || null, category: draft.category || null,
      });
      onUpdate(draft); closeEdit();
    } finally { setSaving(false); }
  }

  // Build three buckets: grouped[group][sub] = Skill[], flat = Skill[]
  const { grouped, flat } = useMemo(() => {
    const grouped: Partial<Record<SkillGroup, Map<string, Skill[]>>> = {};
    const flat: Skill[] = [];
    skills.forEach((s) => {
      const { group, sub } = parseSkillCat(s.category);
      if (group && sub) {
        if (!grouped[group]) grouped[group] = new Map();
        const cats = grouped[group]!;
        if (!cats.has(sub)) cats.set(sub, []);
        cats.get(sub)!.push(s);
      } else {
        flat.push(s);
      }
    });
    return { grouped, flat };
  }, [skills]);

  const hasGrouped = SKILL_GROUPS.some((g) => grouped[g]?.size);

  // Render a table row: [sub-category label] [comma-separated clickable skill names]
  function renderCatRow(catSkills: Skill[], cat: string) {
    return (
      <div key={cat} className="flex gap-0 text-[13px] leading-relaxed">
        <p className="text-slate-500 font-medium shrink-0 w-44 pr-3">{cat}</p>
        <p className="text-slate-700 flex flex-wrap">
          {catSkills.map((s, i) => (
            <span key={s.id} className="inline-flex items-center">
              <button
                onClick={() => openEdit(s)}
                className="no-print hover:text-indigo-600 hover:underline transition-colors cursor-pointer"
              >
                {s.name}
              </button>
              <span className="hidden print:inline">{s.name}</span>
              {i < catSkills.length - 1 && <span className="mr-1">,</span>}
            </span>
          ))}
        </p>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "var(--font-inter), sans-serif" }}>
      {/* Technical & Interpersonal groups */}
      {SKILL_GROUPS.map((group) => {
        const cats = grouped[group];
        if (!cats?.size) return null;
        return (
          <div key={group} className="mb-3">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
              {group} Skills
            </p>
            <div className="space-y-1">
              {[...cats.entries()].map(([cat, catSkills]) => renderCatRow(catSkills, cat))}
            </div>
          </div>
        );
      })}

      {/* Uncategorised skills — pill cloud */}
      {flat.length > 0 && (
        <div className={hasGrouped ? "mt-3 pt-3 border-t border-slate-100" : ""}>
          {hasGrouped && (
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Other Skills</p>
          )}
          <div className="flex flex-wrap gap-1.5">
            {flat.map((s) => (
              <button
                key={s.id}
                onClick={() => openEdit(s)}
                className="no-print inline-flex items-center text-[12px] font-medium text-slate-700 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 px-2.5 py-1 rounded transition-colors"
              >
                {s.name}<SkillDots level={s.level} />
              </button>
            ))}
            {flat.map((s) => (
              <span key={`p-${s.id}`} className="hidden print:inline-flex items-center text-[12px] font-medium text-slate-700 bg-slate-100 px-2.5 py-1 rounded">
                {s.name}<SkillDots level={s.level} />
              </span>
            ))}
          </div>
        </div>
      )}

      {skills.length === 0 && (
        <p className="text-[13px] text-slate-300 italic">No skills yet — click ADD above.</p>
      )}

      {/* Edit modal */}
      {editingSkill && draft && (() => {
        const parsed = parseSkillCat(draft.category);
        const draftGroup = parsed.group ?? "";
        const draftSub = parsed.sub ?? "";
        return (
          <EditModal title="Edit Skill" onClose={closeEdit}>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Skill Name</label>
              <input autoFocus className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm font-semibold transition-all" placeholder="e.g. TypeScript" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Group</label>
              <div className="flex gap-2">
                {["", ...SKILL_GROUPS].map((g) => (
                  <button key={g} onClick={() => setDraft({ ...draft, category: buildSkillCat(g, draftSub) })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${draftGroup === g ? "bg-indigo-600 text-white border-indigo-600" : "border-slate-200 text-slate-500 hover:border-indigo-300"}`}>
                    {g || "None"}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Category</label>
              <input className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. Core Programming & Web" value={draftSub} onChange={(e) => setDraft({ ...draft, category: buildSkillCat(draftGroup, e.target.value) || null })} />
            </div>
            {!draftGroup && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Proficiency</label>
                <select className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" value={draft.level ?? ""} onChange={(e) => setDraft({ ...draft, level: e.target.value || null })}>
                  <option value="">— none —</option>
                  <option value="Beginner">Beginner ●○○○</option>
                  <option value="Intermediate">Intermediate ●●○○</option>
                  <option value="Advanced">Advanced ●●●○</option>
                  <option value="Expert">Expert ●●●●</option>
                </select>
              </div>
            )}
            <div className="flex justify-between items-center pt-3 border-t border-slate-100">
              <button onClick={() => { onDelete(editingSkill.id); closeEdit(); }} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-500 hover:bg-red-50 transition-colors">
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
              <div className="flex gap-2">
                <button onClick={closeEdit} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors">Cancel</button>
                <button onClick={save} disabled={saving || !draft.name} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-sm shadow-indigo-200">
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save
                </button>
              </div>
            </div>
          </EditModal>
        );
      })()}
    </div>
  );
}

// ─── Inline add rows ──────────────────────────────────────────────────────────

function AddWorkRow({ onAdd, onCancel }: { onAdd: (d: Omit<WorkExperience, "id">) => Promise<void>; onCancel: () => void }) {
  const [step, setStep] = useState<"info" | "describe" | "review">("info");
  const [d, setD] = useState({ jobTitle: "", companyName: "", startDate: "", endDate: "" });
  const [description, setDescription] = useState("");
  const [bullets, setBullets] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  async function generateBullets() {
    setGenerating(true);
    try {
      const content = `Generate exactly 5-7 impact-driven bullet points for the following role. Each bullet must start with a strong action verb and include a measurable outcome where possible.\n\n${d.jobTitle} at ${d.companyName}:\n${description}`;
      const res = await api.post<{ enhanced: string }>("/ai/enhance-section", {
        sectionKey: "work_experience",
        currentContent: content,
      });
      const lines = res.enhanced
        .split("\n")
        .map((l: string) => l.replace(/^[\s•\-*\d.]+/, "").trim())
        .filter(Boolean)
        .slice(0, 8);
      setBullets(lines);
      setStep("review");
    } finally {
      setGenerating(false);
    }
  }

  async function submit() {
    setSaving(true);
    try {
      await onAdd({
        ...d,
        startDate: d.startDate || null,
        endDate: d.endDate || null,
        bullets: bullets.map((b) => b.trim()).filter(Boolean),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3 bg-indigo-50/30 border border-indigo-100 rounded-xl p-4 shadow-sm break-inside-avoid mb-4">
      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-1">
        {(["info", "describe", "review"] as const).map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${step === s ? "bg-indigo-600 text-white" : (["info", "describe", "review"].indexOf(step) > i ? "bg-indigo-200 text-indigo-700" : "bg-slate-100 text-slate-400")}`}>{i + 1}</div>
            <span className={`text-[10px] font-semibold uppercase tracking-wide ${step === s ? "text-indigo-600" : "text-slate-400"}`}>{s === "info" ? "Details" : s === "describe" ? "Describe" : "Review"}</span>
            {i < 2 && <div className="w-6 h-px bg-slate-200" />}
          </div>
        ))}
      </div>

      {step === "info" && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Company</label>
              <input autoFocus className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. Acme Inc" value={d.companyName} onChange={(e) => setD({ ...d, companyName: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Job Title</label>
              <input className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. Senior Developer" value={d.jobTitle} onChange={(e) => setD({ ...d, jobTitle: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">From</label>
              <input type="date" className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" value={d.startDate} onChange={(e) => setD({ ...d, startDate: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">To <span className="normal-case font-normal text-slate-400">(leave blank if current)</span></label>
              <input type="date" className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" value={d.endDate} onChange={(e) => setD({ ...d, endDate: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-indigo-50">
            <button onClick={onCancel} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors">Cancel</button>
            <button onClick={() => setStep("describe")} disabled={!d.companyName || !d.jobTitle} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-sm shadow-indigo-200">
              Next →
            </button>
          </div>
        </>
      )}

      {step === "describe" && (
        <>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">
              What did you do at <span className="normal-case">{d.companyName}</span> as <span className="normal-case">{d.jobTitle}</span>?
            </label>
            <p className="text-[11px] text-slate-400 ml-1 mb-1">Describe your responsibilities, projects, or achievements in plain language — AI will turn it into impact-driven bullet points.</p>
            <textarea
              autoFocus
              rows={5}
              className="w-full bg-white border border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm text-slate-700 leading-relaxed resize-none transition-all outline-none"
              placeholder={`e.g. I built and maintained the internal dashboard used by the sales team. I reduced page load time by 40% by optimising API calls. I also led a team of 3 junior devs and reviewed their PRs weekly.`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="flex justify-between gap-2 pt-2 border-t border-indigo-50">
            <button onClick={() => setStep("info")} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors">← Back</button>
            <div className="flex gap-2">
              <button onClick={() => { setBullets([]); setStep("review"); }} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors">Skip, add manually</button>
              <button onClick={generateBullets} disabled={generating || !description.trim()} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-sm shadow-indigo-200">
                {generating ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating…</> : <><Sparkles className="w-3.5 h-3.5" /> Generate bullets</>}
              </button>
            </div>
          </div>
        </>
      )}

      {step === "review" && (
        <>
          <div className="space-y-0.5">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide ml-1 mb-2">
              {d.jobTitle} · {d.companyName}
              {d.startDate && <span className="font-normal normal-case text-slate-400"> · {new Date(d.startDate).toLocaleDateString("en-US", { month: "short", year: "numeric" })} – {d.endDate ? new Date(d.endDate).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "Present"}</span>}
            </p>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Bullet Points <span className="normal-case font-normal text-slate-400">(edit as needed)</span></label>
            <BulletEditor bullets={bullets} onChange={setBullets} />
          </div>
          <div className="flex justify-between gap-2 pt-2 border-t border-indigo-50">
            <button onClick={() => setStep("describe")} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors">← Back</button>
            <button onClick={submit} disabled={saving} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-sm shadow-indigo-200">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />} Add Experience
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function AddEduRow({ onAdd, onCancel }: { onAdd: (d: Omit<Education, "id">) => Promise<void>; onCancel: () => void }) {
  const [d, setD] = useState({ institution: "", degree: "", fieldOfStudy: "", startDate: "", endDate: "" });
  const [saving, setSaving] = useState(false);
  async function submit() {
    setSaving(true);
    try { await onAdd({ ...d, fieldOfStudy: d.fieldOfStudy || null, startDate: d.startDate || null, endDate: d.endDate || null }); }
    finally { setSaving(false); }
  }
  return (
    <div className="space-y-3 bg-indigo-50/30 border border-indigo-100 rounded-xl p-4 shadow-sm break-inside-avoid mb-4">
      <div className="space-y-1">
        <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Institution</label>
        <input className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. University of Cape Town" value={d.institution} onChange={(e) => setD({ ...d, institution: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Degree</label>
          <input className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. Bachelor of Science" value={d.degree} onChange={(e) => setD({ ...d, degree: e.target.value })} />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Field of Study</label>
          <input className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. Computer Science" value={d.fieldOfStudy} onChange={(e) => setD({ ...d, fieldOfStudy: e.target.value })} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">From</label>
          <input type="date" className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" value={d.startDate} onChange={(e) => setD({ ...d, startDate: e.target.value })} />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">To</label>
          <input type="date" className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" value={d.endDate} onChange={(e) => setD({ ...d, endDate: e.target.value })} />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2 border-t border-indigo-50">
        <button onClick={onCancel} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors">Cancel</button>
        <button onClick={submit} disabled={saving || !d.institution} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-sm shadow-indigo-200">
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />} Add Education
        </button>
      </div>
    </div>
  );
}

function AddProjectRow({ onAdd, onCancel }: { onAdd: (d: Omit<Project, "id">) => Promise<void>; onCancel: () => void }) {
  const [d, setD] = useState({ projectName: "", description: "", techInput: "" });
  const [saving, setSaving] = useState(false);
  async function submit() {
    setSaving(true);
    try { await onAdd({ projectName: d.projectName, description: d.description || null, technologies: d.techInput.split(",").map((t) => t.trim()).filter(Boolean) }); }
    finally { setSaving(false); }
  }
  return (
    <div className="space-y-3 bg-indigo-50/30 border border-indigo-100 rounded-xl p-4 shadow-sm break-inside-avoid mb-4">
      <div className="space-y-1">
        <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Project Name</label>
        <input className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all font-semibold" placeholder="e.g. Portfolio Website" value={d.projectName} onChange={(e) => setD({ ...d, projectName: e.target.value })} />
      </div>
      <div className="space-y-1">
        <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Description</label>
        <textarea className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all min-h-[80px]" placeholder="What did you build and why?" value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} />
      </div>
      <div className="space-y-1">
        <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Technologies</label>
        <input className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. React, Next.js, Tailwind CSS" value={d.techInput} onChange={(e) => setD({ ...d, techInput: e.target.value })} />
      </div>
      <div className="flex justify-end gap-2 pt-2 border-t border-indigo-50">
        <button onClick={onCancel} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors">Cancel</button>
        <button onClick={submit} disabled={saving || !d.projectName} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-sm shadow-indigo-200">
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />} Add Project
        </button>
      </div>
    </div>
  );
}

function AddCertRow({ onAdd, onCancel }: { onAdd: (d: Omit<Certification, "id">) => Promise<void>; onCancel: () => void }) {
  const [d, setD] = useState({ certificationName: "", issuingOrganization: "", issueDate: "" });
  const [saving, setSaving] = useState(false);
  async function submit() {
    setSaving(true);
    try { await onAdd({ certificationName: d.certificationName, issuingOrganization: d.issuingOrganization || null, issueDate: d.issueDate || null }); }
    finally { setSaving(false); }
  }
  return (
    <div className="space-y-3 bg-indigo-50/30 border border-indigo-100 rounded-xl p-4 shadow-sm break-inside-avoid mb-4">
      <div className="space-y-1">
        <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Certification Name</label>
        <input className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all font-semibold" placeholder="e.g. AWS Certified Solutions Architect" value={d.certificationName} onChange={(e) => setD({ ...d, certificationName: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Issuing Organization</label>
          <input className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. Amazon Web Services" value={d.issuingOrganization} onChange={(e) => setD({ ...d, issuingOrganization: e.target.value })} />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Issue Date</label>
          <input type="date" className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" value={d.issueDate} onChange={(e) => setD({ ...d, issueDate: e.target.value })} />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2 border-t border-indigo-50">
        <button onClick={onCancel} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors">Cancel</button>
        <button onClick={submit} disabled={saving || !d.certificationName} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-sm shadow-indigo-200">
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />} Add Certification
        </button>
      </div>
    </div>
  );
}

function AddRefRow({ onAdd, onCancel }: { onAdd: (d: Omit<Reference, "id">) => Promise<void>; onCancel: () => void }) {
  const [d, setD] = useState({ referentName: "", referentTitle: "", company: "", email: "", phone: "" });
  const [saving, setSaving] = useState(false);
  async function submit() {
    setSaving(true);
    try { await onAdd({ referentName: d.referentName, referentTitle: d.referentTitle || null, company: d.company || null, email: d.email || null, phone: d.phone || null }); }
    finally { setSaving(false); }
  }
  return (
    <div className="space-y-3 bg-indigo-50/30 border border-indigo-100 rounded-xl p-4 shadow-sm break-inside-avoid mb-4">
      <div className="space-y-1">
        <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Reference Name</label>
        <input className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all font-semibold" placeholder="e.g. Jane Doe" value={d.referentName} onChange={(e) => setD({ ...d, referentName: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Title</label>
          <input className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. Senior Manager" value={d.referentTitle} onChange={(e) => setD({ ...d, referentTitle: e.target.value })} />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Company</label>
          <input className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="e.g. Acme Corp" value={d.company} onChange={(e) => setD({ ...d, company: e.target.value })} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Email</label>
          <input type="email" className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="jane@acme.com" value={d.email} onChange={(e) => setD({ ...d, email: e.target.value })} />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Phone</label>
          <input type="tel" className="input-doc w-full bg-white border-slate-200 focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" placeholder="+1 234 567 890" value={d.phone} onChange={(e) => setD({ ...d, phone: e.target.value })} />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2 border-t border-indigo-50">
        <button onClick={onCancel} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors">Cancel</button>
        <button onClick={submit} disabled={saving || !d.referentName} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-sm shadow-indigo-200">
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />} Add Reference
        </button>
      </div>
    </div>
  );
}

function AddSkillModal({ onAdd, onClose }: { onAdd: (d: Omit<Skill, "id">) => Promise<void>; onClose: () => void }) {
  const [mode, setMode] = useState<"single" | "batch">("single");
  // Single mode state
  const [single, setSingle] = useState({ name: "", level: "" });
  // Batch mode state
  const [batchGroup, setBatchGroup] = useState<SkillGroup | "">("");
  const [batchCat, setBatchCat] = useState("");
  const [batchText, setBatchText] = useState("");
  const [saving, setSaving] = useState(false);

  async function submitSingle() {
    if (!single.name.trim()) return;
    setSaving(true);
    try { await onAdd({ name: single.name.trim(), level: single.level || null, category: null }); onClose(); }
    finally { setSaving(false); }
  }

  async function submitBatch() {
    const names = batchText.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
    if (!names.length) return;
    const category = batchGroup && batchCat.trim() ? buildSkillCat(batchGroup, batchCat.trim()) : batchCat.trim() || null;
    setSaving(true);
    try {
      for (const name of names) await onAdd({ name, level: null, category });
      onClose();
    } finally { setSaving(false); }
  }

  return (
    <EditModal title="Add Skill" onClose={onClose}>
      {/* Mode toggle */}
      <div className="flex rounded-lg bg-slate-100 p-0.5 gap-0.5">
        {(["single", "batch"] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)}
            className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-all ${mode === m ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
            {m === "single" ? "Single Skill" : "Category (batch)"}
          </button>
        ))}
      </div>

      {mode === "single" ? (
        <>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Skill Name</label>
            <input autoFocus className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm font-semibold transition-all" placeholder="e.g. TypeScript" value={single.name} onChange={(e) => setSingle({ ...single, name: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") submitSingle(); }} />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Proficiency</label>
            <select className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all" value={single.level} onChange={(e) => setSingle({ ...single, level: e.target.value })}>
              <option value="">— none —</option>
              <option value="Beginner">Beginner ●○○○</option>
              <option value="Intermediate">Intermediate ●●○○</option>
              <option value="Advanced">Advanced ●●●○</option>
              <option value="Expert">Expert ●●●●</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button onClick={onClose} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors">Cancel</button>
            <button onClick={submitSingle} disabled={saving || !single.name.trim()} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-sm shadow-indigo-200">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />} Add Skill
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Group</label>
            <div className="flex gap-2">
              {(["", ...SKILL_GROUPS] as const).map((g) => (
                <button key={g} onClick={() => setBatchGroup(g as SkillGroup | "")}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${batchGroup === g ? "bg-indigo-600 text-white border-indigo-600" : "bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-300"}`}>
                  {g || "None"}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Category Name</label>
            <input autoFocus className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm font-semibold transition-all" placeholder="e.g. Core Programming & Web" value={batchCat} onChange={(e) => setBatchCat(e.target.value)} />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider ml-1">Skills <span className="normal-case font-normal text-slate-400">(comma or line separated)</span></label>
            <textarea rows={4} className="input-doc w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-400 rounded-lg px-3 py-2 text-sm transition-all resize-none" placeholder={"JavaScript (ES6+), TypeScript, C#\nPython, SQL, Java"} value={batchText} onChange={(e) => setBatchText(e.target.value)} />
            {batchText.trim() && (
              <p className="text-[10px] text-slate-400 ml-1">
                {batchText.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean).length} skill(s) will be added
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button onClick={onClose} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors">Cancel</button>
            <button onClick={submitBatch} disabled={saving || !batchText.trim()} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-sm shadow-indigo-200">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />} Add {batchText.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean).length || ""} Skills
            </button>
          </div>
        </>
      )}
    </EditModal>
  );
}

// ─── Section Order Panel ──────────────────────────────────────────────────────

function SectionItem({ sectionKey }: { sectionKey: SectionKey }) {
  const controls = useDragControls();
  const def = SECTION_DEFS.find((d) => d.key === sectionKey);
  return (
    <Reorder.Item
      value={sectionKey}
      dragListener={false}
      dragControls={controls}
      className="select-none"
      whileDrag={{ scale: 1.03, boxShadow: "0 4px 16px rgba(0,0,0,0.12)" }}
    >
      <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-slate-50 hover:bg-indigo-50 transition-colors group cursor-default">
        <div
          onPointerDown={(e) => controls.start(e)}
          className="cursor-grab active:cursor-grabbing touch-none text-slate-300 group-hover:text-indigo-400 transition-colors flex-shrink-0"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </div>
        <span className="text-xs font-medium text-slate-600 group-hover:text-indigo-700 truncate">
          {def?.label}
        </span>
      </div>
    </Reorder.Item>
  );
}

// ─── Document Components ──────────────────────────────────────────────────────

const PAGE_WIDTH = 794;   // A4 width in pixels at 96 DPI
const PAGE_HEIGHT = 1123; // A4 height in pixels at 96 DPI
const PAGE_PADDING_TOP = 64;  // Top padding
const PAGE_PADDING_SIDE = 72; // Left/right padding
const BOTTOM_MARGIN = 60;     // Safe area — content stops before this
// Usable height = full height minus top padding, bottom padding, and bottom safe area
const PAGE_CONTENT_HEIGHT = PAGE_HEIGHT - PAGE_PADDING_TOP - PAGE_PADDING_TOP - BOTTOM_MARGIN;

function Page({ children, number }: { children: React.ReactNode; number: number }) {
  return (
    <div
      className="cv-page relative bg-white border border-slate-300 shadow-[0_4px_24px_rgba(0,0,0,0.08)] mx-auto my-8 print:my-0 print:border-none print:shadow-none transition-shadow hover:shadow-[0_8px_32px_rgba(0,0,0,0.12)] overflow-hidden"
      style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT }}
    >
      <div className="no-print absolute -left-12 top-4 text-slate-400 text-xs font-medium select-none tracking-tighter">
        PAGE {number}
      </div>
      {/* Bottom safe area indicator (screen only) */}
      <div
        className="no-print absolute bottom-0 left-0 right-0 border-t border-dashed border-slate-200 pointer-events-none"
        style={{ height: BOTTOM_MARGIN }}
      />
      {/* Content area — top/side padding + bottom safe area enforced via paddingBottom */}
      <div
        className="page-content relative flex flex-col"
        style={{
          paddingTop: PAGE_PADDING_TOP,
          paddingLeft: PAGE_PADDING_SIDE,
          paddingRight: PAGE_PADDING_SIDE,
          paddingBottom: PAGE_PADDING_TOP + BOTTOM_MARGIN,
          height: "100%",
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * A wrapper for items that should NOT be split across pages.
 */
function ItemWrapper({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`cv-item break-inside-avoid relative group/item ${className}`}>
      {children}
    </div>
  );
}

/**
 * A section header that can move to the next page if needed.
 */
function SectionHeader({ title, onAdd, onEnhance, enhancing, onRemove }: {
  title: string;
  onAdd?: () => void;
  onEnhance?: () => void;
  enhancing?: boolean;
  onRemove?: () => void;
}) {
  return (
    <div className="cv-section-header mt-6 mb-2 break-inside-avoid relative">
      <div className="flex items-center justify-between no-print">
        <div className="flex items-center gap-2">
          <h2 className="text-[20px] font-bold text-slate-900 uppercase tracking-wide" style={{ fontFamily: "var(--font-montserrat), sans-serif" }}>{title}</h2>
          {onEnhance && (
            <button onClick={onEnhance} disabled={enhancing} className="text-indigo-400 hover:text-indigo-600 transition-colors disabled:opacity-50">
              {enhancing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
            </button>
          )}
        </div>
        <div className="flex items-center gap-1">
          {onAdd && (
            <button onClick={onAdd} className="flex items-center gap-1 text-xs font-bold text-indigo-500 hover:text-indigo-700 bg-indigo-50 px-2 py-1 rounded-md transition-all">
              <Plus className="w-3 h-3" /> ADD
            </button>
          )}
          {onRemove && (
            <button onClick={onRemove} title="Remove section" className="ml-1 text-slate-300 hover:text-red-400 transition-colors">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
      <h2 className="text-[20px] font-bold text-slate-900 uppercase tracking-wide hidden print:block" style={{ fontFamily: "var(--font-montserrat), sans-serif" }}>{title}</h2>
      <div className="border-t border-slate-800 mt-1" />
    </div>
  );
}

// ─── Section Manager Modal ────────────────────────────────────────────────────

function SectionManagerModal({
  sectionOrder, onAdd, onRemove, onClose,
}: {
  sectionOrder: SectionKey[];
  onAdd: (key: SectionKey) => void;
  onRemove: (key: SectionKey) => void;
  onClose: () => void;
}) {
  const activeKeys = new Set(sectionOrder);
  const active = SECTION_DEFS.filter((s) => activeKeys.has(s.key));
  const inactive = SECTION_DEFS.filter((s) => !activeKeys.has(s.key));

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-800">Manage Sections</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Active sections */}
          {active.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">On your CV</p>
              <div className="space-y-2">
                {active.map((s) => (
                  <div key={s.key} className="flex items-center justify-between bg-slate-50 rounded-xl px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{s.label}</p>
                      <p className="text-[11px] text-slate-400">{s.description}</p>
                    </div>
                    <button
                      onClick={() => onRemove(s.key)}
                      className="flex items-center gap-1 text-[11px] font-medium text-red-400 hover:text-red-600 hover:bg-red-50 px-2 py-1 rounded-lg transition-colors"
                    >
                      <X className="w-3 h-3" /> Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Available sections */}
          {inactive.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Add to CV</p>
              <div className="space-y-2">
                {inactive.map((s) => (
                  <div key={s.key} className="flex items-center justify-between border border-slate-200 rounded-xl px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-600">{s.label}</p>
                      <p className="text-[11px] text-slate-400">{s.description}</p>
                    </div>
                    <button
                      onClick={() => onAdd(s.key)}
                      className="flex items-center gap-1 text-[11px] font-bold text-indigo-500 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      <Plus className="w-3 h-3" /> Add
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {inactive.length === 0 && (
            <p className="text-center text-sm text-slate-400 py-4">All sections are on your CV.</p>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { user, loading: authLoading } = useRequireAuth();
  const { signOut } = useAuth();

  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  // Pagination State
  const [pages, setPages] = useState<React.ReactNode[][]>([[]]);
  const sourceRef = useRef<HTMLDivElement>(null);

  const [aiSuggestions, setAiSuggestions] = useState<Record<string, string>>({});
  const [enhancingSection, setEnhancingSection] = useState<string | null>(null);

  // ordered list of visible sections — order is user-controlled via drag
  const [sectionOrder, setSectionOrder] = useState<SectionKey[]>([]);
  const [showSectionManager, setShowSectionManager] = useState(false);

  // add-item form visibility per section
  const [addingWork, setAddingWork] = useState(false);
  const [addingEdu, setAddingEdu] = useState(false);
  const [addingProject, setAddingProject] = useState(false);
  const [addingCert, setAddingCert] = useState(false);
  const [addingRef, setAddingRef] = useState(false);
  const [addingSkill, setAddingSkill] = useState(false);

  useEffect(() => {
    if (!user) return;
    api.get<CandidateProfile>("/candidate-profiles")
      .then((p) => {
        setProfile(p);
        // Build ordered section list from existing data (default document order)
        const initial: SectionKey[] = [];
        if (p.professionalSummary) initial.push("summary");
        if (p.workExperiences.length > 0) initial.push("work");
        if (p.education.length > 0) initial.push("edu");
        if (p.projects.length > 0) initial.push("projects");
        if (p.certifications.length > 0) initial.push("certs");
        if (p.skills.length > 0) initial.push("skills");
        if (p.references.length > 0) initial.push("refs");
        setSectionOrder(initial);
      })
      .catch((err) => console.error("Failed to fetch profile:", err))
      .finally(() => setLoadingProfile(false));
  }, [user]);

  async function saveField(updates: Partial<CandidateProfile>) {
    const updated = await api.patch<CandidateProfile>("/candidate-profiles", updates);
    setProfile((p) => p ? { ...p, ...updated } : p);
  }

  async function saveSummary(v: string) {
    await saveField({ professionalSummary: v || null });
  }

  // item actions (add/update/delete)
  const addWork = async (item: Omit<WorkExperience, "id">) => {
    const created = await api.post<WorkExperience>("/candidate-profiles/work-experience", item);
    setProfile((p) => p ? { ...p, workExperiences: [...p.workExperiences, created] } : p);
    setAddingWork(false);
  };
  const updateWork = (u: WorkExperience) => setProfile((p) => p ? { ...p, workExperiences: p.workExperiences.map((w) => w.id === u.id ? u : w) } : p);
  const deleteWork = async (id: string) => {
    await api.delete(`/candidate-profiles/work-experience/${id}`);
    setProfile((p) => p ? { ...p, workExperiences: p.workExperiences.filter((w) => w.id !== id) } : p);
  };

  const addEdu = async (item: Omit<Education, "id">) => {
    const created = await api.post<Education>("/candidate-profiles/education", item);
    setProfile((p) => p ? { ...p, education: [...p.education, created] } : p);
    setAddingEdu(false);
  };
  const updateEdu = (u: Education) => setProfile((p) => p ? { ...p, education: p.education.map((e) => e.id === u.id ? u : e) } : p);
  const deleteEdu = async (id: string) => {
    await api.delete(`/candidate-profiles/education/${id}`);
    setProfile((p) => p ? { ...p, education: p.education.filter((e) => e.id !== id) } : p);
  };

  const addProject = async (item: Omit<Project, "id">) => {
    const created = await api.post<Project>("/candidate-profiles/projects", item);
    setProfile((p) => p ? { ...p, projects: [...p.projects, created] } : p);
    setAddingProject(false);
  };
  const updateProject = (u: Project) => setProfile((p) => p ? { ...p, projects: p.projects.map((pr) => pr.id === u.id ? u : pr) } : p);
  const deleteProject = async (id: string) => {
    await api.delete(`/candidate-profiles/projects/${id}`);
    setProfile((p) => p ? { ...p, projects: p.projects.filter((pr) => pr.id !== id) } : p);
  };

  const addCert = async (item: Omit<Certification, "id">) => {
    const created = await api.post<Certification>("/candidate-profiles/certifications", item);
    setProfile((p) => p ? { ...p, certifications: [...p.certifications, created] } : p);
    setAddingCert(false);
  };
  const updateCert = (u: Certification) => setProfile((p) => p ? { ...p, certifications: p.certifications.map((c) => c.id === u.id ? u : c) } : p);
  const deleteCert = async (id: string) => {
    await api.delete(`/candidate-profiles/certifications/${id}`);
    setProfile((p) => p ? { ...p, certifications: p.certifications.filter((c) => c.id !== id) } : p);
  };

  const addRef = async (item: Omit<Reference, "id">) => {
    const created = await api.post<Reference>("/candidate-profiles/references", item);
    setProfile((p) => p ? { ...p, references: [...p.references, created] } : p);
    setAddingRef(false);
  };
  const updateRef = (u: Reference) => setProfile((p) => p ? { ...p, references: p.references.map((r) => r.id === u.id ? u : r) } : p);
  const deleteRef = async (id: string) => {
    await api.delete(`/candidate-profiles/references/${id}`);
    setProfile((p) => p ? { ...p, references: p.references.filter((r) => r.id !== id) } : p);
  };

  const addSkill = async (item: Omit<Skill, "id">) => {
    const created = await api.post<Skill>("/candidate-profiles/skills", item);
    setProfile((p) => p ? { ...p, skills: [...p.skills, created] } : p);
    setAddingSkill(false);
  };
  const updateSkill = (u: Skill) => setProfile((p) => p ? { ...p, skills: p.skills.map((s) => s.id === u.id ? u : s) } : p);
  const deleteSkill = async (id: string) => {
    await api.delete(`/candidate-profiles/skills/${id}`);
    setProfile((p) => p ? { ...p, skills: p.skills.filter((s) => s.id !== id) } : p);
  };

  async function enhanceSection(key: string, currentContent: string) {
    setEnhancingSection(key);
    try {
      const result = await api.post<{ enhanced: string }>("/ai/enhance-section", { sectionKey: key, currentContent });
      setAiSuggestions((prev) => ({ ...prev, [key]: result.enhanced }));
    } catch (err) { console.error("Enhancement failed:", err); }
    finally { setEnhancingSection(null); }
  }

  // ─── Section Visibility ──────────────────────────────────────────────────────

  function addSection(key: SectionKey) {
    setSectionOrder((prev) => prev.includes(key) ? prev : [...prev, key]);
    // Open the add-item form immediately so the user can fill in their first entry
    if (key === "work") setAddingWork(true);
    if (key === "edu") setAddingEdu(true);
    if (key === "projects") setAddingProject(true);
    if (key === "certs") setAddingCert(true);
    if (key === "skills") setAddingSkill(true);
    if (key === "refs") setAddingRef(true);
    setShowSectionManager(false);
  }

  async function removeSection(key: SectionKey) {
    if (!profile) return;
    const hasItems =
      (key === "work" && profile.workExperiences.length > 0) ||
      (key === "edu" && profile.education.length > 0) ||
      (key === "projects" && profile.projects.length > 0) ||
      (key === "certs" && profile.certifications.length > 0) ||
      (key === "skills" && profile.skills.length > 0) ||
      (key === "refs" && profile.references.length > 0) ||
      (key === "summary" && !!profile.professionalSummary);
    if (hasItems && !window.confirm("Remove this section and delete all its entries?")) return;

    setSectionOrder((prev) => prev.filter((k) => k !== key));

    // Delete all items for the section
    if (key === "summary") {
      await saveField({ professionalSummary: null });
    } else if (key === "work") {
      await Promise.all(profile.workExperiences.map((w) => api.delete(`/candidate-profiles/work-experience/${w.id}`)));
      setProfile((p) => p ? { ...p, workExperiences: [] } : p);
    } else if (key === "edu") {
      await Promise.all(profile.education.map((e) => api.delete(`/candidate-profiles/education/${e.id}`)));
      setProfile((p) => p ? { ...p, education: [] } : p);
    } else if (key === "projects") {
      await Promise.all(profile.projects.map((pr) => api.delete(`/candidate-profiles/projects/${pr.id}`)));
      setProfile((p) => p ? { ...p, projects: [] } : p);
    } else if (key === "certs") {
      await Promise.all(profile.certifications.map((c) => api.delete(`/candidate-profiles/certifications/${c.id}`)));
      setProfile((p) => p ? { ...p, certifications: [] } : p);
    } else if (key === "skills") {
      await Promise.all(profile.skills.map((s) => api.delete(`/candidate-profiles/skills/${s.id}`)));
      setProfile((p) => p ? { ...p, skills: [] } : p);
    } else if (key === "refs") {
      await Promise.all(profile.references.map((r) => api.delete(`/candidate-profiles/references/${r.id}`)));
      setProfile((p) => p ? { ...p, references: [] } : p);
    }
  }

  // ─── Collect Items for Measurement & Pagination ─────────────────────────────

  const cvItems = useMemo(() => {
    if (!profile) return [];
    const items: { id: string; component: React.ReactNode }[] = [];

    // 1. Header
    items.push({
      id: "header",
      component: (
        <ItemWrapper key="header">
          <div className="mb-1">
            <InlineEdit value={profile.fullName} placeholder="Your Name" onSave={(v) => saveField({ fullName: v })} className="text-[36px] font-bold text-slate-900 leading-tight" style={{ fontFamily: "'Times New Roman', Times, serif" }} />
            <InlineEdit value={profile.targetJobTitle ?? ""} placeholder="Target job title" onSave={(v) => saveField({ targetJobTitle: v || null })} className="text-[16px] font-bold text-slate-800 mt-0.5" style={{ fontFamily: "var(--font-montserrat), sans-serif" }} />
          </div>
          <div className="mt-1.5 text-[14px] text-slate-900" style={{ fontFamily: "var(--font-montserrat), sans-serif" }}>
            <div className="flex items-center flex-wrap leading-none">
              <InlineEdit value={profile.location ?? ""} placeholder="Pretoria, South Africa" onSave={(v) => saveField({ location: v || null })} className="text-[14px] text-slate-900" style={{ fontFamily: "var(--font-montserrat), sans-serif" }} />
              <span className="text-slate-800 select-none mx-0.5">|</span>
              <InlineEdit value={profile.email ?? user?.email ?? ""} placeholder="name@gmail.com" onSave={(v) => saveField({ email: v || null })} className="text-[14px] text-blue-700 underline whitespace-nowrap" style={{ fontFamily: "var(--font-montserrat), sans-serif" }} />
              <span className="text-slate-800 select-none mx-0.5">|</span>
              <InlineEdit value={profile.phone ?? ""} placeholder="+2712345586" onSave={(v) => saveField({ phone: v || null })} className="text-[14px] text-slate-900" style={{ fontFamily: "var(--font-montserrat), sans-serif" }} />
            </div>
          </div>
          <div className="border-t border-slate-800 mt-3" />
        </ItemWrapper>
      )
    });

    // Per-section render functions — called in sectionOrder sequence
    const renderSection: Partial<Record<SectionKey, () => void>> = {
      summary: () => {
        items.push({
          id: "summary-header",
          component: <SectionHeader key="summary-header" title="Professional Summary" onEnhance={() => enhanceSection("summary", profile.professionalSummary ?? "")} enhancing={enhancingSection === "summary"} onRemove={() => removeSection("summary")} />
        });
        items.push({
          id: "summary-body",
          component: (
            <ItemWrapper key="summary-body">
              <InlineEdit value={profile.professionalSummary ?? ""} placeholder="Write a short professional summary…" onSave={saveSummary} className="w-full text-[13px] text-slate-700 leading-relaxed" multiline style={{ fontFamily: "var(--font-inter), sans-serif" }} />
              {aiSuggestions["summary"] && (
                <div className="mt-2 bg-indigo-50 border border-indigo-200 rounded p-2.5 text-[13px] text-slate-700 no-print" style={{ fontFamily: "var(--font-inter), sans-serif" }}>
                  <p className="font-semibold text-indigo-600 mb-1 text-[11px] uppercase tracking-wide">AI Suggestion</p>
                  <p className="leading-relaxed whitespace-pre-wrap">{aiSuggestions["summary"]}</p>
                  <div className="flex gap-3 mt-2">
                    <button onClick={() => { saveSummary(aiSuggestions["summary"]); setAiSuggestions((p) => { const n = { ...p }; delete n["summary"]; return n; }); }} className="text-[12px] font-medium text-indigo-600">Apply</button>
                    <button onClick={() => setAiSuggestions((p) => { const n = { ...p }; delete n["summary"]; return n; })} className="text-[12px] text-slate-400">Dismiss</button>
                  </div>
                </div>
              )}
            </ItemWrapper>
          )
        });
      },

      work: () => {
        items.push({ id: "work-header", component: <SectionHeader key="work-header" title="Work Experience" onAdd={() => setAddingWork(true)} onEnhance={() => enhanceSection("work_experience", profile.workExperiences.map(w => `${w.jobTitle} at ${w.companyName}:\n${w.bullets.map(b => `- ${b}`).join("\n")}`).join("\n"))} enhancing={enhancingSection === "work_experience"} onRemove={() => removeSection("work")} /> });
        if (addingWork) items.push({ id: "work-add", component: <ItemWrapper key="work-add"><AddWorkRow onAdd={addWork} onCancel={() => setAddingWork(false)} /></ItemWrapper> });
        profile.workExperiences.forEach(w => {
          items.push({ id: `work-${w.id}`, component: <ItemWrapper key={w.id} className="mb-4"><WorkItem item={w} onUpdate={updateWork} onDelete={() => deleteWork(w.id)} /></ItemWrapper> });
        });
        if (aiSuggestions["work_experience"]) {
          const parseBullets = (block: string): string[] => {
            const lines = block.split("\n");
            // Prefer lines that start with a bullet marker
            const bulletLines = lines
              .filter((l) => /^[\s]*[•\-*]/.test(l))
              .map((l) => l.replace(/^[\s•\-*]+/, "").trim())
              .filter(Boolean);
            if (bulletLines.length) return bulletLines.slice(0, 8);
            // Fallback: all non-empty, non-header lines
            return lines
              .map((l) => l.replace(/^[\s•\-*\d.#]+/, "").trim())
              .filter((l) => l && l.length > 10)
              .slice(0, 8);
          };
          const applyWorkAi = async () => {
            const enhanced = aiSuggestions["work_experience"];
            const blocks = enhanced.split(/\n{2,}/);
            const updates: { id: string; bullets: string[] }[] = [];
            try {
              for (let i = 0; i < profile.workExperiences.length; i++) {
                const w = profile.workExperiences[i];
                const block = blocks[i] ?? enhanced;
                const bullets = parseBullets(block);
                if (!bullets.length) continue;
                await api.patch(`/candidate-profiles/work-experience/${w.id}`, { bullets });
                updates.push({ id: w.id, bullets });
              }
              if (updates.length) {
                setProfile((p) => p ? {
                  ...p,
                  workExperiences: p.workExperiences.map((w) => {
                    const u = updates.find((x) => x.id === w.id);
                    return u ? { ...w, bullets: u.bullets } : w;
                  }),
                } : p);
              }
            } catch (err) {
              console.error("Failed to apply AI suggestion:", err);
            }
            setAiSuggestions((p) => { const n = { ...p }; delete n["work_experience"]; return n; });
          };
          items.push({ id: "work-ai", component: <ItemWrapper key="work-ai"><div className="mt-2 bg-indigo-50 border border-indigo-200 rounded p-2.5 text-[13px] text-slate-700 no-print"><p className="font-semibold text-indigo-600 mb-1 text-[11px] uppercase tracking-wide">AI Suggestion</p><p className="leading-relaxed whitespace-pre-wrap">{aiSuggestions["work_experience"]}</p><div className="flex gap-3 mt-2"><button onClick={applyWorkAi} className="text-[12px] font-medium text-indigo-600">Apply</button><button onClick={() => setAiSuggestions((p) => { const n = { ...p }; delete n["work_experience"]; return n; })} className="text-[12px] text-slate-400">Dismiss</button></div></div></ItemWrapper> });
        }
      },

      edu: () => {
        items.push({ id: "edu-header", component: <SectionHeader key="edu-header" title="Education" onAdd={() => setAddingEdu(true)} onRemove={() => removeSection("edu")} /> });
        if (addingEdu) items.push({ id: "edu-add", component: <ItemWrapper key="edu-add"><AddEduRow onAdd={addEdu} onCancel={() => setAddingEdu(false)} /></ItemWrapper> });
        profile.education.forEach(e => {
          items.push({ id: `edu-${e.id}`, component: <ItemWrapper key={e.id} className="mb-4"><EduItem item={e} onUpdate={updateEdu} onDelete={() => deleteEdu(e.id)} /></ItemWrapper> });
        });
      },

      projects: () => {
        items.push({ id: "project-header", component: <SectionHeader key="project-header" title="Projects" onAdd={() => setAddingProject(true)} onEnhance={() => enhanceSection("projects", profile.projects.map(p => `${p.projectName}:\n${p.description}`).join("\n"))} enhancing={enhancingSection === "projects"} onRemove={() => removeSection("projects")} /> });
        if (addingProject) items.push({ id: "project-add", component: <ItemWrapper key="project-add"><AddProjectRow onAdd={addProject} onCancel={() => setAddingProject(false)} /></ItemWrapper> });
        profile.projects.forEach(p => {
          items.push({ id: `project-${p.id}`, component: <ItemWrapper key={p.id} className="mb-4"><ProjectItem item={p} onUpdate={updateProject} onDelete={() => deleteProject(p.id)} /></ItemWrapper> });
        });
        if (aiSuggestions["projects"]) {
          const applyProjectsAi = async () => {
            const enhanced = aiSuggestions["projects"];
            // Each block corresponds to a project in order, separated by double newlines
            const blocks = enhanced.split(/\n{2,}/);
            await Promise.all(profile.projects.map(async (proj, i) => {
              const block = blocks[i];
              if (!block) return;
              // First line is project name/header, rest is description
              const lines = block.split("\n").filter(Boolean);
              const description = lines.slice(1).join(" ").trim() || lines[0].trim();
              await api.patch(`/candidate-profiles/projects/${proj.id}`, { description });
              updateProject({ ...proj, description });
            }));
            setAiSuggestions((p) => { const n = { ...p }; delete n["projects"]; return n; });
          };
          items.push({ id: "project-ai", component: <ItemWrapper key="project-ai"><div className="mt-2 bg-indigo-50 border border-indigo-200 rounded p-2.5 text-[13px] text-slate-700 no-print"><p className="font-semibold text-indigo-600 mb-1 text-[11px] uppercase tracking-wide">AI Suggestion</p><p className="leading-relaxed whitespace-pre-wrap">{aiSuggestions["projects"]}</p><div className="flex gap-3 mt-2"><button onClick={applyProjectsAi} className="text-[12px] font-medium text-indigo-600">Apply</button><button onClick={() => setAiSuggestions((p) => { const n = { ...p }; delete n["projects"]; return n; })} className="text-[12px] text-slate-400">Dismiss</button></div></div></ItemWrapper> });
        }
      },

      certs: () => {
        items.push({ id: "cert-header", component: <SectionHeader key="cert-header" title="Certifications" onAdd={() => setAddingCert(true)} onRemove={() => removeSection("certs")} /> });
        if (addingCert) items.push({ id: "cert-add", component: <ItemWrapper key="cert-add"><AddCertRow onAdd={addCert} onCancel={() => setAddingCert(false)} /></ItemWrapper> });
        profile.certifications.forEach(c => {
          items.push({ id: `cert-${c.id}`, component: <ItemWrapper key={c.id} className="mb-4"><CertItem item={c} onUpdate={updateCert} onDelete={() => deleteCert(c.id)} /></ItemWrapper> });
        });
      },

      skills: () => {
        items.push({ id: "skill-header", component: <SectionHeader key="skill-header" title="Skills" onAdd={() => setAddingSkill(true)} onRemove={() => removeSection("skills")} /> });
        items.push({ id: "skills-block", component: <ItemWrapper key="skills-block"><SkillsBlock skills={profile.skills} onUpdate={updateSkill} onDelete={deleteSkill} /></ItemWrapper> });
      },

      refs: () => {
        items.push({ id: "ref-header", component: <SectionHeader key="ref-header" title="References" onAdd={() => setAddingRef(true)} onRemove={() => removeSection("refs")} /> });
        if (addingRef) items.push({ id: "ref-add", component: <ItemWrapper key="ref-add"><AddRefRow onAdd={addRef} onCancel={() => setAddingRef(false)} /></ItemWrapper> });
        profile.references.forEach(r => {
          items.push({ id: `ref-${r.id}`, component: <ItemWrapper key={r.id} className="mb-4"><RefItem item={r} onUpdate={updateRef} onDelete={() => deleteRef(r.id)} /></ItemWrapper> });
        });
      },
    };

    // Render sections in user-defined order
    sectionOrder.forEach((key) => renderSection[key]?.());

    return items;
  }, [profile, addingWork, addingEdu, addingProject, addingCert, addingRef, sectionOrder, aiSuggestions, enhancingSection, user?.email]);

  // ─── Pagination Logic ───────────────────────────────────────────────────────

  const runPagination = useCallback(() => {
    const source = sourceRef.current;
    if (!source) return;

    const children = Array.from(source.children) as HTMLElement[];
    if (children.length === 0) return;

    // Each item's real space = marginTop + height + marginBottom (no collapse in flex)
    function itemSpace(el: HTMLElement): number {
      const style = getComputedStyle(el);
      const mt = parseFloat(style.marginTop) || 0;
      const mb = parseFloat(style.marginBottom) || 0;
      return mt + el.getBoundingClientRect().height + mb;
    }

    const newPages: React.ReactNode[][] = [[]];
    let currentHeight = 0;
    let currentPageIdx = 0;

    children.forEach((child, index) => {
      const item = cvItems[index];
      if (!item) return;

      const space = itemSpace(child);
      const isHeader = item.id.endsWith("-header");

      // Ensure section headers never strand alone at the bottom: keep header + first item together
      let spaceToCheck = space;
      if (isHeader && index + 1 < children.length) {
        spaceToCheck = space + itemSpace(children[index + 1]);
      }

      if (currentHeight > 0 && currentHeight + spaceToCheck > PAGE_CONTENT_HEIGHT) {
        currentPageIdx++;
        newPages[currentPageIdx] = [];
        currentHeight = 0;
      }

      newPages[currentPageIdx].push(item.component);
      currentHeight += space;
    });

    setPages(newPages);
  }, [cvItems]);

  // Trigger pagination after cvItems changes — ensure DOM has updated first
  useEffect(() => {
    // Small delay ensures React has committed the updated DOM before we measure
    const timer = setTimeout(runPagination, 80);
    return () => clearTimeout(timer);
  }, [runPagination]);

  const [downloading, setDownloading] = useState(false);

  async function downloadPdf() {
    if (!profile) return;
    setDownloading(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const PDFDocument = ((await import("pdfkit/js/pdfkit.standalone")) as any).default;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const doc: any = new PDFDocument({ size: "A4", margins: { top: 50, bottom: 50, left: 50, right: 50 } });

      const chunks: Buffer[] = [];
      doc.on("data", (c: Buffer) => chunks.push(c));

      // Resolve the promise only inside 'end' so we await the full flush
      const done = new Promise<void>((resolve, reject) => {
        doc.on("end", () => {
          const blob = new Blob(chunks as BlobPart[], { type: "application/pdf" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${profile.fullName?.trim() || "CV"} - CV.pdf`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          resolve();
        });
        doc.on("error", reject);
      });

      // ── Page geometry ────────────────────────────────────────────────────────
      const PAGE_WIDTH   = doc.page.width;          // A4 = 595.28 pt
      const MARGIN       = 50;
      const CONTENT_W    = PAGE_WIDTH - MARGIN * 2; // 495.28 pt
      const LEFT_COL_W   = Math.floor(CONTENT_W * 0.68); // ~336 pt — stays clear of date
      const PAGE_HEIGHT  = doc.page.height;
      const BOTTOM_SAFE  = PAGE_HEIGHT - MARGIN - 60; // trigger page-break threshold

      // ── Colours ──────────────────────────────────────────────────────────────
      const C = { black: "#111111", mid: "#444444", muted: "#6b7280" };

      // ── Helpers ───────────────────────────────────────────────────────────────
      function pdfDate(iso: string | null): string {
        if (!iso) return "";
        const [yr, mo] = iso.split("-");
        const names = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
        return mo ? `${names[+mo - 1] ?? mo} ${yr}` : yr;
      }

      function dateRange(s: string | null, e: string | null): string {
        const start = pdfDate(s);
        const end   = e ? pdfDate(e) : "Present";
        return start ? `${start} – ${end}` : end;
      }

      function drawHr(weight = 0.75) {
        doc.moveTo(MARGIN, doc.y)
           .lineTo(MARGIN + CONTENT_W, doc.y)
           .strokeColor(C.black).lineWidth(weight).stroke();
      }

      function maybePageBreak(needed = 60) {
        if (doc.y > PAGE_HEIGHT - MARGIN - needed) doc.addPage();
      }

      function sectionHead(title: string) {
        maybePageBreak(80);
        doc.y += 18;
        doc.font("Helvetica-Bold").fontSize(14).fillColor(C.black)
          .text(title.toUpperCase(), MARGIN, doc.y, {
            width: CONTENT_W,
            characterSpacing: 0.8,
          });
        doc.y += 5;
        drawHr();
        doc.y += 10;
      }

      /**
       * Two-column row: date pinned to the right edge, left content in LEFT_COL_W.
       * Both are drawn at the same baseline Y — no layout drift.
       *
       * @param dateText  e.g. "Jan 2020 – Present"
       * @param leftFn    draws the title/subtitle using MARGIN and LEFT_COL_W
       */
      function twoColRow(dateText: string, leftFn: (rowY: number) => void): void {
        const rowY = doc.y;

        // 1. Date — right-aligned within full content width, no cursor advance
        if (dateText) {
          doc.font("Helvetica").fontSize(10).fillColor(C.muted)
            .text(dateText, MARGIN, rowY, {
              width: CONTENT_W,
              align: "right",
              lineBreak: false,
            });
        }

        // 2. Reset cursor to left margin, same Y
        doc.y = rowY;
        doc.x = MARGIN;

        // 3. Left content — constrained to LEFT_COL_W so it never overlaps the date
        leftFn(rowY);
        // doc.y is now advanced past the left text naturally
      }

      // ── CV HEADER ─────────────────────────────────────────────────────────────
      doc.font("Times-Bold").fontSize(26).fillColor(C.black)
        .text(profile.fullName || "Your Name", MARGIN, doc.y, { width: CONTENT_W });

      if (profile.targetJobTitle) {
        doc.y += 4;
        doc.font("Helvetica-Bold").fontSize(12).fillColor(C.mid)
          .text(profile.targetJobTitle, MARGIN, doc.y, { width: CONTENT_W });
      }

      const email = profile.email ?? user?.email ?? null;
      const contactParts = [profile.location, email, profile.phone].filter(Boolean);
      if (contactParts.length) {
        doc.y += 5;
        doc.font("Helvetica").fontSize(10.5).fillColor(C.black)
          .text(contactParts.join("   |   "), MARGIN, doc.y, { width: CONTENT_W });
      }

      doc.y += 10;
      drawHr(1);
      doc.y += 8;

      // ── SECTIONS IN USER-DEFINED ORDER ────────────────────────────────────────
      for (const key of sectionOrder) {
        switch (key) {

          case "summary": {
            if (!profile.professionalSummary?.trim()) break;
            sectionHead("Professional Summary");
            doc.font("Helvetica").fontSize(10).fillColor(C.black)
              .text(profile.professionalSummary, MARGIN, doc.y, {
                width: CONTENT_W,
                lineGap: 2,
                align: "justify",
              });
            break;
          }

          case "work": {
            if (!profile.workExperiences.length) break;
            sectionHead("Work Experience");
            for (const w of profile.workExperiences) {
              maybePageBreak(50);
              const dateText = dateRange(w.startDate, w.endDate);

              // Title row: "Job Title  ·  Company" on left, date on right
              twoColRow(dateText, (rowY) => {
                const jobTitle = w.jobTitle ?? "";
                const company  = w.companyName ?? "";
                if (company) {
                  doc.font("Helvetica-Bold").fontSize(11).fillColor(C.black)
                    .text(`${jobTitle}  ·  `, MARGIN, rowY, {
                      width: LEFT_COL_W,
                      continued: true,
                    });
                  doc.font("Helvetica").fontSize(11).fillColor(C.mid)
                    .text(company, { width: LEFT_COL_W });
                } else {
                  doc.font("Helvetica-Bold").fontSize(11).fillColor(C.black)
                    .text(jobTitle, MARGIN, rowY, { width: LEFT_COL_W });
                }
              });

              // Bullets
              if (w.bullets.length > 0) {
                doc.y += 6;
                const BULLET_X    = MARGIN + 10;
                const BULLET_TEXT = MARGIN + 22;
                const BULLET_W    = CONTENT_W - 22;
                for (const b of w.bullets) {
                  maybePageBreak(20);
                  const bY = doc.y;
                  // Bullet symbol
                  doc.font("Helvetica").fontSize(10).fillColor(C.black)
                    .text("\u2022", BULLET_X, bY, { width: 12, lineBreak: false });
                  // Bullet text
                  doc.font("Helvetica").fontSize(10).fillColor(C.black)
                    .text(b, BULLET_TEXT, bY, { width: BULLET_W, lineGap: 2 });
                  doc.y += 3;
                }
              }
              doc.y += 12;
            }
            break;
          }

          case "edu": {
            if (!profile.education.length) break;
            sectionHead("Education");
            for (const e of profile.education) {
              maybePageBreak(40);
              const dateText = dateRange(e.startDate, e.endDate);
              twoColRow(dateText, (rowY) => {
                doc.font("Helvetica-Bold").fontSize(11).fillColor(C.black)
                  .text(e.institution, MARGIN, rowY, { width: LEFT_COL_W });
              });
              const deg = [e.degree, e.fieldOfStudy].filter(Boolean).join(", ");
              if (deg) {
                doc.y += 2;
                doc.font("Helvetica").fontSize(10).fillColor(C.mid)
                  .text(deg, MARGIN, doc.y, { width: LEFT_COL_W });
              }
              doc.y += 12;
            }
            break;
          }

          case "projects": {
            if (!profile.projects.length) break;
            sectionHead("Projects");
            for (const p of profile.projects) {
              maybePageBreak(40);
              doc.font("Helvetica-Bold").fontSize(11).fillColor(C.black)
                .text(p.projectName, MARGIN, doc.y, { width: CONTENT_W });
              if (p.technologies?.length) {
                doc.y += 2;
                doc.font("Helvetica-Oblique").fontSize(9.5).fillColor(C.muted)
                  .text(p.technologies.join(", "), MARGIN, doc.y, { width: CONTENT_W });
              }
              if (p.description?.trim()) {
                doc.y += 4;
                doc.font("Helvetica").fontSize(10).fillColor(C.black)
                  .text(p.description, MARGIN, doc.y, { width: CONTENT_W, lineGap: 1.5 });
              }
              doc.y += 12;
            }
            break;
          }

          case "certs": {
            if (!profile.certifications.length) break;
            sectionHead("Certifications");
            for (const c of profile.certifications) {
              maybePageBreak(35);
              const dateText = pdfDate(c.issueDate);
              twoColRow(dateText, (rowY) => {
                doc.font("Helvetica-Bold").fontSize(11).fillColor(C.black)
                  .text(c.certificationName, MARGIN, rowY, { width: LEFT_COL_W });
              });
              if (c.issuingOrganization) {
                doc.y += 2;
                doc.font("Helvetica").fontSize(10).fillColor(C.mid)
                  .text(c.issuingOrganization, MARGIN, doc.y, { width: LEFT_COL_W });
              }
              doc.y += 12;
            }
            break;
          }

          case "skills": {
            if (!profile.skills.length) break;
            sectionHead("Skills");

            const techNames:  string[] = [];
            const interNames: string[] = [];
            const uncatNames: string[] = [];

            for (const s of profile.skills) {
              const { group } = parseSkillCat(s.category);
              if (group === "Technical")     techNames.push(s.name);
              else if (group === "Interpersonal") interNames.push(s.name);
              else uncatNames.push(s.name);
            }

            function drawSkillLine(label: string, names: string[]) {
              if (!names.length) return;
              const lineY = doc.y;
              doc.font("Helvetica-Bold").fontSize(10).fillColor(C.black)
                .text(`${label}:  `, MARGIN, lineY, { continued: true });
              doc.font("Helvetica").fontSize(10).fillColor(C.black)
                .text(names.join(", "), { width: CONTENT_W, lineGap: 3 });
              doc.y += 2;
            }

            drawSkillLine("Technical", techNames);
            drawSkillLine("Interpersonal", interNames);
            if (uncatNames.length) {
              doc.font("Helvetica").fontSize(10).fillColor(C.black)
                .text(uncatNames.join(", "), MARGIN, doc.y, { width: CONTENT_W, lineGap: 3 });
            }
            break;
          }

          case "refs": {
            if (!profile.references.length) break;
            sectionHead("References");
            for (const r of profile.references) {
              maybePageBreak(40);
              doc.font("Helvetica-Bold").fontSize(11).fillColor(C.black)
                .text(r.referentName, MARGIN, doc.y, { width: CONTENT_W });
              const pos = [r.referentTitle, r.company].filter(Boolean).join(", ");
              if (pos) {
                doc.y += 2;
                doc.font("Helvetica").fontSize(10).fillColor(C.mid)
                  .text(pos, MARGIN, doc.y, { width: CONTENT_W });
              }
              const contact = [r.email, r.phone].filter(Boolean).join("   |   ");
              if (contact) {
                doc.y += 2;
                doc.font("Helvetica").fontSize(9.5).fillColor(C.muted)
                  .text(contact, MARGIN, doc.y, { width: CONTENT_W });
              }
              doc.y += 12;
            }
            break;
          }
        }
      }

      doc.end();
      await done;
    } finally {
      setDownloading(false);
    }
  }

  if (authLoading || loadingProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-100">

      {/* ── Hidden Source (for measurement) ── */}
      <div ref={sourceRef} className="cv-source-hidden absolute invisible pointer-events-none flex flex-col" style={{ width: PAGE_WIDTH - PAGE_PADDING_SIDE * 2 }}>
        {cvItems.map(item => item.component)}
      </div>

      {/* ── Top bar ── */}
      <header className="no-print flex-none bg-[#1f1f1f] text-white px-5 h-11 flex items-center justify-between shadow-md z-10">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-indigo-500 rounded flex items-center justify-center font-bold text-xs">T</div>
          <span className="text-sm font-semibold tracking-tight">Talentry Editor</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowSectionManager(true)}
            className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-white/10 px-3 py-1.5 rounded transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> Sections
          </button>
          <div className="h-4 w-px bg-white/20" />
          <button
            onClick={downloadPdf}
            disabled={downloading}
            className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-white/10 px-3 py-1.5 rounded transition-all disabled:opacity-50"
          >
            {downloading
              ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating…</>
              : <><Download className="w-3.5 h-3.5" /> Download PDF</>}
          </button>
          <div className="h-4 w-px bg-white/20" />
          <button onClick={signOut} className="text-xs text-slate-400 hover:text-white transition-colors">Sign out</button>
        </div>
      </header>

      {showSectionManager && (
        <SectionManagerModal
          sectionOrder={sectionOrder}
          onAdd={addSection}
          onRemove={removeSection}
          onClose={() => setShowSectionManager(false)}
        />
      )}

      {addingSkill && (
        <AddSkillModal onAdd={addSkill} onClose={() => setAddingSkill(false)} />
      )}

      {/* ── Section Order Panel ── */}
      {sectionOrder.length > 0 && (
        <div className="no-print fixed left-4 top-1/2 -translate-y-1/2 z-20">
          <div className="bg-white rounded-xl shadow-lg border border-slate-200/80 p-2 w-44">
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest px-1 mb-2">
              Section Order
            </p>
            <Reorder.Group
              axis="y"
              values={sectionOrder}
              onReorder={setSectionOrder}
              className="flex flex-col gap-0.5"
            >
              {sectionOrder.map((key) => (
                <SectionItem key={key} sectionKey={key} />
              ))}
            </Reorder.Group>
          </div>
        </div>
      )}

      {/* ── Document Canvas ── */}
      <main className="flex-1 p-8 print:p-0">
        <div className="max-w-fit mx-auto flex flex-col items-center pb-40">
          {pages.map((pageItems, idx) => (
            <Page key={idx} number={idx + 1}>
              {pageItems}
            </Page>
          ))}
        </div>
      </main>
    </div>
  );
}
