"use client";

import { QuestionSlide } from "../QuestionSlide";
import { useOnboarding } from "../../OnboardingContext";
import { Upload, PenLine } from "lucide-react";

const TOTAL_STEPS = 10;

export function CvChoiceQuestion() {
  const { step, answers, setAnswer, goNext, goBack } = useOnboarding();

  function choose(branch: "upload" | "manual") {
    setAnswer("branch", branch);
    goNext();
  }

  return (
    <QuestionSlide
      stepIndex={step}
      totalSteps={TOTAL_STEPS}
      onBack={goBack}
      onNext={goNext}
      nextDisabled={true}
      nextLabel="OK"
    >
      <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight mb-3">
        Do you have an existing CV?
      </h2>
      <p className="text-slate-500 mb-10 text-base">
        Upload it and we'll extract your experience automatically — or we'll guide you through it step by step.
      </p>

      <div className="flex flex-col sm:flex-row gap-4">
        <button
          onClick={() => choose("upload")}
          className="flex-1 flex flex-col items-start gap-3 p-6 rounded-2xl border-2 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 transition-all text-left group"
        >
          <div className="p-2 rounded-xl bg-indigo-100 text-indigo-600 group-hover:bg-indigo-200 transition-colors">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <p className="font-semibold text-slate-800">Yes, upload my CV</p>
            <p className="text-sm text-slate-500 mt-1">PDF or DOCX · auto-extracted</p>
          </div>
        </button>

        <button
          onClick={() => choose("manual")}
          className="flex-1 flex flex-col items-start gap-3 p-6 rounded-2xl border-2 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 transition-all text-left group"
        >
          <div className="p-2 rounded-xl bg-slate-100 text-slate-600 group-hover:bg-indigo-200 group-hover:text-indigo-600 transition-colors">
            <PenLine className="w-5 h-5" />
          </div>
          <div>
            <p className="font-semibold text-slate-800">No, I'll fill it in</p>
            <p className="text-sm text-slate-500 mt-1">We'll guide you question by question</p>
          </div>
        </button>
      </div>
    </QuestionSlide>
  );
}
