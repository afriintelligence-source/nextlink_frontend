"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FaArrowRight } from "react-icons/fa";
import { AnimatedGridPattern } from "@/components/ui/animated-grid-pattern";
import { cn } from "@/lib/utils";

export function Hero() {
  return (
    <section className="relative flex flex-col items-center justify-center py-20 md:py-32 lg:py-40 overflow-hidden">
      {/* Background Pattern */}
      <AnimatedGridPattern
        numSquares={30}
        maxOpacity={0.1}
        duration={3}
        repeatDelay={1}
        className={cn(
          "[mask-image:radial-gradient(500px_circle_at_center,white,transparent)]",
          "inset-x-0 inset-y-[-30%] h-[200%] skew-y-12",
        )}
      />

      <div className="w-full max-w-screen-2xl mx-auto px-6 md:px-12 flex flex-col items-center text-center space-y-8 relative z-10">
        {/* Headline */}
        <h1 className="text-4xl md:text-5xl lg:text-[56px] font-bold tracking-tighter text-slate-900 max-w-4xl leading-[1.1]">
          Most CVs Don&apos;t Fail Because of Skill. They Fail Because of Wording
        </h1>

        {/* Subheading */}
        <p className="text-base md:text-xl font-medium tracking-tighter text-slate-600 max-w-2xl leading-relaxed">
          Generate a professional CV and motivational letter tailored to the job you want, written in language recruiters respect.
        </p>

        {/* CTA */}
        <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
          <Link href="/create">
            <Button size="lg" className="h-12 px-8 text-base rounded-full">
              Create CV <FaArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
