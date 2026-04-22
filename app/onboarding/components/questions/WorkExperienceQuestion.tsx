"use client";

import { useState } from "react";
import { QuestionSlide } from "../QuestionSlide";
import { useOnboarding } from "../../OnboardingContext";
import { WorkExperience } from "../../OnboardingContext";
import { Briefcase, Plus, Trash2 } from "lucide-react";

const TOTAL_STEPS = 10;

const emptyEntry = (): WorkExperience => ({
  jobTitle: "",
  company: "",
  startDate: "",
  endDate: "",
  current: false,
  description: "",
});

export function WorkExperienceQuestion() {
  const { step, answers, setAnswer, goNext, goBack } = useOnboarding();
  const [entries, setEntries] = useState<WorkExperience[]>(
    answers.workExperiences.length > 0 ? answers.workExperiences : [emptyEntry()]
  );

  function update(index: number, field: keyof WorkExperience, value: string | boolean) {
    setEntries((prev) =>
      prev.map((e, i) => (i === index ? { ...e, [field]: value } : e))
    );
  }

  function addEntry() {
    setEntries((prev) => [...prev, emptyEntry()]);
  }

  function removeEntry(index: number) {
    setEntries((prev) => prev.filter((_, i) => i !== index));
  }

  function handleNext() {
    const valid = entries.filter((e) => e.jobTitle.trim() && e.company.trim());
    setAnswer("workExperiences", valid);
    goNext();
  }

  const hasAtLeastOne = entries.some((e) => e.jobTitle.trim() && e.company.trim());

  return (
    <QuestionSlide
      stepIndex={step}
      totalSteps={TOTAL_STEPS}
      onBack={goBack}
      onNext={handleNext}
      nextDisabled={!hasAtLeastOne}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="p-2 rounded-xl bg-indigo-100">
          <Briefcase className="w-4 h-4 text-indigo-600" />
        </div>
        <p className="text-xs font-semibold text-indigo-500 uppercase tracking-widest">
          Work experience
        </p>
      </div>

      <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight mb-8">
        Where have you worked?
      </h2>

      <div className="flex flex-col gap-6">
        {entries.map((entry, i) => (
          <div key={i} className="relative flex flex-col gap-4 p-5 rounded-2xl border border-slate-200 bg-slate-50">
            {entries.length > 1 && (
              <button
                onClick={() => removeEntry(i)}
                className="absolute top-4 right-4 text-slate-300 hover:text-red-400 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                label="Job title"
                value={entry.jobTitle}
                onChange={(v) => update(i, "jobTitle", v)}
                placeholder="Software Engineer"
                autoFocus={i === 0}
              />
              <Field
                label="Company"
                value={entry.company}
                onChange={(v) => update(i, "company", v)}
                placeholder="Acme Corp"
              />
              <Field
                label="Start date"
                value={entry.startDate}
                onChange={(v) => update(i, "startDate", v)}
                placeholder="Jan 2022"
              />
              {!entry.current && (
                <Field
                  label="End date"
                  value={entry.endDate}
                  onChange={(v) => update(i, "endDate", v)}
                  placeholder="Dec 2023"
                />
              )}
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={entry.current}
                onChange={(e) => update(i, "current", e.target.checked)}
                className="rounded accent-indigo-500"
              />
              I currently work here
            </label>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                What did you do there?
              </label>
              <textarea
                value={entry.description}
                onChange={(e) => update(i, "description", e.target.value)}
                rows={3}
                placeholder="Briefly describe your responsibilities and achievements…"
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white resize-none"
              />
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={addEntry}
        className="mt-4 flex items-center gap-2 text-sm text-indigo-500 hover:text-indigo-700 font-medium transition-colors"
      >
        <Plus className="w-4 h-4" />
        Add another role
      </button>
    </QuestionSlide>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</label>
      <input
        autoFocus={autoFocus}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="border-b border-slate-200 focus:border-indigo-500 outline-none py-2 text-sm transition-colors bg-transparent text-slate-800 placeholder:text-slate-300"
      />
    </div>
  );
}
