import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  RotateCcw,
  Scale,
} from 'lucide-react';
import {
  buildChecklistText,
  CHECKLIST_GROUPS,
  FILING_STEPS,
  JUDICIAL_REFERRAL_TRIGGERS,
  LESSON_META,
  PRACTICE_EXERCISE,
  WORKED_EXAMPLE,
} from '../data/newCaseFilingLesson';

interface NewCaseFilingLessonProps {
  siteName: string;
  onBackToRegistry: () => void;
  onBackToHome: () => void;
  onOpenFilingCoverLetter: () => void;
  focusSection?: 'checklist';
}

const TOTAL_CHECKLIST_ITEMS = CHECKLIST_GROUPS.reduce(
  (count, group) => count + group.items.length,
  0
);

export function NewCaseFilingLesson({
  siteName,
  onBackToRegistry,
  onBackToHome,
  onOpenFilingCoverLetter,
  focusSection,
}: NewCaseFilingLessonProps) {
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [answerRevealed, setAnswerRevealed] = useState(false);

  useEffect(() => {
    if (focusSection !== 'checklist') return;
    const frameId = window.requestAnimationFrame(() => {
      const target = document.getElementById('filing-checklist');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [focusSection]);

  const completedChecklistCount = Object.values(checkedItems).filter(Boolean).length;

  const answeredCount = PRACTICE_EXERCISE.questions.filter(
    (question) => Boolean(selectedAnswers[question.id])
  ).length;
  const allQuestionsAttempted = answeredCount === PRACTICE_EXERCISE.questions.length;

  const correctCount = PRACTICE_EXERCISE.questions.filter(
    (question) => selectedAnswers[question.id] === question.correctOptionId
  ).length;

  const toggleChecklistItem = (id: string) => {
    setCheckedItems((prev) => ({ ...prev, [id]: !prev[id] }));
    setDownloadNotice(null);
  };

  const handleDownloadChecklist = () => {
    const content = buildChecklistText(checkedItems);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'new-case-filing-checklist.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadNotice('Downloaded new-case-filing-checklist.txt to your device.');
  };

  const handleSelectOption = (questionId: string, optionId: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleResetExercise = () => {
    setSelectedAnswers({});
    setAnswerRevealed(false);
  };

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      {/* Breadcrumb Back Navigation */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-stone-600 mb-8">
        <a
          href="#/registry"
          onClick={(event) => {
            event.preventDefault();
            onBackToRegistry();
          }}
          className="inline-flex items-center gap-2 font-medium text-stone-700 hover:text-stone-950 transition-colors min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Court Registry Procedures</span>
        </a>
        <span aria-hidden="true" className="text-stone-400">
          /
        </span>
        <a
          href="#/"
          onClick={(event) => {
            event.preventDefault();
            onBackToHome();
          }}
          className="inline-flex items-center min-h-[44px] hover:text-stone-950 transition-colors"
        >
          {siteName} Home
        </a>
      </div>

      {/* Lesson Header */}
      <header className="pb-8 border-b border-stone-200">
        <div className="text-xs font-medium tracking-widest uppercase text-stone-500">
          {LESSON_META.moduleTitle} · {LESSON_META.lessonNumber} · {LESSON_META.classification}
        </div>
        <h1 className="mt-3 font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-stone-950 text-balance leading-tight">
          {LESSON_META.title}
        </h1>
        <p className="mt-4 text-base sm:text-lg text-stone-700 leading-relaxed max-w-2xl">
          Learn how court registry staff receive a new filing, inspect documents and fee status,
          record formal defects, process a corrected resubmission, register an accepted case, and
          identify when a matter must be referred to a judicial officer.
        </p>

        {/* General Practice Example Notice */}
        <div className="mt-6 bg-[#F4F0E8] border border-stone-300/80 rounded-lg p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#1E3A8A] mt-0.5 shrink-0" aria-hidden="true" />
            <div className="text-sm text-stone-800 leading-relaxed">
              <strong className="font-semibold text-stone-950">
                {LESSON_META.classification}:{' '}
              </strong>
              {LESSON_META.scopeNotice}
            </div>
          </div>
        </div>
      </header>

      {/* Section 1: Five-Stage Filing Workflow */}
      <section aria-labelledby="workflow-heading" className="py-10 sm:py-12 border-b border-stone-200">
        <div className="max-w-2xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
            Part 1 · Core Registry Workflow
          </div>
          <h2
            id="workflow-heading"
            className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-stone-950"
          >
            From Intake Counter to Registered Case
          </h2>
          <p className="mt-2 text-sm sm:text-base text-stone-600 leading-relaxed">
            Follow these five sequential stages to maintain an accurate court record without
            stepping beyond administrative registry authority.
          </p>
        </div>

        <ol className="mt-8 space-y-6">
          {FILING_STEPS.map((step) => (
            <li
              key={step.number}
              className="bg-white border border-stone-200 rounded-lg p-5 sm:p-7"
            >
              <div className="text-xs font-semibold tabular-nums uppercase tracking-widest text-[#1E3A8A]">
                Step {step.number}
              </div>
              <h3 className="mt-1.5 font-serif text-xl sm:text-2xl font-medium text-stone-950">
                {step.title}
              </h3>
              <p className="mt-2 text-sm sm:text-base text-stone-700 leading-relaxed max-w-2xl">
                {step.summary}
              </p>

              <ul className="mt-4 space-y-2.5 text-sm text-stone-800 leading-relaxed">
                {step.keyActions.map((action) => (
                  <li key={action} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 w-1.5 h-1.5 rounded-full bg-stone-400 shrink-0"
                    />
                    <span>{action}</span>
                  </li>
                ))}
              </ul>

              <p className="mt-5 pt-4 border-t border-stone-200 text-xs sm:text-sm text-stone-600 leading-relaxed">
                <strong className="font-semibold text-stone-900">Registry practice note: </strong>
                {step.registryNote}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Section 2: Referral to a Judicial Officer */}
      <section aria-labelledby="referral-heading" className="py-10 sm:py-12 border-b border-stone-200">
        <div className="flex items-start gap-3 max-w-2xl">
          <Scale className="w-5 h-5 text-[#1E3A8A] mt-1 shrink-0" aria-hidden="true" />
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
              Part 2 · Boundaries of Registry Authority
            </div>
            <h2
              id="referral-heading"
              className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-stone-950"
            >
              When a Matter Must Be Referred to a Judicial Officer
            </h2>
            <p className="mt-2 text-sm sm:text-base text-stone-700 leading-relaxed">
              Registry staff verify formal compliance, not legal merit. Whenever a request calls
              for judicial discretion, affects substantive rights, or restricts public access, log
              the papers and refer the matter to a judicial officer.
            </p>
          </div>
        </div>

        <div className="mt-8 divide-y divide-stone-200 bg-white border border-stone-200 rounded-lg">
          {JUDICIAL_REFERRAL_TRIGGERS.map((trigger) => (
            <div key={trigger.situation} className="p-5 sm:p-6">
              <h3 className="font-serif text-lg sm:text-xl font-medium text-stone-950">
                {trigger.situation}
              </h3>
              <p className="mt-2 text-sm text-stone-700 leading-relaxed">{trigger.whyRefer}</p>
              <p className="mt-2.5 text-sm text-stone-900 leading-relaxed">
                <strong className="font-semibold text-[#1E3A8A]">Required registry action: </strong>
                {trigger.registryAction}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Fictional Worked Example */}
      <section aria-labelledby="example-heading" className="py-10 sm:py-12 border-b border-stone-200">
        <div className="max-w-2xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
            Part 3 · Fictional Worked Example
          </div>
          <h2
            id="example-heading"
            className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-stone-950"
          >
            {WORKED_EXAMPLE.caseCaption}
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-stone-600">
            Reference: <span className="font-mono text-stone-800">{WORKED_EXAMPLE.intakeRef}</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>{WORKED_EXAMPLE.disclaimer}</span>
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5">
          {WORKED_EXAMPLE.stages.map((item) => (
            <div
              key={item.stage}
              className="bg-white border border-stone-200 rounded-lg p-5 sm:p-6"
            >
              <div className="text-xs font-semibold uppercase tracking-widest text-stone-500">
                {item.stage}
              </div>
              <h3 className="mt-1 font-serif text-lg sm:text-xl font-medium text-stone-950">
                {item.title}
              </h3>
              <p className="mt-2 text-sm text-stone-700 leading-relaxed">{item.whatHappened}</p>
              <div className="mt-4 pt-3.5 border-t border-stone-200 text-xs sm:text-sm text-stone-800 leading-relaxed">
                <strong className="font-semibold text-stone-950">Registry log entry: </strong>
                {item.registryRecord}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Interactive & Downloadable Checklist */}
      <section
        id="filing-checklist"
        aria-labelledby="checklist-heading"
        className="scroll-mt-20 py-10 sm:py-12 border-b border-stone-200"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
              Part 4 · Desk Reference
            </div>
            <h2
              id="checklist-heading"
              className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-stone-950"
            >
              New Case Filing Checklist
            </h2>
            <p className="mt-2 text-sm text-stone-600 leading-relaxed">
              Use this general practice checklist during intake review, or download a plain-text
              copy for offline study.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <span className="text-xs font-medium text-stone-600 tabular-nums">
              {completedChecklistCount} / {TOTAL_CHECKLIST_ITEMS} checked
            </span>
            <button
              type="button"
              onClick={handleDownloadChecklist}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors sm:whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download Checklist (.txt)</span>
            </button>
          </div>
        </div>

        {downloadNotice && (
          <p
            role="status"
            className="mt-4 text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md px-4 py-3"
          >
            {downloadNotice}
          </p>
        )}

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          {CHECKLIST_GROUPS.map((group) => (
            <div
              key={group.id}
              className="bg-white border border-stone-200 rounded-lg p-5 sm:p-6"
            >
              <h3 className="font-serif text-lg font-medium text-stone-950 pb-3 border-b border-stone-200">
                {group.heading}
              </h3>
              <ul className="mt-4 space-y-2">
                {group.items.map((item) => {
                  const isChecked = Boolean(checkedItems[item.id]);
                  return (
                    <li key={item.id}>
                      <label className="flex items-start gap-3 py-1.5 cursor-pointer select-none min-h-[44px]">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleChecklistItem(item.id)}
                          className="mt-1 w-4 h-4 accent-[#1E3A8A] shrink-0"
                        />
                        <span
                          className={`text-sm leading-relaxed ${
                            isChecked ? 'text-stone-500 line-through' : 'text-stone-800'
                          }`}
                        >
                          {item.label}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        {completedChecklistCount > 0 && (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setCheckedItems({});
                setDownloadNotice(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] text-xs font-medium text-stone-700 hover:text-stone-950 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear Checkmarks</span>
            </button>
          </div>
        )}
      </section>

      {/* Section 5: Short Practice Exercise (Try First, Then Reveal Answer) */}
      <section aria-labelledby="exercise-heading" className="pt-10 sm:pt-12">
        <div className="max-w-2xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
            Part 5 · Practice Exercise
          </div>
          <h2
            id="exercise-heading"
            className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-stone-950"
          >
            Test Your Registry Judgment
          </h2>
          <p className="mt-2 text-sm text-stone-600 leading-relaxed">
            Read the fictional intake scenario below and select one answer for each question. After
            trying all three questions, reveal the model answer to check your reasoning.
          </p>
        </div>

        <div className="mt-6 bg-[#F4F0E8] border border-stone-200 rounded-lg p-5 sm:p-6">
          <div className="text-xs font-semibold uppercase tracking-widest text-stone-600">
            Fictional Scenario
          </div>
          <h3 className="mt-1 font-serif text-xl font-medium text-stone-950">
            {PRACTICE_EXERCISE.scenarioTitle}
          </h3>
          <p className="mt-2.5 text-sm sm:text-base text-stone-800 leading-relaxed">
            {PRACTICE_EXERCISE.scenarioBody}
          </p>
        </div>

        <div className="mt-6 space-y-6">
          {PRACTICE_EXERCISE.questions.map((question) => {
            const chosen = selectedAnswers[question.id];
            const isCorrect = chosen === question.correctOptionId;

            return (
              <fieldset
                key={question.id}
                className="bg-white border border-stone-200 rounded-lg p-5 sm:p-6"
              >
                <legend className="font-serif text-lg font-medium text-stone-950 leading-snug">
                  {question.prompt}
                </legend>
                <p className="mt-1 text-xs sm:text-sm text-stone-600">{question.detail}</p>

                <div className="mt-4 space-y-2.5">
                  {question.options.map((option) => {
                    const isSelected = chosen === option.id;
                    const isModelChoice = option.id === question.correctOptionId;

                    let borderClass = 'border-stone-200 hover:border-stone-400';
                    if (answerRevealed && isModelChoice) {
                      borderClass = 'border-emerald-600 bg-emerald-50/70';
                    } else if (answerRevealed && isSelected && !isModelChoice) {
                      borderClass = 'border-amber-600 bg-amber-50/70';
                    } else if (isSelected) {
                      borderClass = 'border-[#1E3A8A] bg-stone-50';
                    }

                    return (
                      <label
                        key={option.id}
                        className={`flex items-start gap-3 p-3.5 rounded-md border cursor-pointer transition-colors min-h-[44px] ${borderClass}`}
                      >
                        <input
                          type="radio"
                          name={question.id}
                          value={option.id}
                          checked={isSelected}
                          onChange={() => handleSelectOption(question.id, option.id)}
                          className="mt-1 w-4 h-4 accent-[#1E3A8A] shrink-0"
                        />
                        <span className="text-sm text-stone-900 leading-relaxed">
                          {option.label}
                        </span>
                      </label>
                    );
                  })}
                </div>

                {answerRevealed && (
                  <div className="mt-4 pt-4 border-t border-stone-200 text-sm leading-relaxed">
                    <div className="flex items-center gap-2 font-semibold">
                      {isCorrect ? (
                        <>
                          <CheckCircle2
                            className="w-4 h-4 text-emerald-700 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="text-emerald-900">Your choice matches the model answer.</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle
                            className="w-4 h-4 text-amber-800 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="text-amber-900">Review the model answer below.</span>
                        </>
                      )}
                    </div>
                    <p className="mt-2 text-stone-700">
                      <strong className="font-semibold text-stone-950">Model reasoning: </strong>
                      {question.modelExplanation}
                    </p>
                  </div>
                )}
              </fieldset>
            );
          })}
        </div>

        {/* Reveal / Reset Bar */}
        <div className="mt-6 bg-white border border-stone-200 rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-stone-700">
            {answerRevealed ? (
              <span className="inline-flex items-center gap-2 font-medium text-stone-950 tabular-nums">
                <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                Model answer revealed · {correctCount} of {PRACTICE_EXERCISE.questions.length}{' '}
                matched
              </span>
            ) : allQuestionsAttempted ? (
              <span>All {PRACTICE_EXERCISE.questions.length} questions answered. Ready to reveal the model answer.</span>
            ) : (
              <span className="tabular-nums">
                Select an option for all {PRACTICE_EXERCISE.questions.length} questions to unlock
                the model answer ({answeredCount} / {PRACTICE_EXERCISE.questions.length} answered).
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {!answerRevealed ? (
              <button
                type="button"
                disabled={!allQuestionsAttempted}
                onClick={() => setAnswerRevealed(true)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] disabled:opacity-50 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
              >
                <Eye className="w-4 h-4" aria-hidden="true" />
                <span>Reveal Model Answer</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResetExercise}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-stone-900 border border-stone-300 rounded-md hover:bg-stone-100 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Try Exercise Again</span>
              </button>
            )}
          </div>
        </div>

        {/* Next Step Link to Stage 4A Drafting Practice */}
        <div className="mt-10 pt-8 border-t border-stone-200">
          <div className="bg-white border border-stone-200 rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-[#1E3A8A] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <div className="text-xs font-semibold uppercase tracking-widest text-stone-500">
                  Continue to Legal Drafting Practice
                </div>
                <h3 className="mt-1 font-serif text-xl font-medium text-stone-950">
                  Exercise 01: Filing Cover Letter
                </h3>
                <p className="mt-1 text-sm text-stone-700 leading-relaxed">
                  Practice drafting a clear cover letter to accompany a new civil filing packet,
                  using an annotated educational example and review checklist.
                </p>
              </div>
            </div>
            <a
              href="#/drafting/filing-cover-letter"
              onClick={(event) => {
                event.preventDefault();
                onOpenFilingCoverLetter();
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors sm:whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              <span>Practice Filing Cover Letter</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </article>
  );
}
