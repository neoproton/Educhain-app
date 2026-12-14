"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Atom,
  BarChart3,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronRight,
  Compass,
  Cpu,
  Flame,
  GraduationCap,
  Hammer,
  Layers,
  LogOut,
  Menu,
  Play,
  Sparkles,
  Sun,
  Moon,
  Swords,
  Target,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { sound } from "@/lib/audio";
import { useEduStore } from "@/store/useEduStore";
import { useCurriculumStore } from "@/store/useCurriculumStore";
import { SUBJECT_METADATA } from "@/data/constants";
import { STAGES_DATA } from "@/data/curriculum";
import { SubjectType } from "@/types/curriculum";
import { supabase } from "@/lib/supabase/client";
import { AnimatedCounter, RevealOnScroll } from "@/components/landing/LandingMotion";
import { FooterInfoTopic, LandingInfoModal } from "@/components/landing/LandingInfoModal";

interface LandingPageProps {
  onEnterApp: () => void;
  onOpenAuth: (mode?: "signin" | "signup") => void;
}

interface CloudStatsState {
  status: "loading" | "ready" | "unavailable";
  registeredStudents: number | null;
  questionsAttempted: number | null;
}

type ShowcaseKey = "dashboard" | "quest" | "mistakes" | "leaderboard";

const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Features", href: "#features" },
  { label: "Subjects", href: "#subjects" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "About Us", href: "#why-educhain" },
];

const SHOWCASE_SCREENS: Array<{
  id: ShowcaseKey;
  label: string;
  routeLabel: string;
  image: string;
  alt: string;
  captionTitle: string;
  caption: string;
}> = [
  {
    id: "dashboard",
    label: "Student Dashboard",
    routeLabel: "educhain / quests",
    image: "/screenshots/dashboard.png",
    alt: "EduChain Student Dashboard showing recommended quest, subject tracks, and chapter stages",
    captionTitle: "Clear Curriculum Roadmap",
    caption: "Recommended next quests, class-level subject tracks, and organized chapter cards in one clean view.",
  },
  {
    id: "quest",
    label: "Chapter Quest Interface",
    routeLabel: "educhain / quest-stage",
    image: "/screenshots/chapter-quest.png",
    alt: "EduChain Chapter Quest timed multiple-choice interface with progress bar and keyboard shortcuts",
    captionTitle: "Focused Timed Quests",
    caption: "20-second countdown, instant Curriculum Insight explanations, answer combos, and [1–4] keyboard shortcuts.",
  },
  {
    id: "mistakes",
    label: "Mistake Forge",
    routeLabel: "educhain / mistake-forge",
    image: "/screenshots/mistake-forge.png",
    alt: "EduChain Mistake Forge interface listing missed questions pending mastery",
    captionTitle: "Active Mistake Recovery",
    caption: "Wrong and timed-out questions are cataloged automatically by subject so you can re-practice until mastered.",
  },
  {
    id: "leaderboard",
    label: "Leaderboard",
    routeLabel: "educhain / leaderboard",
    image: "/screenshots/leaderboard.png",
    alt: "EduChain Global Leaderboard showing Top 3 podium and scholar rankings across XP, Stages, Streaks, and Accuracy",
    captionTitle: "Balanced Scholar Standings",
    caption: "Compare XP, completed stages, study streaks, and accuracy with real-time Supabase synchronization.",
  },
];

const CORE_FEATURES = [
  {
    id: "quests",
    title: "Chapter Quests",
    description: "Subject-wise and chapter-wise academic practice.",
    detail: "Progress stage by stage through SSC & HSSC syllabus topics with immediate explanation feedback.",
    icon: BookOpen,
    accentClass: "text-[#2563EB] dark:text-[#22D3EE] bg-blue-500/10 border-blue-500/25",
    image: "/screenshots/chapter-quest.png",
    imageAlt: "Chapter Quests timed MCQ screen",
  },
  {
    id: "mistakes",
    title: "Mistake Forge",
    description: "Transform incorrect answers into opportunities for targeted revision.",
    detail: "Every missed or timed-out question is saved automatically so you can revisit and master weak spots.",
    icon: Hammer,
    accentClass: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/25",
    image: "/screenshots/mistake-forge.png",
    imageAlt: "Mistake Forge active recall interface",
  },
  {
    id: "leaderboards",
    title: "Live Leaderboards",
    description: "Track performance and encourage healthy academic competition.",
    detail: "Rank across XP, completed stages, daily study streaks, and accuracy with live cloud updates.",
    icon: Trophy,
    accentClass: "text-violet-600 dark:text-violet-400 bg-violet-500/10 border-violet-500/25",
    image: "/screenshots/leaderboard.png",
    imageAlt: "EduChain Global Leaderboard rankings",
  },
  {
    id: "battles",
    title: "Multiplayer Battles",
    description: "Challenge other learners through competitive academic quizzes.",
    detail: "Host 1v1 duels or group party rooms with invite codes, synchronized countdowns, and live scoring.",
    icon: Swords,
    accentClass: "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/25",
    image: "/screenshots/battle-arena.png",
    imageAlt: "EduChain Multiplayer Battle Arena lobby",
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Create your account",
    description: "Sign up in seconds to sync your progress to the cloud, or jump straight into Guest Mode locally.",
    icon: GraduationCap,
  },
  {
    step: "02",
    title: "Select your subject and chapter",
    description: "Choose your enrolled class (Grades 9–12) and navigate structured chapters across core subjects.",
    icon: Layers,
  },
  {
    step: "03",
    title: "Complete interactive quests",
    description: "Answer timed MCQs, earn XP combos, and read immediate Curriculum Insights on every question.",
    icon: Play,
  },
  {
    step: "04",
    title: "Analyse your performance and improve",
    description: "Track subject accuracy in My Progress and turn past errors into mastery inside Mistake Forge.",
    icon: BarChart3,
  },
];

