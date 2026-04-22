"use client";

import { QuestionSlide } from "../QuestionSlide";
import { useOnboarding } from "../../OnboardingContext";
import { Target } from "lucide-react";

const TOTAL_STEPS = 10;

export function TargetJobQuestion() {
  const { step, answers, setAnswer, goNext, goBack } = useOnboarding();

  return (
    <QuestionSlide
      stepIndex={step}
      totalSteps={TOTAL_STEPS}
      onBack={goBack}
      onNext={goNext}
      nextDisabled={!answers.targetJobTitle.trim()}
      nextLabel="Almost there →"
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="p-2 rounded-xl bg-indigo-100">
          <Target className="w-4 h-4 text-indigo-600" />
        </div>
        <p className="text-xs font-semibold text-indigo-500 uppercase tracking-widest">
          Target role
        </p>
      </div>

      <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight mb-3">
        What role are you going for?
      </h2>
      <p className="text-slate-500 mb-8 text-base">
        We'll tailor your CV and cover letter to match the language recruiters look for.
      </p>

      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-500">Job title *</label>
            <input
              autoFocus
              type="text"
              value={answers.targetJobTitle}
              onChange={(e) => setAnswer("targetJobTitle", e.target.value)}
              placeholder="Senior Software Engineer"
              className="border-b-2 border-slate-200 focus:border-indigo-500 outline-none text-xl py-2 transition-colors bg-transparent text-slate-900 placeholder:text-slate-300"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-500">Company <span className="font-normal text-slate-400">(optional)</span></label>
            <input
              type="text"
              value={answers.targetCompany}
              onChange={(e) => setAnswer("targetCompany", e.target.value)}
              placeholder="Acme Corp"
              className="border-b-2 border-slate-200 focus:border-indigo-500 outline-none text-xl py-2 transition-colors bg-transparent text-slate-900 placeholder:text-slate-300"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-500">
            Job description <span className="text-slate-400 font-normal">(optional — paste from the job posting)</span>
          </label>
          <textarea
            value={answers.targetJobDescription}
            onChange={(e) => setAnswer("targetJobDescription", e.target.value)}
            rows={5}
            placeholder="Paste the full job description here…"
            className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none"
          />
        </div>
      </div>
    </QuestionSlide>
  );
}
