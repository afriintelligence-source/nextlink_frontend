"use client";

import { createContext, useCallback, useContext, useState } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

export type Branch = "upload" | "manual" | null;

export interface WorkExperience {
  jobTitle: string;
  company: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface Education {
  institution: string;
  degree: string;
  field: string;
  graduationYear: string;
}

export interface Project {
  name: string;
  description: string;
  skills: string;
}

export interface Certification {
  name: string;
  issuedBy: string;
}

export interface OnboardingAnswers {
  fullName: string;
  branch: Branch;
  workExperiences: WorkExperience[];
  educations: Education[];
  projects: Project[];
  certifications: Certification[];
  targetJobTitle: string;
  targetCompany: string;
  targetJobDescription: string;
}

interface OnboardingContextValue {
  step: number;
  answers: OnboardingAnswers;
  setAnswer: <K extends keyof OnboardingAnswers>(key: K, value: OnboardingAnswers[K]) => void;
  goNext: () => void;
  goBack: () => void;
  setStep: (step: number) => void;
}

// ─── Defaults ─────────────────────────────────────────────────────────────────

const defaultAnswers: OnboardingAnswers = {
  fullName: "",
  branch: null,
  workExperiences: [],
  educations: [],
  projects: [],
  certifications: [],
  targetJobTitle: "",
  targetCompany: "",
  targetJobDescription: "",
};

// ─── Context ──────────────────────────────────────────────────────────────────

const OnboardingContext = createContext<OnboardingContextValue>({
  step: 0,
  answers: defaultAnswers,
  setAnswer: () => {},
  goNext: () => {},
  goBack: () => {},
  setStep: () => {},
});

// ─── Provider ─────────────────────────────────────────────────────────────────

export function OnboardingProvider({ children }: { children: React.ReactNode }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<OnboardingAnswers>(defaultAnswers);

  const setAnswer = useCallback(
    <K extends keyof OnboardingAnswers>(key: K, value: OnboardingAnswers[K]) => {
      setAnswers((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const goNext = useCallback(() => setStep((s) => s + 1), []);
  const goBack = useCallback(() => setStep((s) => Math.max(0, s - 1)), []);

  return (
    <OnboardingContext.Provider value={{ step, answers, setAnswer, goNext, goBack, setStep }}>
      {children}
    </OnboardingContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useOnboarding() {
  return useContext(OnboardingContext);
}
