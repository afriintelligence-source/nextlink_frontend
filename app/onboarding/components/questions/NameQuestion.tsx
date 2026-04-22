"use client";

import { QuestionSlide } from "../QuestionSlide";
import { useOnboarding } from "../../OnboardingContext";

const TOTAL_STEPS = 10;

export function NameQuestion() {
  const { step, answers, setAnswer, goNext, goBack } = useOnboarding();

  return (
    <QuestionSlide
      stepIndex={step}
      totalSteps={TOTAL_STEPS}
      onBack={goBack}
      showBackButton={false}
      onNext={goNext}
      nextDisabled={!answers.fullName.trim()}
    >
      <p className="text-xs font-semibold text-indigo-500 uppercase tracking-widest mb-3">
        Let's get started
      </p>
      <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight mb-8">
        What's your name?
      </h2>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-slate-500">Full name</label>
        <input
          autoFocus
          type="text"
          value={answers.fullName}
          onChange={(e) => setAnswer("fullName", e.target.value)}
          placeholder="Jane Doe"
          className="border-b-2 border-slate-200 focus:border-indigo-500 outline-none text-2xl py-2 transition-colors bg-transparent text-slate-900 placeholder:text-slate-300"
        />
      </div>
    </QuestionSlide>
  );
}