const SUBJECT_CARDS: Array<{
  id: SubjectType;
  title: string;
  subtitle: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeClass: string;
  borderHover: string;
}> = [
  {
    id: "mathematics",
    title: "Mathematics",
    subtitle: "Quantitative & Analytical",
    description: SUBJECT_METADATA.mathematics.description,
    icon: Calculator,
    badgeClass: "bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25",
    borderHover: "hover:border-sky-500/45",
  },
  {
    id: "science",
    title: "Science",
    subtitle: "Physics, Chemistry & Biology",
    description: SUBJECT_METADATA.science.description,
    icon: Atom,
    badgeClass: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
    borderHover: "hover:border-emerald-500/45",
  },
  {
    id: "english",
    title: "English",
    subtitle: "Grammar & Literary Rhetoric",
    description: SUBJECT_METADATA.english.description,
    icon: BookOpen,
    badgeClass: "bg-violet-500/12 text-violet-600 dark:text-violet-400 border-violet-500/25",
    borderHover: "hover:border-violet-500/45",
  },
  {
    id: "computer_science",
    title: "Computer Science",
    subtitle: "Logic, Systems & Coding",
    description: SUBJECT_METADATA.computer_science.description,
    icon: Cpu,
    badgeClass: "bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25",
    borderHover: "hover:border-amber-500/45",
  },
];

