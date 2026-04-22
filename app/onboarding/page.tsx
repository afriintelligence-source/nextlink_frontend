"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthContext";
import { OnboardingProvider, useOnboarding } from "./OnboardingContext";
import { NameQuestion } from "./components/questions/NameQuestion";
import { CvChoiceQuestion } from "./components/questions/CvChoiceQuestion";
import { CvUploadQuestion } from "./components/questions/CvUploadQuestion";
import { WorkExperienceQuestion } from "./components/questions/WorkExperienceQuestion";
import { EducationQuestion } from "./components/questions/EducationQuestion";
import { ProjectsQuestion } from "./components/questions/ProjectsQuestion";
import { CertificationsQuestion } from "./components/questions/CertificationsQuestion";
import { TargetJobQuestion } from "./components/questions/TargetJobQuestion";
import { ReviewScreen } from "./components/questions/ReviewScreen";

// Step indices
// 0 - Name
// 1 - CV choice
// 2a (upload branch) - CV upload
// 2b (manual branch) - Work experience
// 3 (manual) - Education
// 4 (manual) - Projects
// 5 (manual) - Certifications
// 6 - Target job
// 7 - Review

function OnboardingFlow() {
  const { step, answers } = useOnboarding();
  const branch = answers.branch;

  // Upload branch
  if (branch === "upload") {
    switch (step) {
      case 0: return <NameQuestion />;
      case 1: return <CvChoiceQuestion />;
      case 2: return <CvUploadQuestion />;
      case 3: return <TargetJobQuestion />;
      case 4: return <ReviewScreen />;
    }
  }

  // Manual branch
  if (branch === "manual") {
    switch (step) {
      case 0: return <NameQuestion />;
      case 1: return <CvChoiceQuestion />;
      case 2: return <WorkExperienceQuestion />;
      case 3: return <EducationQuestion />;
      case 4: return <ProjectsQuestion />;
      case 5: return <CertificationsQuestion />;
      case 6: return <TargetJobQuestion />;
      case 7: return <ReviewScreen />;
    }
  }

  // Branch not chosen yet (steps 0 and 1)
  switch (step) {
    case 0: return <NameQuestion />;
    case 1: return <CvChoiceQuestion />;
    default: return <NameQuestion />;
  }
}

export default function OnboardingPage() {
  const { user, hasProfile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading || hasProfile === null) return;
    if (!user) router.replace("/auth");
    else if (hasProfile) router.replace("/dashboard");
  }, [user, hasProfile, loading, router]);

  if (loading || hasProfile === null || !user || hasProfile) return null;

  return (
    <OnboardingProvider>
      <OnboardingFlow />
    </OnboardingProvider>
  );
}
