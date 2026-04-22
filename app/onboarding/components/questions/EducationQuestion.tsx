"use client";

import { useState } from "react";
import { QuestionSlide } from "../QuestionSlide";
import { useOnboarding } from "../../OnboardingContext";
import { Education } from "../../OnboardingContext";
import { GraduationCap, Plus, Trash2 } from "lucide-react";

const TOTAL_STEPS = 10;

const emptyEntry = (): Education => ({
  institution: "",
  degree: "",
  field: "",
  graduationYear: "",
});

export function EducationQuestion() {
  const { step, answers, setAnswer, goNext, goBack } = useOnboarding();
  const [entries, setEntries] = useState<Education[]>(
    answers.educations.length > 0 ? answers.educations : [emptyEntry()]
  );

  function update(index: number, field: keyof Education, value: string) {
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
    const valid = entries.filter((e) => e.institution.trim());
    setAnswer("educations", valid);
    goNext();
  }

  const hasAtLeastOne = entries.some((e) => e.institution.trim());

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
          <GraduationCap className="w-4 h-4 text-indigo-600" />
        </div>
        <p className="text-xs font-semibold text-indigo-500 uppercase tracking-widest">
          Education
        </p>
      </div>

      <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight mb-8">
        Where did you study?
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
                label="Institution"
                value={entry.institution}
                onChange={(v) => update(i, "institution", v)}
                placeholder="University of Cape Town"
                autoFocus={i === 0}
              />
              <Field
                label="Degree"
                value={entry.degree}
                onChange={(v) => update(i, "degree", v)}
                placeholder="Bachelor of Science"
              />
              <Field
                label="Field of study"
                value={entry.field}
                onChange={(v) => update(i, "field", v)}
                placeholder="Computer Science"
              />
              <Field
                label="Graduation year"
                value={entry.graduationYear}
                onChange={(v) => update(i, "graduationYear", v)}
                placeholder="2023"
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
        Add another qualification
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