const PHILOSOPHY_PILLARS = [
  {
    title: "Curriculum-focused learning",
    description: "Every stage maps directly to structured Grades 9–12 chapters rather than random trivia pools.",
    icon: Compass,
  },
  {
    title: "Active practice",
    description: "Short, timed question sets encourage recall and reasoning, backed by clear explanations after every answer.",
    icon: Target,
  },
  {
    title: "Learning from mistakes",
    description: "Instead of hiding low scores, EduChain automatically organizes wrong answers inside Mistake Forge for revision.",
    icon: Hammer,
  },
  {
    title: "Gamified academic engagement",
    description: "Consistent daily streaks, Scholar ranks, and respectful leaderboards reward steady study habits.",
    icon: Flame,
  },
  {
    title: "Performance tracking",
    description: "Per-subject accuracy breakdowns and complete quiz history help students spot weak chapters early.",
    icon: BarChart3,
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onEnterApp,
  onOpenAuth,
}) => {
  const { settings, toggleTheme, signOut } = useEduStore();
  const customStages = useCurriculumStore((s) => s.customStages);
  const deletedSubjectIds = useCurriculumStore((s) => s.deletedSubjectIds);
  const deletedStageIds = useCurriculumStore((s) => s.deletedStageIds);

  const [hasSession, setHasSession] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeShowcase, setActiveShowcase] = useState<ShowcaseKey>("dashboard");
  const [infoTopic, setInfoTopic] = useState<FooterInfoTopic | null>(null);
  const [currentYear, setCurrentYear] = useState<number>(2026);
  const [cloudStats, setCloudStats] = useState<CloudStatsState>({
    status: "loading",
    registeredStudents: null,
    questionsAttempted: null,
  });

  useEffect(() => {
    const id = requestAnimationFrame(() => setCurrentYear(new Date().getFullYear()));
    return () => cancelAnimationFrame(id);
  }, []);

  const isDark = settings.theme === "dark";

  // Sync scroll state for floating/sticky glass navbar transition
  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 18);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Auth session detection (preserves existing Supabase integration)
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (active) setHasSession(Boolean(session?.user));
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setHasSession(Boolean(session?.user));
    });

    return () => {
      active = false;
      authListener?.subscription.unsubscribe();
    };
  }, []);

  // Fetch genuine platform statistics from Supabase profiles
  useEffect(() => {
    let active = true;

    async function loadGenuineCloudStats() {
      const timeoutPromise = new Promise<{ timedOut: true }>((resolve) =>
        setTimeout(() => resolve({ timedOut: true }), 3500)
      );

      try {
        const queryPromise = supabase
          .from("profiles")
          .select("questions_answered", { count: "exact" })
          .limit(1000);

        const result = await Promise.race([queryPromise, timeoutPromise]);

        if (!active) return;

        if ("timedOut" in result || result.error || !result.data) {
          setCloudStats({
            status: "unavailable",
            registeredStudents: null,
            questionsAttempted: null,
          });
          return;
        }

        const totalAttempted = result.data.reduce(
          (acc, row) => acc + (typeof row.questions_answered === "number" ? row.questions_answered : 0),
          0
        );

        setCloudStats({
          status: "ready",
          registeredStudents: typeof result.count === "number" ? result.count : result.data.length,
          questionsAttempted: totalAttempted,
        });
      } catch {
        if (!active) return;
        setCloudStats({
          status: "unavailable",
          registeredStudents: null,
          questionsAttempted: null,
        });
      }
    }

    void loadGenuineCloudStats();
    return () => {
      active = false;
    };
  }, []);

  // Real curriculum numbers derived directly from built-in + synced stages
  const curriculumTotals = useMemo(() => {
    const deletedSubjects = new Set(deletedSubjectIds || []);
    const deletedStages = new Set((deletedStageIds || []).map(String));
    const customIds = new Set(customStages.map((s) => String(s.id)));

    const stages = [
      ...STAGES_DATA.filter(
        (s) =>
          !customIds.has(String(s.id)) &&
          (!s.subject || !deletedSubjects.has(s.subject)) &&
          !deletedStages.has(String(s.id))
      ),
      ...customStages.filter(
        (s) =>
          (!s.subject || !deletedSubjects.has(s.subject)) &&
          !deletedStages.has(String(s.id))
      ),
    ];

    const totalQuests = stages.length;
    const totalMcqs = stages.reduce(
      (sum, stage) => sum + (Array.isArray(stage.questions) ? stage.questions.length : 0),
      0
    );

    const bySubject: Record<string, { stages: number; mcqs: number }> = {};
    for (const stage of stages) {
      const subKey = stage.subject || "science";
      if (!bySubject[subKey]) bySubject[subKey] = { stages: 0, mcqs: 0 };
      bySubject[subKey].stages += 1;
      bySubject[subKey].mcqs += Array.isArray(stage.questions) ? stage.questions.length : 0;
    }

    return { totalQuests, totalMcqs, bySubject };
  }, [customStages, deletedSubjectIds, deletedStageIds]);

  const activeScreen =
    SHOWCASE_SCREENS.find((s) => s.id === activeShowcase) || SHOWCASE_SCREENS[0];

  const handleLaunch = () => {
    sound.playClick();
    setMobileMenuOpen(false);
    onEnterApp();
  };

  const handleAuth = (mode: "signin" | "signup") => {
    sound.playClick();
    setMobileMenuOpen(false);
    onOpenAuth(mode);
  };

  const handleSignOut = async () => {
    sound.playClick();
    await supabase.auth.signOut();
    signOut();
    setHasSession(false);
  };

  return (
    <div
      id="home"
      className="min-h-screen overflow-x-clip educhain-bg vercel-grid text-slate-900 dark:text-[#F8FAFC] flex flex-col selection:bg-[#2563EB] selection:text-white dark:selection:bg-[#22D3EE] dark:selection:text-[#101827] transition-colors duration-300 relative"
    >
      {/* Atmospheric Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-5xl h-[520px] glow-orb-cyan pointer-events-none -z-10" />
      <div className="absolute top-28 left-6 w-96 h-96 glow-orb-blue pointer-events-none -z-10" />
      <div className="absolute top-[980px] right-6 w-96 h-96 glow-orb-violet pointer-events-none -z-10" />

      {/* =================================================================== */}
      {/* SECTION 01 — PROFESSIONAL NAVIGATION HEADER                        */}
      {/* =================================================================== */}
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-300 ${
          isScrolled ? "pt-2 sm:pt-3 px-2 sm:px-4 lg:px-6" : ""
        }`}
      >
        <div
          className={`mx-auto transition-all duration-300 ${
            isScrolled
              ? "max-w-6xl rounded-2xl liquid-glass-nav"
              : "w-full border-b border-slate-200/80 dark:border-[#223149]/70 bg-white/88 dark:bg-[#101827]/88 backdrop-blur-xl"
          }`}
        >
          {!isScrolled && (
            <div className="h-[2px] w-full bg-gradient-to-r from-[#2563EB] via-[#22D3EE] to-[#A78BFA] opacity-85" />
          )}

          <div className="max-w-6xl mx-auto px-3 sm:px-5 lg:px-6 h-16 flex items-center justify-between gap-3">
            {/* Brand */}
            <a
              href="#home"
              onClick={() => sound.playClick()}
              className="flex items-center gap-2.5 shrink-0 group focus:outline-none"
            >
              <div className="relative w-9 h-9 rounded-xl overflow-hidden border border-[#2563EB]/40 dark:border-[#22D3EE]/40 bg-[#101827] shadow-[0_0_16px_rgba(37,99,235,0.3)] group-hover:scale-105 transition-transform shrink-0">
                <Image
                  src="/logo.png"
                  alt="EduChain Logo"
                  fill
                  sizes="36px"
                  className="object-cover"
                  priority
                />
              </div>
              <div className="flex flex-col">
                <span className="font-heading font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] text-base leading-none">
                  EduChain
                </span>
                <span className="text-[10px] font-mono text-slate-500 dark:text-[#94A3B8] mt-0.5 hidden sm:inline">
                  Learn • Connect • Unlock
                </span>
              </div>
            </a>

            {/* Desktop Anchor Links */}
            <nav
              aria-label="Landing Page Navigation"
              className="hidden lg:flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
            >
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => sound.playClick()}
                  className="px-3 py-1.5 rounded-xl hover:text-[#2563EB] dark:hover:text-[#22D3EE] hover:bg-slate-100/70 dark:hover:bg-[#182438]/70 transition-colors whitespace-nowrap"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  toggleTheme();
                }}
                aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                className="p-2 rounded-xl border border-slate-200 dark:border-[#223149] bg-white/90 dark:bg-[#182438]/90 text-slate-600 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-slate-600" />
                )}
              </button>

              {hasSession ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 px-3 py-1.5 rounded-xl border border-rose-500/20 bg-rose-500/10 hover:bg-rose-500/20 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleAuth("signin")}
                  className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-[#2563EB] dark:hover:text-[#22D3EE] hover:bg-slate-100/70 dark:hover:bg-[#182438] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Sign In
                </button>
              )}

              <button
                type="button"
                onClick={handleLaunch}
                className="btn-educhain-primary px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer whitespace-nowrap"
              >
                <span>{hasSession ? "Continue App" : "Get Started"}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setMobileMenuOpen((prev) => !prev);
                }}
                aria-label="Toggle navigation menu"
                aria-expanded={mobileMenuOpen}
                className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-[#223149] bg-white/90 dark:bg-[#182438]/90 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer Menu */}
          {mobileMenuOpen && (
            <div className="lg:hidden border-t border-slate-200/80 dark:border-[#223149] px-4 py-3 space-y-2 animate-in fade-in duration-150">
              <nav aria-label="Mobile Navigation" className="grid grid-cols-2 gap-1.5">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      sound.playClick();
                      setMobileMenuOpen(false);
                    }}
                    className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#182438] transition-colors"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
              <div className="pt-2 border-t border-slate-200/70 dark:border-[#223149] flex items-center gap-2">
                {hasSession ? (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 border border-rose-500/25 bg-rose-500/10"
                  >
                    Sign Out
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleAuth("signin")}
                    className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold btn-educhain-secondary"
                  >
                    Sign In
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleLaunch}
                  className="flex-1 py-2 px-3 rounded-xl text-xs font-bold btn-educhain-primary"
                >
                  {hasSession ? "Open Dashboard" : "Get Started"}
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1">
        {/* ================================================================= */}
        {/* SECTION 02 — HERO SECTION                                         */}
        {/* ================================================================= */}
        <section className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-14 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Hero Left Column */}
            <div className="lg:col-span-6 text-center lg:text-left flex flex-col items-center lg:items-start">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full liquid-glass text-[11px] sm:text-xs font-mono text-[#2563EB] dark:text-[#22D3EE] mb-5 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-[#22D3EE] animate-pulse shrink-0" />
                <span className="font-semibold">Classes 9–12 • SSC &amp; HSSC Curriculum Mastery</span>
              </div>

              <h1 className="font-heading text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC] leading-[1.08] mb-5">
                Master Your Curriculum.
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-[#2563EB] via-[#22D3EE] to-[#A78BFA] animate-gradient-shift mt-1.5">
                  One Quest at a Time.
                </span>
              </h1>

              <p className="text-sm sm:text-base text-slate-600 dark:text-[#94A3B8] max-w-xl leading-relaxed mb-7">
                Transform the way you learn through interactive chapter quests, intelligent mistake analysis, and competitive academic experiences. Learn, connect, and unlock your potential with EduChain.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 w-full sm:w-auto mb-6">
                <button
                  type="button"
                  onClick={handleLaunch}
                  className="btn-educhain-primary px-7 py-3.5 rounded-2xl text-sm font-bold flex items-center justify-center gap-2.5 shadow-[0_8px_26px_rgba(37,99,235,0.35)] cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>Start Learning Free</span>
                </button>

                <a
                  href="#features"
                  onClick={() => sound.playClick()}
                  className="btn-educhain-secondary px-6 py-3.5 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Explore Features</span>
                  <ChevronRight className="w-4 h-4 text-[#2563EB] dark:text-[#22D3EE] shrink-0" />
                </a>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-[#94A3B8]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>Instant Guest access or Cloud sync</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>Automatic Mistake Forge capture</span>
                </span>
                {!hasSession && (
                  <button
                    type="button"
                    onClick={() => handleAuth("signup")}
                    className="font-semibold text-[#2563EB] dark:text-[#22D3EE] hover:underline cursor-pointer"
                  >
                    Create free account →
                  </button>
                )}
              </div>
            </div>

            {/* Hero Right Column: Real App Preview + Liquid Glass Floating Callouts */}
            <div className="lg:col-span-6 relative">
              <div className="relative rounded-3xl border border-slate-200/90 dark:border-[#263B5B] bg-white dark:bg-[#182438] shadow-2xl overflow-hidden">
                {/* Browser Chrome */}
                <div className="px-4 py-2.5 border-b border-slate-200/80 dark:border-[#263B5B] bg-slate-50/90 dark:bg-[#101827]/90 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400/85" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400/85" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/85" />
                  </div>
                  <div className="px-3 py-0.5 rounded-md bg-white dark:bg-[#182438] border border-slate-200/80 dark:border-[#263B5B] text-[10px] font-mono text-slate-500 dark:text-[#94A3B8]">
                    educhain / learning-map
                  </div>
                  <div className="relative w-5 h-5 rounded-md overflow-hidden border border-[#2563EB]/30 bg-[#101827]">
                    <Image src="/logo.png" alt="EduChain mark" fill sizes="20px" className="object-cover" />
                  </div>
                </div>

                {/* Actual Screenshot */}
                <div className="relative aspect-[16/10] w-full bg-slate-100 dark:bg-[#101827]">
                  <Image
                    src="/screenshots/dashboard.png"
                    alt="EduChain Student Learning Dashboard Preview"
                    fill
                    sizes="(max-width: 1024px) 100vw, 600px"
                    className="object-cover object-top"
                    priority
                  />
                </div>
              </div>

              {/* Liquid Glass Floating Badge Top-Right */}
              <div className="hidden sm:flex items-center gap-2.5 px-3.5 py-2 rounded-2xl liquid-glass absolute -top-11 right-4 shadow-lg animate-float-slow z-10">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Hammer className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-slate-900 dark:text-white leading-tight">
                    Mistake Forge
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-[#94A3B8]">
                    Auto-tracks wrong answers
                  </div>
                </div>
              </div>

              {/* Liquid Glass Floating Badge Bottom-Left */}
              <div className="hidden sm:flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl liquid-glass absolute -bottom-4 -left-3 shadow-lg">
                <div className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <Swords className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-slate-900 dark:text-white leading-tight">
                    Live Arena Mode
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-[#94A3B8]">
                    1v1 &amp; Party quiz rooms
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* SECTION 03 — PLATFORM STATISTICS ("EduChain in Numbers")          */}
        {/* ================================================================= */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <RevealOnScroll>
            <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB] dark:text-[#22D3EE] mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Verified Platform Metrics</span>
              </div>
              <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                EduChain in Numbers
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#94A3B8] mt-2">
                Live counts pulled directly from our active curriculum catalog and connected Supabase profiles.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {/* 1. Total Practice MCQs */}
              <div className="p-6 rounded-3xl liquid-glass card-lift">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                    Total Practice MCQs
                  </span>
                  <span className="p-2 rounded-xl bg-blue-500/10 text-[#2563EB] dark:text-[#22D3EE] border border-blue-500/20">
                    <Layers className="w-4 h-4" />
                  </span>
                </div>
                <div className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  <AnimatedCounter value={curriculumTotals.totalMcqs} />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] mt-1.5">
                  Across published Grades 9–12 stages
                </p>
              </div>

              {/* 2. Registered Students */}
              <div className="p-6 rounded-3xl liquid-glass card-lift">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                    Registered Students
                  </span>
                  <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    <Users className="w-4 h-4" />
                  </span>
                </div>
                <div className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {cloudStats.status === "ready" && cloudStats.registeredStudents !== null ? (
                    <AnimatedCounter value={cloudStats.registeredStudents} />
                  ) : cloudStats.status === "loading" ? (
                    <span className="text-slate-400 text-2xl">Loading...</span>
                  ) : (
                    <span className="text-slate-500 dark:text-slate-400">—</span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] mt-1.5">
                  {cloudStats.status === "ready"
                    ? "Total created accounts (distinct from active daily learners)"
                    : "Live database unavailable offline"}
                </p>
              </div>

              {/* 3. Published Chapter Quests */}
              <div className="p-6 rounded-3xl liquid-glass card-lift">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                    Published Chapter Quests
                  </span>
                  <span className="p-2 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20">
                    <BookOpen className="w-4 h-4" />
                  </span>
                </div>
                <div className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  <AnimatedCounter value={curriculumTotals.totalQuests} />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] mt-1.5">
                  Structured syllabus stages ready to play
                </p>
              </div>

              {/* 4. Questions Attempted */}
              <div className="p-6 rounded-3xl liquid-glass card-lift">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                    Questions Attempted
                  </span>
                  <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                    <Target className="w-4 h-4" />
                  </span>
                </div>
                <div className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {cloudStats.status === "ready" && cloudStats.questionsAttempted !== null ? (
                    <AnimatedCounter value={cloudStats.questionsAttempted} />
                  ) : cloudStats.status === "loading" ? (
                    <span className="text-slate-400 text-2xl">Loading...</span>
                  ) : (
                    <span className="text-slate-500 dark:text-slate-400">—</span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] mt-1.5">
                  {cloudStats.status === "ready"
                    ? "Recorded across registered student profiles"
                    : "Live database unavailable offline"}
                </p>
              </div>
            </div>
          </RevealOnScroll>
        </section>

        {/* ================================================================= */}
        {/* SECTION 04 — CORE FEATURES                                        */}
        {/* ================================================================= */}
        <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 scroll-mt-20">
          <RevealOnScroll>
            <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB] dark:text-[#22D3EE] mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Core Platform Capabilities</span>
              </div>
              <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Built for Focus, Recall, and Friendly Competition
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#94A3B8] mt-2.5">
                Four integrated tools designed to guide students from first concept check to genuine chapter mastery.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {CORE_FEATURES.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <RevealOnScroll key={feature.id} delayMs={index * 70}>
                    <div className="h-full p-6 rounded-3xl border border-slate-200/90 dark:border-[#263B5B] bg-white dark:bg-[#182438] shadow-sm hover:border-[#2563EB]/40 dark:hover:border-[#22D3EE]/40 transition-all card-lift flex flex-col justify-between gap-5">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${feature.accentClass}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#101827] text-slate-500 dark:text-[#94A3B8] border border-slate-200 dark:border-[#263B5B] font-bold">
                            Module 0{index + 1}
                          </span>
                        </div>

                        <div>
                          <h3 className="font-heading text-xl font-extrabold text-slate-900 dark:text-white">
                            {feature.title}
                          </h3>
                          <p className="text-sm font-medium text-[#2563EB] dark:text-[#22D3EE] mt-0.5">
                            {feature.description}
                          </p>
                          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#94A3B8] mt-2 leading-relaxed">
                            {feature.detail}
                          </p>
                        </div>
                      </div>

                      <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden border border-slate-200/80 dark:border-[#263B5B] bg-slate-50 dark:bg-[#101827]">
                        <Image
                          src={feature.image}
                          alt={feature.imageAlt}
                          fill
                          sizes="(max-width: 768px) 100vw, 540px"
                          className="object-cover object-top"
                        />
                      </div>
                    </div>
                  </RevealOnScroll>
                );
              })}
            </div>
          </RevealOnScroll>
        </section>

        {/* ================================================================= */}
        {/* SECTION 05 — PRODUCT SHOWCASE ("Experience a Smarter Way to Learn") */}
        {/* ================================================================= */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <RevealOnScroll>
            <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB] dark:text-[#22D3EE] mb-2">
                <Compass className="w-3.5 h-3.5" />
                <span>Inside the Workspace</span>
              </div>
              <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Experience a Smarter Way to Learn
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#94A3B8] mt-2.5">
                Explore the actual EduChain interfaces used by students every day — from syllabus navigation to error recovery.
              </p>
            </div>

            {/* Interactive Tab Switcher */}
            <div
              role="tablist"
              aria-label="EduChain application views"
              className="flex flex-wrap items-center justify-center gap-2 mb-6"
            >
              {SHOWCASE_SCREENS.map((screen) => {
                const isActive = screen.id === activeShowcase;
                return (
                  <button
                    key={screen.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      sound.playClick();
                      setActiveShowcase(screen.id);
                    }}
                    className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? "btn-educhain-primary shadow-md"
                        : "liquid-glass text-slate-700 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {screen.label}
                  </button>
                );
              })}
            </div>

            {/* Browser Mockup Frame */}
            <div className="rounded-3xl border border-slate-200/90 dark:border-[#263B5B] bg-white dark:bg-[#182438] shadow-2xl overflow-hidden">
              <div className="px-4 sm:px-5 py-3 border-b border-slate-200/80 dark:border-[#263B5B] bg-slate-50/90 dark:bg-[#101827]/95 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-rose-400/85" />
                    <span className="w-3 h-3 rounded-full bg-amber-400/85" />
                    <span className="w-3 h-3 rounded-full bg-emerald-400/85" />
                  </div>
                  <span className="ml-2 px-3 py-1 rounded-lg bg-white dark:bg-[#182438] border border-slate-200 dark:border-[#263B5B] text-[11px] font-mono text-slate-500 dark:text-[#94A3B8]">
                    {activeScreen.routeLabel}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleLaunch}
                  className="text-xs font-bold text-[#2563EB] dark:text-[#22D3EE] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Try It Live</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="relative aspect-[16/10] w-full bg-slate-100 dark:bg-[#101827]">
                <Image
                  src={activeScreen.image}
                  alt={activeScreen.alt}
                  fill
                  sizes="(max-width: 1200px) 100vw, 1120px"
                  className="object-cover object-top"
                />
              </div>

              <div className="px-5 py-4 border-t border-slate-200/80 dark:border-[#263B5B] bg-slate-50/80 dark:bg-[#101827]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-heading text-sm font-extrabold text-slate-900 dark:text-white">
                    {activeScreen.captionTitle}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-[#94A3B8]">
                    {activeScreen.caption}
                  </p>
                </div>
                <span className="text-[11px] font-mono text-slate-400 shrink-0">
                  Real application view
                </span>
              </div>
            </div>
          </RevealOnScroll>
        </section>

        {/* ================================================================= */}
        {/* SECTION 06 — HOW IT WORKS                                         */}
        {/* ================================================================= */}
        <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 scroll-mt-20">
          <RevealOnScroll>
            <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB] dark:text-[#22D3EE] mb-2">
                <Layers className="w-3.5 h-3.5" />
                <span>Simple 4-Step Flow</span>
              </div>
              <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                How EduChain Works
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#94A3B8] mt-2.5">
                Start practicing right away with a straightforward workflow built around daily study clarity.
              </p>
            </div>

            <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {HOW_IT_WORKS_STEPS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <RevealOnScroll key={item.step} delayMs={idx * 75}>
                    <div className="h-full p-6 rounded-3xl liquid-glass card-lift flex flex-col">
                      <div className="flex items-center justify-between mb-4">
                        <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#22D3EE] text-white font-mono text-sm font-extrabold flex items-center justify-center shadow-md">
                          {item.step}
                        </span>
                        <Icon className="w-5 h-5 text-slate-400 dark:text-[#94A3B8]" />
                      </div>
                      <h3 className="font-heading text-base font-extrabold text-slate-900 dark:text-white mb-2">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-[#94A3B8] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </RevealOnScroll>
                );
              })}
            </div>
          </RevealOnScroll>
        </section>

        {/* ================================================================= */}
        {/* SECTION 07 — SUBJECTS                                             */}
        {/* ================================================================= */}
        <section id="subjects" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 scroll-mt-20">
          <RevealOnScroll>
            <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB] dark:text-[#22D3EE] mb-2">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Supported Academic Tracks</span>
              </div>
              <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Four Core Curriculum Subjects
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#94A3B8] mt-2.5">
                Structured stages across Grades 9–12, with expandable chapters and custom topics manageable in Admin Studio.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {SUBJECT_CARDS.map((sub, idx) => {
                const Icon = sub.icon;
                const counts = curriculumTotals.bySubject[sub.id] || { stages: 0, mcqs: 0 };
                return (
                  <RevealOnScroll key={sub.id} delayMs={idx * 70}>
                    <div
                      className={`h-full p-6 rounded-3xl border border-slate-200/90 dark:border-[#263B5B] bg-white dark:bg-[#182438] shadow-sm transition-all card-lift flex flex-col justify-between ${sub.borderHover}`}
                    >
                      <div>
                        <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center mb-4 ${sub.badgeClass}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-[#94A3B8] font-semibold">
                          {sub.subtitle}
                        </div>
                        <h3 className="font-heading text-lg font-extrabold text-slate-900 dark:text-white mt-0.5 mb-2">
                          {sub.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-[#94A3B8] leading-relaxed">
                          {sub.description}
                        </p>
                      </div>

                      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-[#263B5B] flex items-center justify-between text-[11px] font-mono">
                        <span className="text-slate-600 dark:text-[#94A3B8] font-bold">
                          {counts.stages} Stages • {counts.mcqs} MCQs
                        </span>
                        <button
                          type="button"
                          onClick={handleLaunch}
                          className="text-[#2563EB] dark:text-[#22D3EE] font-bold hover:underline cursor-pointer"
                        >
                          Practice →
                        </button>
                      </div>
                    </div>
                  </RevealOnScroll>
                );
              })}
            </div>
          </RevealOnScroll>
        </section>

        {/* ================================================================= */}
        {/* SECTION 08 — WHY EDUCHAIN?                                        */}
        {/* ================================================================= */}
        <section id="why-educhain" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 scroll-mt-20">
          <RevealOnScroll>
            <div className="rounded-3xl border border-slate-200/90 dark:border-[#263B5B] bg-white/95 dark:bg-[#182438]/95 p-6 sm:p-10 shadow-xl">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-5 space-y-4">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB] dark:text-[#22D3EE]">
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>Our Educational Philosophy</span>
                  </div>
                  <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
                    Why EduChain?
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-[#94A3B8] leading-relaxed">
                    Good study platforms respect a student&apos;s time. Rather than relying on empty badges or disconnected quizzes, EduChain connects daily syllabus chapters with deliberate mistake recovery and clear progress visibility.
                  </p>
                  <div className="pt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setInfoTopic("mission");
                      }}
                      className="btn-educhain-secondary px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Read Our Mission
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setInfoTopic("vision");
                      }}
                      className="btn-educhain-secondary px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Our Vision
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {PHILOSOPHY_PILLARS.map((pillar, idx) => {
                    const Icon = pillar.icon;
                    return (
                      <div
                        key={pillar.title}
                        className={`p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-[#263B5B] bg-slate-50/75 dark:bg-[#101827]/70 ${
                          idx === PHILOSOPHY_PILLARS.length - 1 ? "sm:col-span-2" : ""
                        }`}
                      >
                        <div className="flex items-center gap-2.5 mb-1.5">
                          <span className="p-1.5 rounded-lg bg-blue-500/10 dark:bg-cyan-500/15 text-[#2563EB] dark:text-[#22D3EE]">
                            <Icon className="w-4 h-4" />
                          </span>
                          <h3 className="font-heading text-sm font-extrabold text-slate-900 dark:text-white">
                            {pillar.title}
                          </h3>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-[#94A3B8] leading-relaxed">
                          {pillar.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </section>

        {/* ================================================================= */}
        {/* SECTION 09 — FINAL CALL TO ACTION                                 */}
        {/* ================================================================= */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 pb-20">
          <RevealOnScroll>
            <div className="relative overflow-hidden rounded-3xl border border-[#2563EB]/25 dark:border-[#22D3EE]/30 bg-gradient-to-br from-[#101827] via-[#182438] to-[#0f2447] text-white p-8 sm:p-14 text-center shadow-2xl">
              <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#2563EB]/25 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-[#22D3EE]/20 blur-3xl pointer-events-none" />

              <div className="relative z-10 max-w-2xl mx-auto space-y-5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-mono text-[#22D3EE] backdrop-blur-md">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ready When You Are</span>
                </div>

                <h2 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                  Your Learning Journey Starts Here.
                </h2>

                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl mx-auto">
                  Take control of your learning, strengthen your understanding, and unlock new possibilities with EduChain.
                </p>

                <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleLaunch}
                    className="w-full sm:w-auto btn-educhain-primary px-8 py-3.5 rounded-2xl text-sm font-bold inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Start Learning Free</span>
                  </button>
                  {!hasSession && (
                    <button
                      type="button"
                      onClick={() => handleAuth("signup")}
                      className="w-full sm:w-auto px-7 py-3.5 rounded-2xl text-sm font-semibold border border-white/20 bg-white/10 hover:bg-white/15 text-white transition-all cursor-pointer"
                    >
                      Create Free Account
                    </button>
                  )}
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </section>
      </main>

      {/* =================================================================== */}
      {/* SECTION 10 — PROFESSIONAL FOOTER                                    */}
      {/* =================================================================== */}
      <footer className="border-t border-slate-200/80 dark:border-[#223149] bg-white/85 dark:bg-[#101827]/95 backdrop-blur-md text-slate-600 dark:text-[#94A3B8]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-2 md:grid-cols-6 gap-8 pb-10 border-b border-slate-200/80 dark:border-[#223149]">
            {/* Brand Column */}
            <div className="col-span-2 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="relative w-8 h-8 rounded-xl overflow-hidden border border-[#2563EB]/30 bg-[#101827] shrink-0">
                  <Image src="/logo.png" alt="EduChain Logo" fill sizes="32px" className="object-cover" />
                </div>
                <div>
                  <div className="font-heading font-extrabold text-base text-slate-900 dark:text-white leading-none">
                    EduChain
                  </div>
                  <div className="text-[11px] font-mono text-[#2563EB] dark:text-[#22D3EE] mt-0.5">
                    Learn. Connect. Unlock.
                  </div>
                </div>
              </div>
              <p className="text-xs leading-relaxed max-w-xs">
                Interactive chapter quests, targeted mistake recovery, live leaderboards, and multiplayer quiz battles for Grades 9–12.
              </p>
              <div className="pt-1 flex items-center gap-3 text-xs font-mono">
                <Link
                  href="https://github.com/neoproton/Educhain-app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#2563EB] dark:hover:text-[#22D3EE] transition-colors font-semibold"
                >
                  GitHub Repository ↗
                </Link>
              </div>
            </div>

            {/* Column 1: EduChain */}
            <div className="space-y-3">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                EduChain
              </h3>
              <ul className="space-y-2 text-xs">
                <li>
                  <a href="#why-educhain" className="hover:text-[#2563EB] dark:hover:text-[#22D3EE] transition-colors">
                    About Us
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setInfoTopic("mission");
                    }}
                    className="hover:text-[#2563EB] dark:hover:text-[#22D3EE] transition-colors cursor-pointer"
                  >
                    Our Mission
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setInfoTopic("vision");
                    }}
                    className="hover:text-[#2563EB] dark:hover:text-[#22D3EE] transition-colors cursor-pointer"
                  >
                    Our Vision
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 2: Platform */}
            <div className="space-y-3">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Platform
              </h3>
              <ul className="space-y-2 text-xs">
                <li>
                  <a href="#features" className="hover:text-[#2563EB] dark:hover:text-[#22D3EE] transition-colors">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#subjects" className="hover:text-[#2563EB] dark:hover:text-[#22D3EE] transition-colors">
                    Subjects
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-[#2563EB] dark:hover:text-[#22D3EE] transition-colors">
                    How It Works
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 3: Resources */}
            <div className="space-y-3">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Resources
              </h3>
              <ul className="space-y-2 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setInfoTopic("help");
                    }}
                    className="hover:text-[#2563EB] dark:hover:text-[#22D3EE] transition-colors cursor-pointer"
                  >
                    Help Centre
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setInfoTopic("faq");
                    }}
                    className="hover:text-[#2563EB] dark:hover:text-[#22D3EE] transition-colors cursor-pointer"
                  >
                    FAQs
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setInfoTopic("contact");
                    }}
                    className="hover:text-[#2563EB] dark:hover:text-[#22D3EE] transition-colors cursor-pointer"
                  >
                    Contact Us
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 4: Legal */}
            <div className="space-y-3">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Legal
              </h3>
              <ul className="space-y-2 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setInfoTopic("privacy");
                    }}
                    className="hover:text-[#2563EB] dark:hover:text-[#22D3EE] transition-colors cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setInfoTopic("terms");
                    }}
                    className="hover:text-[#2563EB] dark:hover:text-[#22D3EE] transition-colors cursor-pointer"
                  >
                    Terms of Service
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono">
            <span>© {currentYear} EduChain. All rights reserved.</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={handleLaunch}
                className="hover:text-[#2563EB] dark:hover:text-[#22D3EE] transition-colors font-semibold cursor-pointer"
              >
                Launch Workspace
              </button>
              <Link
                href="/battle"
                className="hover:text-[#2563EB] dark:hover:text-[#22D3EE] transition-colors font-semibold"
              >
                Multiplayer Arena
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <LandingInfoModal topic={infoTopic} onClose={() => setInfoTopic(null)} />
    </div>
  );
};
