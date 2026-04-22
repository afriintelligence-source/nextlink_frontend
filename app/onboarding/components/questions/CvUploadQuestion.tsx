"use client";

import { useRef, useState } from "react";
import { QuestionSlide } from "../QuestionSlide";
import { useOnboarding } from "../../OnboardingContext";
import { api } from "@/lib/api";
import { CloudUpload, FileText, CheckCircle2 } from "lucide-react";

const TOTAL_STEPS = 10;

export function CvUploadQuestion() {
  const { step, goNext, goBack } = useOnboarding();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(selected: File) {
    setFile(selected);
    setError(null);
    setUploading(true);

    try {
      const form = new FormData();
      form.append("file", selected);
      await api.upload("/ai/upload-and-extract", form);
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Please try again.");
      setFile(null);
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const dropped = e.dataTransfer.files[0];
    if (dropped) handleFile(dropped);
  }

  return (
    <QuestionSlide
      stepIndex={step}
      totalSteps={TOTAL_STEPS}
      onBack={goBack}
      onNext={goNext}
      nextLabel={done ? "Looks good →" : "OK"}
      nextDisabled={!done}
      loading={uploading}
    >
      <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight mb-3">
        Upload your CV
      </h2>
      <p className="text-slate-500 mb-8 text-base">
        We'll extract your experience, education, and skills automatically.
      </p>

      {/* Drop zone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className="relative flex flex-col items-center justify-center gap-4 border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-2xl p-10 cursor-pointer transition-colors bg-slate-50 hover:bg-indigo-50"
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />

        {done ? (
          <>
            <CheckCircle2 className="w-10 h-10 text-green-500" />
            <p className="font-semibold text-slate-800">{file?.name}</p>
            <p className="text-sm text-green-600">Profile extracted successfully</p>
          </>
        ) : uploading ? (
          <>
            <div className="w-10 h-10 rounded-full border-4 border-indigo-200 border-t-indigo-500 animate-spin" />
            <p className="text-slate-500 text-sm">Extracting your profile…</p>
          </>
        ) : file ? (
          <>
            <FileText className="w-10 h-10 text-indigo-400" />
            <p className="font-medium text-slate-700">{file.name}</p>
          </>
        ) : (
          <>
            <CloudUpload className="w-10 h-10 text-slate-300" />
            <div className="text-center">
              <p className="font-medium text-slate-600">Drop your CV here</p>
              <p className="text-sm text-slate-400 mt-1">or click to browse · PDF or DOCX</p>
            </div>
          </>
        )}
      </div>

      {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
    </QuestionSlide>
  );
}
