"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileSpreadsheet,
  Layers,
  Sparkles,
  Upload,
} from "lucide-react";
import { GradeType, Question, Stage, SubjectType } from "@/types/curriculum";
import { CloudActionResult, CustomSubject } from "@/store/useCurriculumStore";
import { SchoolClass } from "@/types/curriculum";
import { SleekIcon } from "@/components/SleekIcon";
import { sound } from "@/lib/audio";

type DifficultyLevel = "Easy" | "Medium" | "Hard";

interface ParsedBulkQuestion {
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

interface ParsedBulkStage {
  key: string;
  chapterNo: number;
  stageNo: number;
  topic: string;
  title: string;
  difficulty: DifficultyLevel;
  xpReward: number;
  questions: ParsedBulkQuestion[];
}

interface BulkCsvStudioProps {
  allClasses: SchoolClass[];
  allSubjects: CustomSubject[];
  existingStages: Stage[];
  defaultGrade: string;
  defaultSubjectId: string;
  addStage: (stage: Stage) => Promise<CloudActionResult>;
  setChapterNumber: (
    subjectId: string,
    grade: string,
    chapterName: string,
    num: number
  ) => Promise<CloudActionResult>;
  onNotify: (message: string, type?: "success" | "error") => void;
  onJumpToTab: (tab: "csv" | "manage" | "classes" | "subjects") => void;
}

/** Parses RFC-4180 CSV text into rows while respecting quoted commas and escaped quotes. */
function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}

