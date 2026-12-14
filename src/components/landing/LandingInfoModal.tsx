"use client";

import React, { useEffect } from "react";
import { X, Compass, Target, HelpCircle, MessageSquare, Shield, FileText } from "lucide-react";
import { useBodyScrollLock } from "@/lib/useBodyScrollLock";
import { sound } from "@/lib/audio";

export type FooterInfoTopic =
  | "mission"
  | "vision"
  | "help"
  | "faq"
  | "contact"
  | "privacy"
  | "terms";

interface TopicContent {
  title: string;
  eyebrow: string;
  icon: React.ComponentType<{ className?: string }>;
  paragraphs: string[];
  bullets?: Array<{ label: string; detail: string }>;
}

const TOPIC_MAP: Record<FooterInfoTopic, TopicContent> = {
  mission: {
    title: "Our Mission",
    eyebrow: "About EduChain",
    icon: Target,
    paragraphs: [
      "EduChain's mission is to turn passive memorization into structured, active curriculum mastery for Class 9–12 students.",
      "Instead of showing a score and discarding missed questions, EduChain maps every chapter into interactive quests, captures mistakes automatically for targeted review, and fosters healthy peer motivation.",
    ],
    bullets: [
      { label: "Structured Chapters", detail: "Organized quests for SSC (Classes 9–10) and HSSC (Classes 11–12) tracks." },
      { label: "Error Recovery", detail: "Every wrong or timed-out answer enters the Mistake Forge until mastered." },
      { label: "Accessible Anywhere", detail: "Works offline in Guest Mode and syncs to Supabase when signed in." },
    ],
  },
  vision: {
    title: "Our Vision",
    eyebrow: "About EduChain",
    icon: Compass,
    paragraphs: [
      "We envision classrooms and self-study routines where every student has clear visibility into what they understand, where they struggle, and how to improve step by step.",
      "By combining structured school syllabi with fair academic competition and approachable design, EduChain aims to make consistent practice rewarding rather than tedious.",
    ],
  },
  help: {
    title: "Help Centre",
    eyebrow: "Resources",
    icon: HelpCircle,
    paragraphs: [
      "Getting started with EduChain takes less than a minute — no credit card or complicated setup required.",
    ],
    bullets: [
      { label: "Start Practicing Immediately", detail: "Click 'Start Learning Free' to enter in Guest Mode, or create an account to save progress across devices." },
      { label: "Select Class & Subject", detail: "Open your Profile settings anytime to switch between Grade 9, 10, 11, or 12, then pick Mathematics, Science, English, or Computer Science." },
      { label: "Mistake Forge Recovery", detail: "Visit My Progress → Review Errors to re-attempt any missed or timed-out questions." },
      { label: "Multiplayer Battles", detail: "Navigate to /battle from the main app header to host a public/private room or join using a 6-character code." },
    ],
  },
  faq: {
    title: "Frequently Asked Questions",
    eyebrow: "Resources",
    icon: HelpCircle,
    paragraphs: ["Quick answers to common questions about how EduChain works:"],
    bullets: [
      { label: "Do I need an account to practice?", detail: "No. Guest Mode works right away using local browser storage. Creating an account lets you sync progress to the cloud and appear on live leaderboards." },
      { label: "How do I unlock stages?", detail: "Score 70% or higher on a stage quest to conquer it and earn full XP, or practice any unlocked chapter track freely." },
      { label: "What happens when I get a question wrong?", detail: "You receive an instant Curriculum Insight explanation, and the question is automatically saved to Mistake Forge for later practice." },
      { label: "Which subjects are currently supported?", detail: "Mathematics, Science (Natural Sciences), English, and Computer Science across Classes 9–12." },
    ],
  },
  contact: {
    title: "Contact & School Inquiries",
    eyebrow: "Resources",
    icon: MessageSquare,
    paragraphs: [
      "EduChain is actively maintained as an open curriculum mastery & classroom quiz platform.",
      "For bug reports, curriculum feedback, or organizing live school quiz competitions, reach out via the project repository or your school coordinator.",
    ],
    bullets: [
      { label: "Source Repository", detail: "github.com/neoproton/Educhain-app (Issues & Contributions)" },
      { label: "Educator Access", detail: "Authorized teachers can upload custom MCQs via CSV in the Admin Studio (/admin)." },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    eyebrow: "Legal",
    icon: Shield,
    paragraphs: [
      "EduChain respects student privacy and collects only what is required to run quizzes, leaderboards, and cloud progress sync.",
    ],
    bullets: [
      { label: "Guest Mode Data", detail: "Guest progress, theme preferences, and Mistake Forge entries remain locally in your browser's localStorage." },
      { label: "Registered Accounts", detail: "When you sign up, your chosen display name, avatar insignia, class level, and quiz statistics are stored in Supabase PostgreSQL." },
      { label: "Public Leaderboards", detail: "Registered student display names, avatars, XP, and quiz accuracy appear on the in-app leaderboard. Email addresses are never displayed publicly." },
    ],
  },
  terms: {
    title: "Terms of Service",
    eyebrow: "Legal",
    icon: FileText,
    paragraphs: [
      "EduChain is an educational practice and academic competition platform provided for students and educators.",
    ],
    bullets: [
      { label: "Fair Academic Play", detail: "Students agree to use appropriate display names and participate fairly in multiplayer duels and leaderboards." },
      { label: "Educational Content", detail: "Practice MCQs and explanations are provided to supplement classroom learning and syllabus preparation." },
      { label: "Data Portability", detail: "Students can export or import a JSON backup of their progress anytime inside the My Progress hub." },
    ],
  },
};

interface LandingInfoModalProps {
  topic: FooterInfoTopic | null;
  onClose: () => void;
}

export const LandingInfoModal: React.FC<LandingInfoModalProps> = ({ topic, onClose }) => {
  useBodyScrollLock(Boolean(topic));

  useEffect(() => {
    if (!topic) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [topic, onClose]);

  if (!topic) return null;

  const data = TOPIC_MAP[topic];
  const Icon = data.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="landing-info-modal-title"
      onClick={() => {
        sound.playClick();
        onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-[#263B5B] bg-white dark:bg-[#182438] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-[2px] w-full bg-gradient-to-r from-[#2563EB] via-[#22D3EE] to-[#A78BFA]" />

        <div className="px-6 py-4 border-b border-slate-100 dark:border-[#263B5B] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 dark:bg-cyan-500/15 border border-blue-500/20 dark:border-cyan-400/25 text-[#2563EB] dark:text-[#22D3EE] flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-[#94A3B8] font-bold">
                {data.eyebrow}
              </div>
              <h3
                id="landing-info-modal-title"
                className="font-heading text-base font-extrabold text-slate-900 dark:text-white truncate"
              >
                {data.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-label="Close dialog"
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#223149] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="modal-scroll-area px-6 py-5 space-y-4 text-sm text-slate-600 dark:text-[#94A3B8] leading-relaxed">
          {data.paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}

          {data.bullets && (
            <div className="space-y-2.5 pt-1">
              {data.bullets.map((item) => (
                <div
                  key={item.label}
                  className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-[#263B5B] bg-slate-50/70 dark:bg-[#101827]/70"
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-white mb-0.5">
                    {item.label}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-[#94A3B8] leading-relaxed">
                    {item.detail}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-slate-100 dark:border-[#263B5B] flex justify-end">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="px-5 py-2 rounded-xl text-xs font-bold btn-educhain-primary cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
