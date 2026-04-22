"use client";

import { useState } from "react";
import { QuestionSlide } from "../QuestionSlide";
import { useOnboarding } from "../../OnboardingContext";
import { Certification } from "../../OnboardingContext";
import { Award, Plus, Trash2 } from "lucide-react";

const TOTAL_STEPS = 10;

const emptyEntry = (): Certification => ({ name: "", issuedBy: "" });

export function CertificationsQuestion() {
  const { step, answers, setAnswer, goNext, goBack } = useOnboarding();
  const [hasCerts, setHasCerts] = useState<boolean | null>(null);
  const [entries, setEntries] = useState<Certification[]>(
    answers.certifications.length > 0 ? answers.certifications : [emptyEntry()]
  );

  function update(index: number, field: keyof Certification, value: string) {
    setEntries((prev) =>
      prev.map((e, i) => (i === index ? { ...e, [field]: value } : e))
    );
  }

  function handleNext() {
    if (hasCerts) {
      const valid = entries.filter((e) => e.name.trim());
      setAnswer("certifications", valid);
    } else {
      setAnswer("certifications", []);
    }
    goNext();
  }

  return (
    <QuestionSlide
      stepIndex={step}
      totalSteps={TOTAL_STEPS}
      onBack={goBack}
      onNext={handleNext}
      nextDisabled={hasCerts === null || (hasCerts && !entries.some((e) => e.name.trim()))}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="p-2 rounded-xl bg-indigo-100">
          <Award className="w-4 h-4 text-indigo-600" />
        </div>
        <p className="text-xs font-semibold text-indigo-500 uppercase tracking-widest">
          Certifications
        </p>
      </div>

      <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight mb-8">
        Do you have any certifications?
      </h2>

      {hasCerts === null && (
        <div className="flex gap-4">
          <button
            onClick={() => setHasCerts(true)}
            className="flex-1 py-4 rounded-2xl border-2 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 font-semibold text-slate-700 transition-all"
          >
            Yes
          </button>
          <button
            onClick={() => { setHasCerts(false); }}
            className="flex-1 py-4 rounded-2xl border-2 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 font-semibold text-slate-700 transition-all"
          >
            No
          </button>
        </div>
      )}

      {hasCerts === false && (
        <p className="text-slate-500">No problem — you can always add certifications later from your profile.</p>
      )}

      {hasCerts === true && (
        <>
          <div className="flex flex-col gap-4">
            {entries.map((entry, i) => (
              <div key={i} className="relative flex flex-col sm:flex-row gap-4 p-5 rounded-2xl border border-slate-200 bg-slate-50">
                {entries.length > 1 && (
                  <button
                    onClick={() => setEntries((prev) => prev.filter((_, j) => j !== i))}
                    className="absolute top-4 right-4 text-slate-300 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <div className="flex-1 flex flex-col gap-1">
                  <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Certification name</label>
                  <input
                    autoFocus={i === 0}
                    type="text"
                    value={entry.name}
                    onChange={(e) => update(i, "name", e.target.value)}
                    placeholder="AWS Solutions Architect"
                    className="border-b border-slate-200 focus:border-indigo-500 outline-none py-2 text-sm transition-colors bg-transparent text-slate-800 placeholder:text-slate-300"
                  />
                </div>
                <div className="flex-1 flex flex-col gap-1">
                  <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Issued by</label>
                  <input
                    type="text"
                    value={entry.issuedBy}
                    onChange={(e) => update(i, "issuedBy", e.target.value)}
                    placeholder="Amazon Web Services"
                    className="border-b border-slate-200 focus:border-indigo-500 outline-none py-2 text-sm transition-colors bg-transparent text-slate-800 placeholder:text-slate-300"
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={() => setEntries((prev) => [...prev, emptyEntry()])}
            className="mt-4 flex items-center gap-2 text-sm text-indigo-500 hover:text-indigo-700 font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add another
          </button>
        </>
      )}
    </QuestionSlide>
  );
}