function extractNumber(raw: string, fallback: number): number {
  const match = raw.match(/\d+/);
  if (!match) return fallback;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function resolveCorrectIndex(
  ansRaw: string,
  optA: string,
  optB: string,
  optC: string,
  optD: string
): number {
  const clean = ansRaw.trim().toUpperCase();
  if (clean === "A" || clean === "1" || clean === "OPTION_A" || clean === optA.trim().toUpperCase()) return 0;
  if (clean === "B" || clean === "2" || clean === "OPTION_B" || clean === optB.trim().toUpperCase()) return 1;
  if (clean === "C" || clean === "3" || clean === "OPTION_C" || clean === optC.trim().toUpperCase()) return 2;
  if (clean === "D" || clean === "4" || clean === "OPTION_D" || clean === optD.trim().toUpperCase()) return 3;
  return 0;
}

export const BulkCsvStudio: React.FC<BulkCsvStudioProps> = ({
  allClasses,
  allSubjects,
  existingStages,
  defaultGrade,
  defaultSubjectId,
  addStage,
  setChapterNumber,
  onNotify,
  onJumpToTab,
}) => {
  const [grade, setGrade] = useState(defaultGrade || "grade_9");
  const [subjectId, setSubjectId] = useState(defaultSubjectId || "science");
  const [fileName, setFileName] = useState("");
  const [stages, setStages] = useState<ParsedBulkStage[]>([]);
  const [chapterNames, setChapterNames] = useState<Record<number, string>>({});
  const [expandedStageKey, setExpandedStageKey] = useState<string | null>(null);

  // Global quick-apply defaults
  const [defaultDifficulty, setDefaultDifficulty] = useState<DifficultyLevel>("Medium");
  const [defaultXp, setDefaultXp] = useState<number>(100);
  const [isPublishing, setIsPublishing] = useState(false);

  const matchingSubjects = useMemo(() => {
    const filtered = allSubjects.filter((s) => (s.grade || "grade_9") === grade);
    return filtered.length > 0 ? filtered : allSubjects;
  }, [allSubjects, grade]);

  const groupedChapters = useMemo(() => {
    const map = new Map<number, ParsedBulkStage[]>();
    for (const stg of stages) {
      if (!map.has(stg.chapterNo)) map.set(stg.chapterNo, []);
      map.get(stg.chapterNo)!.push(stg);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a - b)
      .map(([chapterNo, chStages]) => ({
        chapterNo,
        stages: [...chStages].sort((a, b) => a.stageNo - b.stageNo),
      }));
  }, [stages]);

  const totalQuestions = useMemo(
    () => stages.reduce((sum, s) => sum + s.questions.length, 0),
    [stages]
  );

  const handleDownloadTemplate = () => {
    const sample = `"chapter no","stage no","specific topic name","stage quest title","question","option_a","option_b","option_c","option_d","correct_answer","explanation"
1,1,"Physical Quantities","SI Units & Measurements","Which is a base SI quantity?","Force","Velocity","Length","Work","C","Length (meter) is one of the seven base SI quantities."
1,1,"Physical Quantities","SI Units & Measurements","What is the SI unit of mass?","Gram","Kilogram","Newton","Pound","B","The kilogram (kg) is the standard SI unit of mass."
1,2,"Vernier Calipers & Screw Gauge","Precision Instruments","What is the least count of a standard Vernier Caliper?","0.1 mm","1.0 mm","0.01 m","1.0 cm","A","A standard Vernier Caliper measures accurately down to 0.1 mm (0.01 cm)."
2,1,"Types of Motion","Kinematics Foundations","Motion of a pendulum is an example of:","Linear motion","Vibratory motion","Random motion","Circular motion","B","A pendulum moves to and fro about its mean position, which is vibratory motion."`;

    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `educhain_bulk_chapters_template.csv`;
    a.click();
    URL.revokeObjectURL(url);
    sound.playClick();
  };

  const parseBulkCsv = (text: string) => {
    const rows = parseCsvRows(text);
    if (rows.length < 2) {
      sound.playIncorrect();
      onNotify("CSV appears empty or missing data rows.", "error");
      return;
    }

    const header = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
    const idx = {
      chapterNo: header.findIndex((h) => h.includes("chapterno") || h === "chapter" || h === "chapno"),
      stageNo: header.findIndex((h) => h.includes("stageno") || h === "stage"),
      topic: header.findIndex((h) => h.includes("topic")),
      title: header.findIndex((h) => h.includes("title") || h.includes("quest")),
      question: header.findIndex((h) => h === "question" || h.includes("mcq")),
      optA: header.findIndex((h) => h === "optiona" || h === "a" || h === "option1"),
      optB: header.findIndex((h) => h === "optionb" || h === "b" || h === "option2"),
      optC: header.findIndex((h) => h === "optionc" || h === "c" || h === "option3"),
      optD: header.findIndex((h) => h === "optiond" || h === "d" || h === "option4"),
      correct: header.findIndex((h) => h.includes("correct") || h.includes("answer")),
      explanation: header.findIndex((h) => h.includes("explanation") || h.includes("insight")),
    };

    const grouped = new Map<string, ParsedBulkStage>();

    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      if (row.length < 7) continue;

      const chNo = extractNumber(idx.chapterNo >= 0 ? row[idx.chapterNo] || "" : row[0] || "", 1);
      const stgNo = extractNumber(idx.stageNo >= 0 ? row[idx.stageNo] || "" : row[1] || "", 1);
      const topic = (idx.topic >= 0 ? row[idx.topic] : row[2]) || "";
      const title = (idx.title >= 0 ? row[idx.title] : row[3]) || "";
      const qText = (idx.question >= 0 ? row[idx.question] : row[4]) || "";
      const optA = (idx.optA >= 0 ? row[idx.optA] : row[5]) || "";
      const optB = (idx.optB >= 0 ? row[idx.optB] : row[6]) || "";
      const optC = (idx.optC >= 0 ? row[idx.optC] : row[7]) || "";
      const optD = (idx.optD >= 0 ? row[idx.optD] : row[8]) || "";
      const ans = (idx.correct >= 0 ? row[idx.correct] : row[9]) || "";
      const exp = (idx.explanation >= 0 ? row[idx.explanation] : row[10]) || "";

      if (!qText || !optA || !optB) continue;

      const key = `${chNo}::${stgNo}`;
      if (!grouped.has(key)) {
        grouped.set(key, {
          key,
          chapterNo: chNo,
          stageNo: stgNo,
          topic: topic || `Topic ${chNo}.${stgNo}`,
          title: title || topic || `Stage ${stgNo} Quest`,
          difficulty: defaultDifficulty,
          xpReward: defaultXp,
          questions: [],
        });
      }

      const target = grouped.get(key)!;
      if (topic && target.topic.startsWith("Topic ")) target.topic = topic;
      if (title && target.title.startsWith("Stage ")) target.title = title;

      target.questions.push({
        question: qText,
        options: [optA, optB, optC || "None of the above", optD || "All of the above"],
        correctIndex: resolveCorrectIndex(ans, optA, optB, optC, optD),
        explanation: exp || "The chosen option is the correct answer according to curriculum standards.",
      });
    }

    const sortedStages = Array.from(grouped.values()).sort((a, b) =>
      a.chapterNo !== b.chapterNo ? a.chapterNo - b.chapterNo : a.stageNo - b.stageNo
    );

    if (sortedStages.length === 0) {
      sound.playIncorrect();
      onNotify("No valid MCQ rows found. Check the 11-column CSV header format.", "error");
      return;
    }

    // Pre-fill chapter names from existing curriculum stages if that chapter number already exists
    const nextChapterNames: Record<number, string> = {};
    for (const stg of sortedStages) {
      if (nextChapterNames[stg.chapterNo] !== undefined) continue;
      const existingMatch = existingStages.find(
        (es) =>
          (es.grade || "grade_9") === grade &&
          es.subject === subjectId &&
          es.chapterNumber === stg.chapterNo &&
          es.chapter
      );
      nextChapterNames[stg.chapterNo] = existingMatch?.chapter || "";
    }

    setStages(sortedStages);
    setChapterNames(nextChapterNames);
    setExpandedStageKey(null);
    sound.playUnlock();
    onNotify(
      `Sorted ${sortedStages.reduce((acc, s) => acc + s.questions.length, 0)} MCQs into ${
        Object.keys(nextChapterNames).length
      } chapters & ${sortedStages.length} stages!`
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      parseBulkCsv(String(ev.target?.result || ""));
    };
    reader.readAsText(file);
  };

  const handleApplyDefaultsToAll = () => {
    sound.playClick();
    setStages((prev) =>
      prev.map((s) => ({
        ...s,
        difficulty: defaultDifficulty,
        xpReward: Number(defaultXp) || 100,
      }))
    );
    onNotify(`Applied ${defaultDifficulty} difficulty & ${Number(defaultXp) || 100} XP to all ${stages.length} stages.`);
  };

  const handleQuickFillChapterNames = () => {
    sound.playClick();
    setChapterNames((prev) => {
      const next = { ...prev };
      for (const ch of groupedChapters) {
        if (!next[ch.chapterNo]?.trim()) {
          next[ch.chapterNo] = `Chapter ${ch.chapterNo}`;
        }
      }
      return next;
    });
  };

  const updateStageField = (
    key: string,
    patch: Partial<Pick<ParsedBulkStage, "title" | "topic" | "difficulty" | "xpReward">>
  ) => {
    setStages((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  };

  const handlePublishAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (stages.length === 0) {
      onNotify("Upload a bulk CSV file first.", "error");
      return;
    }

    const missingChapters = groupedChapters.filter((ch) => !chapterNames[ch.chapterNo]?.trim());
    if (missingChapters.length > 0) {
      sound.playIncorrect();
      onNotify(
        `Please enter Chapter Name for Chapter ${missingChapters.map((c) => c.chapterNo).join(", ")} (or click Quick Fill).`,
        "error"
      );
      return;
    }

    const selectedSubjectObj =
      allSubjects.find((s) => s.id === subjectId) || allSubjects[0];
    if (!selectedSubjectObj) {
      onNotify("Select a valid subject before publishing.", "error");
      return;
    }

    setIsPublishing(true);
    sound.playClick();

    let cloudSyncedCount = 0;
    let localOnlyCount = 0;
    let rlsBlocked = false;
    const baseTs = Date.now();

    for (const ch of groupedChapters) {
      const chName = chapterNames[ch.chapterNo].trim();
      await setChapterNumber(subjectId, grade, chName, ch.chapterNo);

      for (let sIdx = 0; sIdx < ch.stages.length; sIdx++) {
        const stg = ch.stages[sIdx];
        const formattedQuestions: Question[] = stg.questions.map((q, qIdx) => ({
          id: `q_${subjectId}_${baseTs}_${ch.chapterNo}_${stg.stageNo}_${qIdx}`,
          question: q.question.trim(),
          options: q.options.map((o) => o.trim()),
          correctIndex: q.correctIndex,
          explanation: q.explanation.trim(),
          tags: [
            selectedSubjectObj.name.toLowerCase().replace(/\s+/g, "-"),
            `chapter-${ch.chapterNo}`,
          ],
        }));

        const newStage: Stage = {
          id: `custom_stage_${baseTs}_${ch.chapterNo}_${stg.stageNo}`,
          subject: subjectId as SubjectType,
          subjectName: selectedSubjectObj.name,
          subjectStageNumber: stg.stageNo,
          grade: grade as GradeType,
          chapter: chName,
          chapterNumber: stg.chapterNo,
          topic: stg.topic.trim() || chName,
          title: stg.title.trim() || `Stage ${stg.stageNo} Quest`,
          description: `Quiz stage covering ${stg.topic.trim() || chName}`,
          learningObjective: `Master core concepts of ${stg.topic.trim() || chName}`,
          difficulty: stg.difficulty,
          xpReward: Number(stg.xpReward) || 100,
          questions: formattedQuestions,
        };

        const res = await addStage(newStage);
        if (res.rlsBlocked) {
          rlsBlocked = true;
        } else if (res.cloudSynced) {
          cloudSyncedCount += 1;
        } else {
          localOnlyCount += 1;
        }
      }
    }

    setIsPublishing(false);

    if (rlsBlocked) {
      sound.playIncorrect();
      onNotify("Cloud Admin sign-in required by Supabase RLS to publish stages.", "error");
      return;
    }

    sound.playUnlock();
    onNotify(
      `Published ${stages.length} stages (${totalQuestions} MCQs) across ${groupedChapters.length} chapters${
        cloudSyncedCount > 0 ? ` (${cloudSyncedCount} synced to Supabase)` : localOnlyCount > 0 ? " (saved locally)" : ""
      }!`
    );
    setStages([]);
    setChapterNames({});
    setFileName("");
    onJumpToTab("manage");
  };

  return (
    <form onSubmit={handlePublishAll} className="space-y-6 animate-in fade-in duration-200">
      {/* Header & Target Selection */}
      <div className="p-4 sm:p-6 rounded-2xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#182438] shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-white/5">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase bg-blue-500/15 text-[#2563EB] dark:text-[#22D3EE] border border-blue-500/25">
                Auto-Sort Bulk
              </span>
              <h3 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#2563EB] dark:text-[#22D3EE]" />
                <span>Bulk Multi-Chapter &amp; Stage CSV Importer</span>
              </h3>
            </div>
            <p className="text-xs text-neutral-500 mt-1">
              Upload one CSV with multiple chapters and stages — we automatically group &amp; sort them by{" "}
              <code className="px-1 py-0.5 rounded bg-neutral-100 dark:bg-white/10 font-mono text-[11px]">chapter no</code> and{" "}
              <code className="px-1 py-0.5 rounded bg-neutral-100 dark:bg-white/10 font-mono text-[11px]">stage no</code>, then just set Chapter Names, XP &amp; Level.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onJumpToTab("csv")}
              className="text-xs px-3 py-2 rounded-xl border border-neutral-200 dark:border-white/10 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-white/5 font-semibold cursor-pointer"
            >
              Classic Single CSV
            </button>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="btn-educhain-secondary text-xs px-3.5 py-2 rounded-xl flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Sample Bulk CSV</span>
            </button>
          </div>
        </div>

        {/* Expected Column Format Pill Bar */}
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#101827]/70 border border-slate-200/80 dark:border-[#263B5B] text-[11px] font-mono text-slate-600 dark:text-[#94A3B8] overflow-x-auto">
          <span className="font-bold text-slate-800 dark:text-white mr-2">Expected Headers:</span>
          <span>
            chapter no, stage no, specific topic name, stage quest title, question, option_a, option_b, option_c, option_d, correct_answer, explanation
          </span>
        </div>

        {/* Class & Subject Pickers + Global Defaults */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-mono font-semibold text-neutral-700 dark:text-neutral-300 uppercase">
                Class / Grade <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => onJumpToTab("classes")}
                className="text-[11px] text-sky-600 dark:text-cyan-400 hover:underline cursor-pointer"
              >
                + New Class
              </button>
            </div>
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-blue-500 dark:text-cyan-400">
                <SleekIcon name={allClasses.find((c) => c.id === grade)?.icon || grade} className="w-4 h-4" />
              </div>
              <select
                value={grade}
                onChange={(e) => {
                  const newG = e.target.value;
                  setGrade(newG);
                  const subs = allSubjects.filter((s) => (s.grade || "grade_9") === newG);
                  if (subs.length > 0) setSubjectId(subs[0].id);
                }}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#101827] text-xs font-semibold focus:outline-none"
              >
                {allClasses.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-mono font-semibold text-neutral-700 dark:text-neutral-300 uppercase">
                Target Subject <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => onJumpToTab("subjects")}
                className="text-[11px] text-sky-600 dark:text-cyan-400 hover:underline cursor-pointer"
              >
                + New Subject
              </button>
            </div>
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-blue-500 dark:text-cyan-400">
                <SleekIcon name={allSubjects.find((s) => s.id === subjectId)?.icon || subjectId} className="w-4 h-4" />
              </div>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#101827] text-xs font-semibold focus:outline-none"
              >
                {matchingSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono font-semibold text-neutral-700 dark:text-neutral-300 uppercase mb-1.5">
              Default Level
            </label>
            <select
              value={defaultDifficulty}
              onChange={(e) => setDefaultDifficulty(e.target.value as DifficultyLevel)}
              className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#101827] text-xs font-semibold focus:outline-none"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono font-semibold text-neutral-700 dark:text-neutral-300 uppercase mb-1.5">
              Default XP Reward
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={10}
                max={2000}
                step={10}
                value={defaultXp}
                onChange={(e) => setDefaultXp(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#101827] text-xs font-mono font-semibold focus:outline-none"
              />
              {stages.length > 0 && (
                <button
                  type="button"
                  onClick={handleApplyDefaultsToAll}
                  className="px-2.5 py-2 rounded-xl text-[11px] font-bold bg-blue-500/15 text-[#2563EB] dark:text-[#22D3EE] border border-blue-500/25 hover:bg-blue-500/25 shrink-0 cursor-pointer"
                  title="Apply Default Level & XP to every stage below"
                >
                  Apply All
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* File Dropzone */}
      <div className="p-6 sm:p-8 rounded-2xl border-2 border-dashed border-blue-500/30 dark:border-cyan-500/30 bg-white/75 dark:bg-[#182438]/60 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-blue-500/10 dark:bg-cyan-500/15 text-[#2563EB] dark:text-[#22D3EE] flex items-center justify-center mx-auto">
          <Upload className="w-5 h-5" />
        </div>
        <div>
          <p className="text-sm font-bold text-neutral-900 dark:text-white">
            {fileName ? `Loaded: ${fileName}` : "Select your Bulk Multi-Chapter CSV file"}
          </p>
          <p className="text-xs text-neutral-500 mt-0.5">
            {stages.length > 0
              ? `${groupedChapters.length} chapters • ${stages.length} stages • ${totalQuestions} total MCQs ready to configure`
              : "Rows are automatically grouped and sorted by chapter no and stage no"}
          </p>
        </div>
        <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold btn-educhain-primary cursor-pointer shadow-sm">
          <FileSpreadsheet className="w-4 h-4" />
          <span>{fileName ? "Choose Different CSV" : "Select Bulk CSV File"}</span>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>

      {/* Auto-Sorted Chapter & Stage Configuration Cards */}
      {groupedChapters.length > 0 && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-heading text-base font-extrabold text-neutral-900 dark:text-white">
                Review Chapters, Set Names, XP &amp; Levels
              </h4>
              <p className="text-xs text-neutral-500">
                Enter each Chapter Name below, adjust any stage&apos;s Level or XP if needed, then publish all at once.
              </p>
            </div>
            <button
              type="button"
              onClick={handleQuickFillChapterNames}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#182438] text-neutral-700 dark:text-neutral-200 hover:border-[#2563EB]/40 cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Quick Fill Empty Names</span>
            </button>
          </div>

          {groupedChapters.map((ch) => (
            <div
              key={ch.chapterNo}
              className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#182438] shadow-sm overflow-hidden"
            >
              {/* Chapter Header & Chapter Name Input */}
              <div className="p-4 sm:p-5 bg-slate-50/90 dark:bg-[#101827]/70 border-b border-neutral-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-extrabold bg-gradient-to-r from-[#2563EB] to-[#22D3EE] text-white">
                    Chapter {ch.chapterNo}
                  </span>
                  <span className="text-xs font-mono text-neutral-500">
                    {ch.stages.length} {ch.stages.length === 1 ? "Stage" : "Stages"}
                  </span>
                </div>

                <div className="flex-1 sm:max-w-md">
                  <input
                    type="text"
                    required
                    value={chapterNames[ch.chapterNo] || ""}
                    onChange={(e) =>
                      setChapterNames((prev) => ({
                        ...prev,
                        [ch.chapterNo]: e.target.value,
                      }))
                    }
                    placeholder={`Enter Chapter ${ch.chapterNo} Name * (e.g. Physical Quantities)`}
                    className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#182438] text-xs font-semibold text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#22D3EE]"
                  />
                </div>
              </div>

              {/* Stages Inside This Chapter */}
              <div className="divide-y divide-neutral-100 dark:divide-white/5">
                {ch.stages.map((stg) => {
                  const isExpanded = expandedStageKey === stg.key;
                  return (
                    <div key={stg.key} className="p-4 space-y-3">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
                        {/* Stage # + Title + Topic */}
                        <div className="lg:col-span-6 flex items-start gap-3 min-w-0">
                          <span className="px-2 py-1 rounded-lg text-[11px] font-mono font-bold bg-blue-500/10 text-[#2563EB] dark:text-[#22D3EE] border border-blue-500/20 shrink-0 mt-0.5">
                            Stage {stg.stageNo}
                          </span>
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <input
                              type="text"
                              value={stg.title}
                              onChange={(e) => updateStageField(stg.key, { title: e.target.value })}
                              placeholder="Stage Quest Title"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-200/80 dark:border-white/10 bg-neutral-50 dark:bg-[#101827] text-xs font-bold text-neutral-900 dark:text-white"
                            />
                            <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                              <BookOpen className="w-3 h-3 shrink-0" />
                              <span className="truncate">Topic: {stg.topic}</span>
                              <span>•</span>
                              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                                {stg.questions.length} MCQs
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Difficulty / Level */}
                        <div className="lg:col-span-3">
                          <label className="block text-[10px] font-mono uppercase text-neutral-400 mb-1">
                            Level
                          </label>
                          <select
                            value={stg.difficulty}
                            onChange={(e) =>
                              updateStageField(stg.key, {
                                difficulty: e.target.value as DifficultyLevel,
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#101827] text-xs font-semibold"
                          >
                            <option value="Easy">Easy</option>
                            <option value="Medium">Medium</option>
                            <option value="Hard">Hard</option>
                          </select>
                        </div>

                        {/* XP + Preview Toggle */}
                        <div className="lg:col-span-3 flex items-end gap-2">
                          <div className="flex-1">
                            <label className="block text-[10px] font-mono uppercase text-neutral-400 mb-1">
                              XP Reward
                            </label>
                            <input
                              type="number"
                              min={10}
                              max={2000}
                              step={10}
                              value={stg.xpReward}
                              onChange={(e) =>
                                updateStageField(stg.key, {
                                  xpReward: Number(e.target.value) || 100,
                                })
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#101827] text-xs font-mono font-bold"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedStageKey(isExpanded ? null : stg.key)
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-white/10 text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/5 flex items-center gap-1 cursor-pointer shrink-0"
                            title="Preview MCQs in this stage"
                          >
                            <span>MCQs</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Collapsible Question Preview */}
                      {isExpanded && (
                        <div className="mt-2 p-3 rounded-xl bg-slate-50 dark:bg-[#101827]/70 border border-slate-200/80 dark:border-[#263B5B] space-y-2">
                          {stg.questions.map((q, qIdx) => (
                            <div
                              key={qIdx}
                              className="text-xs text-neutral-700 dark:text-neutral-300 pb-2 last:pb-0 border-b last:border-b-0 border-neutral-200/60 dark:border-white/5"
                            >
                              <div className="font-semibold text-neutral-900 dark:text-white">
                                {qIdx + 1}. {q.question}
                              </div>
                              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                                Answer: {String.fromCharCode(65 + q.correctIndex)} — {q.options[q.correctIndex]}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Publish All Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10">
            <div className="text-xs text-emerald-900 dark:text-emerald-200">
              <strong>Ready to publish:</strong> {groupedChapters.length} chapters, {stages.length} stages, and{" "}
              {totalQuestions} MCQs into{" "}
              <span className="font-bold">
                {allClasses.find((c) => c.id === grade)?.name || grade} •{" "}
                {allSubjects.find((s) => s.id === subjectId)?.name || subjectId}
              </span>
              .
            </div>
            <button
              type="submit"
              disabled={isPublishing}
              className="btn-educhain-primary px-6 py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50 shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {isPublishing
                  ? "Publishing..."
                  : `Publish All ${stages.length} Stages (${totalQuestions} MCQs)`}
              </span>
            </button>
          </div>
        </div>
      )}
    </form>
  );
};
