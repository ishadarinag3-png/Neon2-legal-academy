import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Download,
  FileText,
  FolderOpen,
  RotateCcw,
  Save,
} from 'lucide-react';
import {
  DRAFT_REVIEW_CHECKLIST,
  EXERCISE_META,
  PRACTICE_SCENARIO,
  SAMPLE_LETTER,
  STARTER_LETTER_TEXT,
} from '../data/filingCoverLetterExercise';
import {
  downloadPracticeDraftDocx,
  FILING_COVER_LETTER_DOCX_FILENAME,
} from '../lib/docxExport';
import {
  loadSavedFilingCoverLetter,
  saveFilingCoverLetterLocally,
  type LocalPracticeDraft,
} from '../lib/localDraftStorage';

interface FilingCoverLetterExerciseProps {
  siteName: string;
  onBackToDrafting: () => void;
  onOpenNewCaseFiling: () => void;
  onBackToHome: () => void;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function formatSavedTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return 'previously saved';
  }
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function FilingCoverLetterExercise({
  siteName,
  onBackToDrafting,
  onOpenNewCaseFiling,
  onBackToHome,
}: FilingCoverLetterExerciseProps) {
  const [draftText, setDraftText] = useState<string>(STARTER_LETTER_TEXT);
  const [savedDraft, setSavedDraft] = useState<LocalPracticeDraft | null>(() =>
    loadSavedFilingCoverLetter()
  );
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [downloadingDocx, setDownloadingDocx] = useState(false);
  const [checkedReviewItems, setCheckedReviewItems] = useState<Record<string, boolean>>({});

  const isModifiedFromStarter = draftText !== STARTER_LETTER_TEXT;
  const matchesSavedDraft = savedDraft !== null && draftText === savedDraft.text;
  const wordCount = countWords(draftText);
  const lineCount = draftText.split('\n').length;
  const remainingPlaceholders = (draftText.match(/\[[^\]]+\]/g) ?? []).length;

  const completedChecklistCount = Object.values(checkedReviewItems).filter(Boolean).length;

  const handleSaveDraft = () => {
    setStorageError(null);
    const hadPreviousDraft = savedDraft !== null;
    try {
      const updated = saveFilingCoverLetterLocally(draftText);
      setSavedDraft(updated);
      setStatusNotice(
        hadPreviousDraft
          ? 'Saved draft updated on this device.'
          : 'Draft saved on this device. You can refresh the page and reopen it anytime in this browser.'
      );
    } catch (error) {
      setStatusNotice(null);
      setStorageError(
        error instanceof Error ? error.message : 'Unable to save draft on this device.'
      );
    }
  };

  const handleOpenSavedDraft = () => {
    setStorageError(null);
    const latest = loadSavedFilingCoverLetter();
    if (!latest) {
      setSavedDraft(null);
      setStatusNotice(null);
      setStorageError('No saved draft was found on this device.');
      return;
    }

    setSavedDraft(latest);
    setDraftText(latest.text);
    setStatusNotice(`Reopened your saved draft from ${formatSavedTime(latest.savedAt)}.`);
  };

  const handleResetDraft = () => {
    setStorageError(null);
    setDraftText(STARTER_LETTER_TEXT);
    setStatusNotice(
      savedDraft
        ? 'Editor restored to the starter text. Your last saved draft on this device is still available via Open Saved Draft.'
        : 'Editor restored to the original starter text.'
    );
  };

  const handleDownloadWord = async () => {
    setStorageError(null);
    setDownloadingDocx(true);
    try {
      await downloadPracticeDraftDocx(draftText, FILING_COVER_LETTER_DOCX_FILENAME);
      setStatusNotice(
        `Downloaded "${FILING_COVER_LETTER_DOCX_FILENAME}" from the current editor text. Your saved draft on this device was not changed.`
      );
    } catch (error) {
      setStatusNotice(null);
      setStorageError(
        error instanceof Error
          ? error.message
          : 'Unable to generate the Word (.docx) file in this browser.'
      );
    } finally {
      setDownloadingDocx(false);
    }
  };

  const toggleReviewItem = (id: string) => {
    setCheckedReviewItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      {/* Breadcrumb Back Navigation */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-stone-600 mb-8">
        <a
          href="#/drafting"
          onClick={(event) => {
            event.preventDefault();
            onBackToDrafting();
          }}
          className="inline-flex items-center gap-2 font-medium text-stone-700 hover:text-stone-950 transition-colors min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Legal Drafting Practice</span>
        </a>
        <span aria-hidden="true" className="text-stone-400">
          /
        </span>
        <a
          href="#/registry/new-case-filing"
          onClick={(event) => {
            event.preventDefault();
            onOpenNewCaseFiling();
          }}
          className="inline-flex items-center min-h-[44px] hover:text-stone-950 transition-colors"
        >
          New Case Filing Lesson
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

      {/* Exercise Header */}
      <header className="pb-8 border-b border-stone-200">
        <div className="text-xs font-medium tracking-widest uppercase text-stone-500">
          {EXERCISE_META.moduleTitle} · {EXERCISE_META.exerciseNumber} · {EXERCISE_META.classification}
        </div>
        <h1 className="mt-3 font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-stone-950 text-balance leading-tight">
          {EXERCISE_META.title}
        </h1>
        <p className="mt-4 text-base sm:text-lg text-stone-700 leading-relaxed max-w-2xl">
          Study an annotated sample filing cover letter for a fictional civil claim, then edit,
          save on this device, and review your own practice draft without sign-in.
        </p>

        {/* Educational Example Notice */}
        <div className="mt-6 bg-[#F4F0E8] border border-stone-300/80 rounded-lg p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#1E3A8A] mt-0.5 shrink-0" aria-hidden="true" />
            <div className="text-sm text-stone-800 leading-relaxed">
              <strong className="font-semibold text-stone-950">
                {EXERCISE_META.classification}:{' '}
              </strong>
              {EXERCISE_META.scopeNotice}
            </div>
          </div>
        </div>
      </header>

      {/* Part 1: Short Sample Letter + Section-by-Section Guide */}
      <section aria-labelledby="sample-letter-heading" className="py-10 sm:py-12 border-b border-stone-200">
        <div className="max-w-2xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
            Part 1 · Annotated Sample
          </div>
          <h2
            id="sample-letter-heading"
            className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-stone-950"
          >
            Sample Filing Cover Letter
          </h2>
          <p className="mt-2 text-sm sm:text-base text-stone-600 leading-relaxed">
            {SAMPLE_LETTER.label} —{' '}
            <span className="text-stone-900 font-medium">{SAMPLE_LETTER.caseCaption}</span>. The
            numbered markers <span className="font-mono text-xs">[01]–[07]</span> correspond to the
            section guide below.
          </p>
        </div>

        <div className="mt-6 bg-white border border-stone-200 rounded-lg p-5 sm:p-8">
          <div className="text-xs font-medium uppercase tracking-widest text-stone-500 pb-4 border-b border-stone-200">
            Educational Example · Read-Only Model Letter
          </div>
          <pre className="mt-5 font-sans text-sm sm:text-[15px] text-stone-900 leading-relaxed whitespace-pre-wrap break-words">
            {SAMPLE_LETTER.text}
          </pre>
        </div>

        {/* Section-by-Section Explanations */}
        <div className="mt-8">
          <h3 className="font-serif text-xl sm:text-2xl font-medium text-stone-950">
            What Each Section Does
          </h3>
          <ol className="mt-5 divide-y divide-stone-200 bg-white border border-stone-200 rounded-lg">
            {SAMPLE_LETTER.sections.map((section) => (
              <li key={section.number} className="p-5 sm:p-6">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-xs font-semibold font-mono tabular-nums text-[#1E3A8A]">
                    [{section.number}]
                  </span>
                  <h4 className="font-serif text-lg font-medium text-stone-950">
                    {section.label}
                  </h4>
                </div>
                <p className="mt-2 text-sm text-stone-700 leading-relaxed">{section.purpose}</p>
                <p className="mt-2 text-xs sm:text-sm text-stone-600 leading-relaxed">
                  <strong className="font-semibold text-stone-900">Drafting note: </strong>
                  {section.draftingTip}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Part 2: Fictional Scenario + Editable Starter Letter + Saved on this device */}
      <section aria-labelledby="practice-draft-heading" className="py-10 sm:py-12 border-b border-stone-200">
        <div className="max-w-2xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
            Part 2 · Practice Draft · Saved on this device
          </div>
          <h2
            id="practice-draft-heading"
            className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-stone-950"
          >
            Edit Your Filing Cover Letter
          </h2>
          <p className="mt-2 text-sm sm:text-base text-stone-600 leading-relaxed">
            Use the fictional scenario below to complete the starter letter. Save one practice
            draft in this browser, refresh whenever you like, and reopen it with{' '}
            <strong className="font-semibold text-stone-900">Open Saved Draft</strong>.
          </p>
        </div>

        {/* Fictional Scenario Brief */}
        <div className="mt-6 bg-[#F4F0E8] border border-stone-200 rounded-lg p-5 sm:p-6">
          <div className="text-xs font-semibold uppercase tracking-widest text-stone-600">
            Fictional Drafting Scenario
          </div>
          <h3 className="mt-1 font-serif text-xl font-medium text-stone-950">
            {PRACTICE_SCENARIO.title}
          </h3>
          <p className="mt-2 text-sm sm:text-base text-stone-800 leading-relaxed">
            {PRACTICE_SCENARIO.summary}
          </p>
          <ul className="mt-4 space-y-2 text-sm text-stone-800 leading-relaxed">
            {PRACTICE_SCENARIO.facts.map((fact) => (
              <li key={fact} className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-2 w-1.5 h-1.5 rounded-full bg-stone-500 shrink-0"
                />
                <span>{fact}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Editable Starter Letter Area */}
        <div className="mt-6 bg-white border border-stone-200 rounded-lg p-5 sm:p-7">
          <div className="pb-4 border-b border-stone-200">
            <div className="flex items-start gap-2.5">
              <FileText className="w-5 h-5 text-[#1E3A8A] mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="cover-letter-editor"
                  className="block font-serif text-lg sm:text-xl font-medium text-stone-950"
                >
                  Practice Draft Editor (Educational Example)
                </label>
                <div className="mt-1 text-xs text-stone-600 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                  <span className="font-semibold text-stone-800">Saved on this device</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {savedDraft
                      ? `Last saved ${formatSavedTime(savedDraft.savedAt)}`
                      : 'No draft saved yet'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {matchesSavedDraft
                      ? 'Matches saved draft'
                      : isModifiedFromStarter
                        ? 'Unsaved edits in editor'
                        : 'Starter text'}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Bar: Save Draft, Open Saved Draft, Download Word (.docx), Reset */}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>Save Draft</span>
              </button>

              <button
                type="button"
                onClick={handleOpenSavedDraft}
                disabled={!savedDraft}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-stone-900 bg-white border border-stone-300 rounded-md hover:bg-stone-100 disabled:opacity-50 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
              >
                <FolderOpen className="w-4 h-4" aria-hidden="true" />
                <span>Open Saved Draft</span>
              </button>

              <button
                type="button"
                onClick={() => void handleDownloadWord()}
                disabled={downloadingDocx}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-stone-900 bg-white border border-stone-300 rounded-md hover:bg-stone-100 disabled:opacity-50 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{downloadingDocx ? 'Preparing Word File...' : 'Download Word (.docx)'}</span>
              </button>

              <button
                type="button"
                onClick={handleResetDraft}
                disabled={!isModifiedFromStarter}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-stone-800 border border-stone-300 rounded-md hover:bg-stone-100 disabled:opacity-50 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reset to Starter Text</span>
              </button>
            </div>
          </div>

          {storageError && (
            <p
              role="alert"
              className="mt-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md px-4 py-3"
            >
              {storageError}
            </p>
          )}

          {statusNotice && (
            <p
              role="status"
              className="mt-4 text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md px-4 py-3"
            >
              {statusNotice}
            </p>
          )}

          <textarea
            id="cover-letter-editor"
            rows={20}
            value={draftText}
            onChange={(event) => {
              setDraftText(event.target.value);
              if (statusNotice) setStatusNotice(null);
              if (storageError) setStorageError(null);
            }}
            spellCheck
            className="mt-4 block w-full rounded-md border border-stone-300 bg-[#FBF9F5] px-4 py-3.5 text-sm sm:text-base text-stone-950 leading-relaxed focus:bg-white focus:border-[#1E3A8A] focus:outline-2 focus:outline-offset-0 focus:outline-[#1E3A8A]"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 tabular-nums">
            <span>
              {wordCount} words · {lineCount} lines · {remainingPlaceholders} placeholders left
            </span>
            <span>
              Saved on this device (no sign-in required). Word (.docx) downloads generate locally
              from your current editor text without changing your saved draft.
            </span>
          </div>
        </div>
      </section>

      {/* Part 3: Self-Review Checklist */}
      <section aria-labelledby="review-checklist-heading" className="pt-10 sm:pt-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
              Part 3 · Review Your Draft
            </div>
            <h2
              id="review-checklist-heading"
              className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-stone-950"
            >
              Cover Letter Review Checklist
            </h2>
            <p className="mt-2 text-sm text-stone-600 leading-relaxed">
              Check your edited cover letter against each item below before considering it ready
              for registry presentation.
            </p>
          </div>

          <div className="text-xs font-medium text-stone-600 tabular-nums shrink-0">
            {completedChecklistCount} / {DRAFT_REVIEW_CHECKLIST.length} checked
          </div>
        </div>

        <div className="mt-6 bg-white border border-stone-200 rounded-lg p-5 sm:p-6">
          <ul className="divide-y divide-stone-200">
            {DRAFT_REVIEW_CHECKLIST.map((item) => {
              const isChecked = Boolean(checkedReviewItems[item.id]);
              return (
                <li key={item.id}>
                  <label className="flex items-start gap-3 py-3 cursor-pointer select-none min-h-[44px]">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleReviewItem(item.id)}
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

          {completedChecklistCount > 0 && (
            <div className="mt-4 pt-4 border-t border-stone-200 flex justify-end">
              <button
                type="button"
                onClick={() => setCheckedReviewItems({})}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] text-xs font-medium text-stone-700 hover:text-stone-950 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear Checkmarks</span>
              </button>
            </div>
          )}
        </div>

        {/* Link back to New Case Filing lesson */}
        <div className="mt-8 bg-[#F4F0E8] border border-stone-200 rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <BookOpen className="w-5 h-5 text-[#1E3A8A] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-sm font-semibold text-stone-950">
                Review Registry Intake Steps
              </div>
              <p className="mt-1 text-xs sm:text-sm text-stone-700">
                Need to double-check what registry staff look for when inspecting a new filing
                packet? Return to Lesson 01: New Case Filing.
              </p>
            </div>
          </div>
          <a
            href="#/registry/new-case-filing"
            onClick={(event) => {
              event.preventDefault();
              onOpenNewCaseFiling();
            }}
            className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] text-sm font-medium text-stone-900 bg-white border border-stone-300 rounded-md hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0"
          >
            Open New Case Filing
          </a>
        </div>
      </section>
    </article>
  );
}
