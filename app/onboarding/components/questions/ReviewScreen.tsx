"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useOnboarding } from "../../OnboardingContext";
import { useAuth } from "@/components/auth/AuthContext";
import { api } from "@/lib/api";
import { CheckCircle2, Briefcase, GraduationCap, FolderGit2, Award } from "lucide-react";

export function ReviewScreen() {
  const router = useRouter();
  const { answers, goBack } = useOnboarding();
  const { hasProfile } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);

    try {
      // 1. Create or update candidate profile
      if (hasProfile) {
        await api.patch("/candidate-profiles", { fullName: answers.fullName });
      } else {
        await api.post("/candidate-profiles", { fullName: answers.fullName });
      }

      // 2. Add work experiences
      for (const exp of answers.workExperiences) {
        await api.post("/candidate-profiles/work-experience", {
          companyName: exp.company,
          jobTitle: exp.jobTitle,
          description: exp.description || undefined,
          // startDate / endDate omitted — free-text dates won't pass ISO validation
        });
      }

      // 3. Add education
      for (const edu of answers.educations) {
        await api.post("/candidate-profiles/education", {
          institution: edu.institution,
          degree: edu.degree,
          fieldOfStudy: edu.field || undefined,
          // graduationYear has no matching backend field — omitted
        });
      }

      // 4. Add projects
      for (const proj of answers.projects) {
        await api.post("/candidate-profiles/projects", {
          projectName: proj.name,
          description: proj.description || undefined,
          technologies: proj.skills
            ? proj.skills.split(",").map((s) => s.trim()).filter(Boolean)
            : undefined,
        });
      }

      // 5. Add certifications
      for (const cert of answers.certifications) {
        await api.post("/candidate-profiles/certifications", {
          certificationName: cert.name,
          issuingOrganization: cert.issuedBy || undefined,
        });
      }

      // 6. Save target job
      if (answers.targetJobTitle) {
        await api.post("/job-descriptions", {
          jobTitle: answers.targetJobTitle,
          ...(answers.targetCompany.trim() ? { companyName: answers.targetCompany.trim() } : {}),
          description: answers.targetJobDescription || undefined,
        });
      }

      router.push("/dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex flex-col min-h-dvh bg-white">
      {/* Progress bar — full */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-indigo-500 z-50" />

      <div className="flex flex-col flex-1 items-center justify-center px-6 md:px-12 py-24">
        <div className="w-full max-w-xl">
          <div className="flex items-center gap-3 mb-3">
            <CheckCircle2 className="w-6 h-6 text-indigo-500" />
            <p className="text-xs font-semibold text-indigo-500 uppercase tracking-widest">
              Almost done
            </p>
          </div>

          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight mb-2">
            Here's what we've got
          </h2>
          <p className="text-slate-500 mb-8">Review your profile before we save it.</p>

          <div className="flex flex-col gap-4">
            {/* Name */}
            <Section icon={null} title="Name">
              <p className="text-slate-700">{answers.fullName}</p>
            </Section>

            {/* Work experience */}
            {answers.workExperiences.length > 0 && (
              <Section icon={<Briefcase className="w-4 h-4" />} title="Work Experience">
                {answers.workExperiences.map((exp, i) => (
                  <div key={i} className="text-sm text-slate-700">
                    <span className="font-medium">{exp.jobTitle}</span> at {exp.company}
                    {exp.startDate && <span className="text-slate-400"> · {exp.startDate} – {exp.current ? "Present" : exp.endDate}</span>}
                  </div>
                ))}
              </Section>
            )}

            {/* Education */}
            {answers.educations.length > 0 && (
              <Section icon={<GraduationCap className="w-4 h-4" />} title="Education">
                {answers.educations.map((edu, i) => (
                  <div key={i} className="text-sm text-slate-700">
                    <span className="font-medium">{edu.degree}</span>{edu.field && ` in ${edu.field}`} · {edu.institution}
                    {edu.graduationYear && <span className="text-slate-400"> · {edu.graduationYear}</span>}
                  </div>
                ))}
              </Section>
            )}

            {/* Projects */}
            {answers.projects.length > 0 && (
              <Section icon={<FolderGit2 className="w-4 h-4" />} title="Projects">
                {answers.projects.map((proj, i) => (
                  <div key={i} className="text-sm text-slate-700">
                    <span className="font-medium">{proj.name}</span>
                    {proj.skills && <span className="text-slate-400"> · {proj.skills}</span>}
                  </div>
                ))}
              </Section>
            )}

            {/* Certifications */}
            {answers.certifications.length > 0 && (
              <Section icon={<Award className="w-4 h-4" />} title="Certifications">
                {answers.certifications.map((cert, i) => (
                  <div key={i} className="text-sm text-slate-700">
                    <span className="font-medium">{cert.name}</span>
                    {cert.issuedBy && <span className="text-slate-400"> · {cert.issuedBy}</span>}
                  </div>
                ))}
              </Section>
            )}

            {/* Target job */}
            {answers.targetJobTitle && (
              <Section icon={null} title="Target Role">
                <p className="text-slate-700 font-medium">{answers.targetJobTitle}</p>
                {answers.targetCompany && (
                  <p className="text-slate-500 text-sm">{answers.targetCompany}</p>
                )}
              </Section>
            )}
          </div>

          {error && <p className="mt-4 text-sm text-red-500">{error}</p>}

          <div className="flex gap-3 mt-8">
            <button
              onClick={goBack}
              className="px-5 py-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-sm font-medium transition-colors"
            >
              ← Back
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold text-sm transition-colors"
            >
              {submitting ? "Saving your profile…" : "Save & go to dashboard →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="p-5 rounded-2xl border border-slate-100 bg-slate-50">
      <div className="flex items-center gap-2 mb-3">
        {icon && <span className="text-indigo-400">{icon}</span>}
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">{title}</p>
      </div>
      <div className="flex flex-col gap-1">{children}</div>
    </div>
  );
}
