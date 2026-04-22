"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft } from "lucide-react";

interface QuestionSlideProps {
  stepIndex: number;
  totalSteps: number;
  onBack?: () => void;
  onNext: () => void;
  showBackButton?: boolean;
  nextLabel?: string;
  nextDisabled?: boolean;
  loading?: boolean;
  children: React.ReactNode;
}

export function QuestionSlide({
  stepIndex,
  totalSteps,
  onBack,
  onNext,
  showBackButton = true,
  nextLabel = "OK",
  nextDisabled = false,
  loading = false,
  children,
}: QuestionSlideProps) {
  // Allow Enter key to advance
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Enter" && !nextDisabled && !loading) {
        const tag = (e.target as HTMLElement).tagName;
        // Don't intercept Enter inside textareas
        if (tag === "TEXTAREA") return;
        onNext();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onNext, nextDisabled, loading]);

  const progress = ((stepIndex + 1) / totalSteps) * 100;

  return (
    <div className="relative flex flex-col min-h-dvh bg-white">
      {/* Progress bar */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-slate-100 z-50">
        <motion.div
          className="h-full bg-indigo-500"
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.4, ease: "easeInOut" }}
        />
      </div>

      {/* Back button */}
      {showBackButton && onBack && (
        <button
          onClick={onBack}
          className="absolute top-5 left-5 md:top-8 md:left-8 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors z-40"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
      )}

      {/* Slide content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={stepIndex}
          initial={{ opacity: 0, x: 60 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -60 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="flex flex-col flex-1 items-center justify-center px-6 md:px-12 py-24"
        >
          <div className="w-full max-w-xl">
            {children}

            {/* Next button */}
            <div className="flex items-center gap-3 mt-8">
              <button
                onClick={onNext}
                disabled={nextDisabled || loading}
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium px-6 py-3 rounded-xl transition-colors text-sm"
              >
                {loading ? "Please wait…" : nextLabel}
                {!loading && (
                  <span className="text-xs opacity-70">↵</span>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Step counter */}
      <div className="fixed bottom-6 right-6 text-xs text-slate-400 tabular-nums">
        {stepIndex + 1} / {totalSteps}
      </div>
    </div>
  );
}
