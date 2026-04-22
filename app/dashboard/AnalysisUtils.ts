export interface Issue {
  index: number;
  length: number;
  text: string;
  type: string;
  explanation: string;
  suggestion: string;
}

interface Rule {
  pattern: RegExp;
  type: string;
  explanation: string;
  suggestion: string;
}

const RULES: Rule[] = [
  // ── Weak action verbs ─────────────────────────────────────────────────────
  {
    pattern: /\bhelped\b/g,
    type: "Weak Verb",
    explanation: "Too vague. Specify your exact contribution.",
    suggestion: "facilitated, supported, enabled, assisted",
  },
  {
    pattern: /\bworked on\b/g,
    type: "Weak Verb",
    explanation: "'Worked on' lacks impact. Use a direct action verb.",
    suggestion: "developed, built, designed, implemented",
  },
  {
    pattern: /\bdealt with\b/g,
    type: "Weak Verb",
    explanation: "Vague. Describe what you specifically did.",
    suggestion: "resolved, managed, handled, addressed",
  },
  {
    pattern: /\btalked to\b/g,
    type: "Weak Verb",
    explanation: "Too informal. Use a professional equivalent.",
    suggestion: "consulted, liaised with, communicated with, collaborated with",
  },
  {
    pattern: /\bwas involved in\b/g,
    type: "Weak Verb",
    explanation: "Passive and vague. State your direct role.",
    suggestion: "contributed to, led, participated in, drove",
  },
  {
    pattern: /\bwas part of\b/g,
    type: "Weak Verb",
    explanation: "Unclear ownership. State what you specifically did.",
    suggestion: "contributed to, collaborated on, supported",
  },
  {
    pattern: /\bwas responsible for\b/g,
    type: "Redundant Phrase",
    explanation: "Remove this phrase and lead with the action verb directly.",
    suggestion: "led, managed, owned, directed",
  },
  {
    pattern: /\bresponsible for\b/g,
    type: "Redundant Phrase",
    explanation: "Lead with an action verb instead.",
    suggestion: "managed, led, owned, directed",
  },
  {
    pattern: /\bduties included\b/g,
    type: "Redundant Phrase",
    explanation: "Skip the preamble — list your achievements directly.",
    suggestion: "Start with an action verb: 'Developed…', 'Led…'",
  },
  {
    pattern: /\bin charge of\b/g,
    type: "Redundant Phrase",
    explanation: "Passive framing. Use an active action verb.",
    suggestion: "managed, led, directed, oversaw",
  },
  {
    pattern: /\btasked with\b/g,
    type: "Redundant Phrase",
    explanation: "Passive. Remove and lead directly with the action.",
    suggestion: "Start with the action: 'Built…', 'Designed…'",
  },

  // ── Passive voice indicators ───────────────────────────────────────────────
  {
    pattern: /\bwas (built|designed|developed|created|implemented|delivered|completed|managed|led|handled)\b/g,
    type: "Passive Voice",
    explanation: "Passive voice weakens your impact. Use active voice.",
    suggestion: "built, designed, developed, created (remove 'was')",
  },
  {
    pattern: /\bwere (built|designed|developed|created|implemented|delivered|completed|managed|led|handled)\b/g,
    type: "Passive Voice",
    explanation: "Passive voice weakens your impact. Use active voice.",
    suggestion: "built, designed, developed, created (remove 'were')",
  },

  // ── CV clichés ─────────────────────────────────────────────────────────────
  {
    pattern: /\bteam player\b/g,
    type: "Cliché",
    explanation: "Overused and tells recruiters nothing. Show collaboration with specifics.",
    suggestion: "collaborated across teams, partnered with X to deliver Y",
  },
  {
    pattern: /\bhard[- ]?worker\b/g,
    type: "Cliché",
    explanation: "Every candidate claims this. Show results instead.",
    suggestion: "results-driven, delivered X on tight deadlines",
  },
  {
    pattern: /\bgo-getter\b/g,
    type: "Cliché",
    explanation: "Buzzword with no substance. Replace with a specific achievement.",
    suggestion: "proactively initiated, independently drove",
  },
  {
    pattern: /\bthink outside the box\b/g,
    type: "Cliché",
    explanation: "Overused. Show the innovative thing you actually did.",
    suggestion: "pioneered, devised a novel approach, introduced",
  },
  {
    pattern: /\bpassionate about\b/g,
    type: "Cliché",
    explanation: "Weak opener. Demonstrate passion through achievements instead.",
    suggestion: "focused on, specialised in, led initiatives in",
  },
  {
    pattern: /\bdetail[- ]?oriented\b/g,
    type: "Cliché",
    explanation: "Show it, don't say it. Give an example of your precision.",
    suggestion: "reduced errors by X%, maintained 100% accuracy over…",
  },
  {
    pattern: /\bfast learner\b/g,
    type: "Cliché",
    explanation: "Vague claim. Show how quickly you ramped up with specifics.",
    suggestion: "onboarded in X weeks, independently delivered Y within Z",
  },
  {
    pattern: /\bexcellent communication skills\b/g,
    type: "Cliché",
    explanation: "Show it with context, not a claim.",
    suggestion: "presented to 50+ stakeholders, authored documentation for…",
  },
  {
    pattern: /\bself-starter\b/g,
    type: "Cliché",
    explanation: "Overused buzzword. Show initiative with a concrete example.",
    suggestion: "independently initiated, proactively launched, spearheaded",
  },
  {
    pattern: /\bsynergy\b/g,
    type: "Cliché",
    explanation: "Corporate jargon. Use plain language.",
    suggestion: "collaboration, joint effort, combined result",
  },

  // ── Vague language ─────────────────────────────────────────────────────────
  {
    pattern: /\bvarious\b/g,
    type: "Vague",
    explanation: "Quantify or specify. Recruiters want concrete details.",
    suggestion: "Replace with the actual number or list them",
  },
  {
    pattern: /\ba lot of\b/g,
    type: "Vague",
    explanation: "Use a specific number or percentage.",
    suggestion: "X%, N clients, significantly (by X%)",
  },
  {
    pattern: /\bsome\b/g,
    type: "Vague",
    explanation: "How many? Specificity strengthens your CV.",
    suggestion: "specify the number or use 'several' sparingly",
  },
  {
    pattern: /\bsignificantly improved\b/g,
    type: "Vague",
    explanation: "How much? Always quantify improvements.",
    suggestion: "improved by 30%, reduced from X to Y",
  },
  {
    pattern: /\bimproved efficiency\b/g,
    type: "Vague",
    explanation: "By how much? Add a metric.",
    suggestion: "improved efficiency by 25%, cut processing time from X to Y",
  },
];

export function analyzeText(text: string): Issue[] {
  if (!text || text.trim().length === 0) return [];

  const issues: Issue[] = [];
  // Track covered character positions to avoid overlapping highlights
  const covered = new Set<number>();

  for (const rule of RULES) {
    // Clone the regex with global + case-insensitive flags
    const pattern = new RegExp(rule.pattern.source, "gi");
    let match: RegExpExecArray | null;

    while ((match = pattern.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;

      // Skip if any character in this range is already covered
      let overlaps = false;
      for (let i = start; i < end; i++) {
        if (covered.has(i)) { overlaps = true; break; }
      }
      if (overlaps) continue;

      for (let i = start; i < end; i++) covered.add(i);

      issues.push({
        index: start,
        length: match[0].length,
        text: match[0],
        type: rule.type,
        explanation: rule.explanation,
        suggestion: rule.suggestion,
      });
    }
  }

  return issues.sort((a, b) => a.index - b.index);
}
