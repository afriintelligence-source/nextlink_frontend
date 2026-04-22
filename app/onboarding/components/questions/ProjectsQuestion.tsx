"use client";

import { useState } from "react";
import { QuestionSlide } from "../QuestionSlide";
import { useOnboarding } from "../../OnboardingContext";
import { Project } from "../../OnboardingContext";
import { FolderGit2, Plus, Trash2 } from "lucide-react";

const TOTAL_STEPS = 10;

const emptyEntry = (): Project => ({ name: "", description: "", skills: "" });

export function ProjectsQuestion() {
  const { step, answers, setAnswer, goNext, goBack } = useOnboarding();
  const [entries, setEntries] = useState<Project[]>(
    answers.projects.length > 0 ? answers.projects : [emptyEntry()]
  );

  function update(index: number, field: keyof Project, value: string) {
    setEntries((prev) =>
      prev.map((e, i) => (i === index ? { ...e, [field]: value } : e))
    );
  }

  function handleNext() {
    const valid = entries.filter((e) => e.name.trim());
    setAnswer("projects", valid);
    goNext();
  }

  const hasAtLeastOne = entries.some((e) => e.name.trim());

  return (
    <QuestionSlide
      stepIndex={step}
      totalSteps={TOTAL_STEPS}
      onBack={goBack}
      onNext={handleNext}
      nextDisabled={false}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="p-2 rounded-xl bg-indigo-100">
          <FolderGit2 className="w-4 h-4 text-indigo-600" />
        </div>
        <p className="text-xs font-semibold text-indigo-500 uppercase tracking-widest">
          Projects
        </p>
      </div>

      <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight mb-3">
        Any projects you're proud of?
      </h2>
      <p className="text-slate-500 mb-8 text-base">Personal, academic, or freelance — anything that shows what you can do.</p>

      <div className="flex flex-col gap-6">
        {entries.map((entry, i) => (
          <div key={i} className="relative flex flex-col gap-4 p-5 rounded-2xl border border-slate-200 bg-slate-50">
            {entries.length > 1 && (
              <button
                onClick={() => setEntries((prev) => prev.filter((_, j) => j !== i))}
                className="absolute top-4 right-4 text-slate-300 hover:text-red-400 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Project name</label>
              <input
                autoFocus={i === 0}
                type="text"
                value={entry.name}
                onChange={(e) => update(i, "name", e.target.value)}
                placeholder="My Awesome App"
                className="border-b border-slate-200 focus:border-indigo-500 outline-none py-2 text-sm transition-colors bg-transparent text-slate-800 placeholder:text-slate-300"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">What did you build?</label>
              <textarea
                value={entry.description}
                onChange={(e) => update(i, "description", e.target.value)}
                rows={2}
                placeholder="A brief description of the project and your role…"
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white resize-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Skills / technologies used</label>
              <input
                type="text"
                value={entry.skills}
                onChange={(e) => update(i, "skills", e.target.value)}
                placeholder="React, Node.js, PostgreSQL…"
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
        Add another project
      </button>
    </QuestionSlide>
  );
}
