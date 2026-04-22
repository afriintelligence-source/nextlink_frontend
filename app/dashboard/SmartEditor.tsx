"use client";

import React, { useState, useRef, useEffect } from "react";
import { analyzeText, Issue } from "./AnalysisUtils";
import { cn } from "@/lib/utils";

interface SmartEditorProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  tagName?: "p" | "h1" | "h2" | "h3" | "div" | "span";
  placeholder?: string;
  multiline?: boolean;
  autoFocus?: boolean;
  onKeyDown?: (e: React.KeyboardEvent<HTMLElement>) => void;
  onFocus?: () => void;
}

export function SmartEditor({
  value,
  onChange,
  className,
  tagName = "p",
  placeholder,
  multiline = true,
  autoFocus = false,
  onKeyDown,
  onFocus
}: SmartEditorProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [hoveredIssue, setHoveredIssue] = useState<Issue | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  // Autofocus logic
  useEffect(() => {
    if (autoFocus && containerRef.current) {
      // Use setTimeout to ensure DOM is ready and prevent race conditions
      setTimeout(() => {
        if (containerRef.current) {
          containerRef.current.focus();
          setIsFocused(true);
        }
      }, 10);
    }
  }, [autoFocus]);

  const escapeHtml = (text: string) => {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  };

  // Sync external changes when focused (without breaking cursor for local typing)
  useEffect(() => {
    if (isFocused && containerRef.current) {
      // Only update if the content is significantly different (external change)
      // or if it's empty (initial load)
      // This simple check prevents cursor jumping for normal typing
      // where innerText matches value
      if (containerRef.current.innerText !== value) {
        containerRef.current.innerText = value;
      }
    }
  }, [value, isFocused]);

  // Generate highlighted HTML for display mode
  const getHighlightedHtml = (text: string) => {
    if (!text) return "";
    const issues = analyzeText(text);
    if (issues.length === 0) return escapeHtml(text);

    let html = "";
    let lastIndex = 0;

    issues.forEach((issue) => {
      // Append text before issue (escaped)
      html += escapeHtml(text.substring(lastIndex, issue.index));

      // Append issue span
      // We store the issue data in data attributes to retrieve it on hover
      // We escape the issue text itself for display
      html += `<span
        class="issue-highlight border-b-2 border-rose-300 bg-rose-50 cursor-help transition-colors hover:bg-rose-100"
        data-issue='${JSON.stringify(issue).replace(/'/g, "&#39;")}'
      >${escapeHtml(issue.text)}</span>`;

      lastIndex = issue.index + issue.length;
    });

    // Append remaining text
    html += escapeHtml(text.substring(lastIndex));
    return html;
  };

  // Handle hover events for tooltips using event delegation
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains("issue-highlight")) {
        const issueData = target.getAttribute("data-issue");
        if (issueData) {
          try {
            const issue = JSON.parse(issueData);
            setHoveredIssue(issue);

            // Position tooltip
            const rect = target.getBoundingClientRect();
            // Calculate relative to viewport, but we'll render fixed/absolute
            setTooltipPosition({
              x: rect.left + rect.width / 2,
              y: rect.bottom + 5
            });
          } catch (err) {
            console.error("Failed to parse issue data", err);
          }
        }
      }
    };

    const handleMouseOut = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains("issue-highlight")) {
        setHoveredIssue(null);
      }
    };

    container.addEventListener("mouseover", handleMouseOver);
    container.addEventListener("mouseout", handleMouseOut);

    return () => {
      container.removeEventListener("mouseover", handleMouseOver);
      container.removeEventListener("mouseout", handleMouseOut);
    };
  }, []);

  const handleInput = (e: React.FormEvent<HTMLElement>) => {
    const newText = e.currentTarget.innerText;
    onChange(newText);
  };

  const handleFocus = () => {
    setIsFocused(true);
    if (onFocus) onFocus();
    // When focusing, ensure we show raw text (managed by contentEditable behavior usually,
    // but if we swapped HTML, we might need to reset.
    // Actually, if we use key={isFocused} we can force re-render)
  };

  const handleBlur = () => {
    setIsFocused(false);
  };

  const Tag = tagName as any;

  return (
    <>
      <Tag
        ref={containerRef}
        className={cn(
          "outline-none transition-all min-h-[1.5em]",
          !value && "before:content-[attr(data-placeholder)] before:text-slate-400 before:cursor-text",
          className
        )}
        contentEditable
        suppressContentEditableWarning
        suppressHydrationWarning
        data-placeholder={placeholder}
        onInput={handleInput}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={onKeyDown}
        // Key trick: force re-render when focus changes to swap between raw and highlighted
        // This ensures clean editing state vs highlighted view state
        key={isFocused ? "edit" : "view"}
        // When focused, we rely on defaultValue (initial mount) and manual sync via useEffect
        // to prevent cursor jumping. When not focused, we show highlighted HTML.
        {...(isFocused
          ? { defaultValue: value }
          : { dangerouslySetInnerHTML: { __html: getHighlightedHtml(value) } }
        )}
      />

      {/* Tooltip Portal/Overlay */}
      {hoveredIssue && (
        <div
          ref={tooltipRef}
          className="fixed z-50 bg-white rounded-lg shadow-xl border border-slate-200 p-3 w-64 animate-in fade-in zoom-in-95 duration-200 pointer-events-none"
          style={{
            top: tooltipPosition.y,
            left: tooltipPosition.x,
            transform: "translateX(-50%)"
          }}
        >
          <div className="flex items-start gap-2 mb-1">
            <span className="bg-rose-100 text-rose-700 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide">
              {hoveredIssue.type}
            </span>
          </div>
          <p className="text-xs text-slate-600 mb-2 leading-relaxed">
            {hoveredIssue.explanation}
          </p>
          <div className="flex items-center gap-2 bg-indigo-50 p-2 rounded text-xs font-medium text-indigo-700">
            <span>Suggestion:</span>
            <span className="font-bold">{hoveredIssue.suggestion}</span>
          </div>
        </div>
      )}
    </>
  );
}
