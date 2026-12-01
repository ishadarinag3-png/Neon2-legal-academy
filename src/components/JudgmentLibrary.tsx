import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ExternalLink,
  Search,
  X,
} from 'lucide-react';
import { PRACTICE_SECTIONS, type PracticeSectionId } from '../data/curriculum';
import {
  filterJudgments,
  getJudgmentCollectionCoverage,
  JUDGMENT_DECISIONS,
  JUDGMENT_LIBRARY_COVERAGE,
  type JudgmentDecision,
} from '../data/judgmentLibrary';

interface JudgmentLibraryProps {
  siteName: string;
  onBackToHome: () => void;
  onNavigateSection: (section: PracticeSectionId) => void;
  decisions?: JudgmentDecision[];
}

export function JudgmentLibrary({
  siteName,
  onBackToHome,
  onNavigateSection,
  decisions = JUDGMENT_DECISIONS,
}: JudgmentLibraryProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredDecisions = useMemo(
    () => filterJudgments(decisions, searchQuery),
    [decisions, searchQuery]
  );

  const coverage = useMemo(() => getJudgmentCollectionCoverage(decisions), [decisions]);
  const totalCount = coverage.decisionCount;
  const trimmedQuery = searchQuery.trim();
  const hasSearchQuery = trimmedQuery.length > 0;
  const otherSections = PRACTICE_SECTIONS.filter((item) => item.id !== 'judgments');

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      {/* Back Navigation */}
      <div className="mb-6">
        <a
          href="#/"
          onClick={(event) => {
            event.preventDefault();
            onBackToHome();
          }}
          className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-stone-950 transition-colors min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to {siteName} Home</span>
        </a>
      </div>

      {/* Header */}
      <header className="pb-8 border-b border-stone-200">
        <div className="text-xs font-medium tracking-widest uppercase text-stone-500">
          Module 03 · Open Without Sign-In
        </div>
        <h1 className="mt-3 font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-stone-950 text-balance leading-tight">
          Judgment Library
        </h1>
        <p className="mt-4 text-base sm:text-lg text-stone-700 leading-relaxed max-w-2xl">
          Search publicly available court decisions verified directly against official court records
          by case name, neutral citation, case number, or legal keyword.
        </p>

        {/* Coverage Note */}
        <section
          aria-labelledby="coverage-note-heading"
          className="mt-6 bg-[#F4F0E8] border border-stone-300/80 rounded-lg p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-stone-300/70">
            <h2
              id="coverage-note-heading"
              className="font-serif text-lg sm:text-xl font-semibold text-stone-950"
            >
              Coverage
            </h2>
            <span className="text-xs font-medium text-stone-600">
              Starter collection · Verified official sources
            </span>
          </div>

          <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-4 gap-x-6 pb-4 border-b border-stone-300/70">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-widest text-stone-500">
                Court Covered
              </dt>
              <dd className="mt-1 text-sm sm:text-base font-semibold text-stone-950">
                {coverage.courtName}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-widest text-stone-500">
                Decisions Included
              </dt>
              <dd className="mt-1 text-sm sm:text-base font-semibold text-stone-950 tabular-nums">
                {totalCount} {totalCount === 1 ? 'decision' : 'decisions'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-widest text-stone-500">
                Earliest Decision
              </dt>
              <dd className="mt-1 text-sm sm:text-base font-semibold text-stone-950 tabular-nums">
                {coverage.earliestDecisionDate ?? 'None yet'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-widest text-stone-500">
                Latest Decision
              </dt>
              <dd className="mt-1 text-sm sm:text-base font-semibold text-stone-950 tabular-nums">
                {coverage.latestDecisionDate ?? 'None yet'}
              </dd>
            </div>
          </dl>

          <p className="mt-4 text-xs sm:text-sm text-stone-700 leading-relaxed">
            <strong className="font-semibold text-stone-950">Starter collection: </strong>
            {JUDGMENT_LIBRARY_COVERAGE.verificationNote}{' '}
            <a
              href={JUDGMENT_LIBRARY_COVERAGE.officialPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#1E3A8A] underline underline-offset-4 decoration-stone-400 hover:decoration-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              <span>Visit official court archive (sci.gov.in)</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
          </p>
        </section>
      </header>

      {/* Search Bar */}
      <div className="py-8 border-b border-stone-200">
        <label
          htmlFor="judgment-search-input"
          className="block text-sm font-semibold text-stone-900 mb-2"
        >
          Search verified decisions
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="judgment-search-input"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Case name, citation (e.g. 2026 INSC 668), case no., or keyword..."
              disabled={totalCount === 0}
              className="w-full min-h-[44px] pl-10 pr-10 py-2.5 text-sm sm:text-base bg-white border border-stone-300 rounded-md text-stone-950 placeholder:text-stone-400 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 disabled:bg-stone-100 disabled:text-stone-500"
            />
            {hasSearchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-9 h-9 rounded-md text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
          {hasSearchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] text-sm font-medium text-stone-800 bg-white border border-stone-300 rounded-md hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              Clear Search
            </button>
          )}
        </div>

        <div
          aria-live="polite"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-stone-600"
        >
          <span className="tabular-nums">
            {totalCount === 0
              ? 'Showing 0 decisions'
              : hasSearchQuery
                ? `Showing ${filteredDecisions.length} of ${totalCount} ${
                    totalCount === 1 ? 'decision' : 'decisions'
                  } for “${trimmedQuery}”`
                : `Showing all ${totalCount} verified ${
                    totalCount === 1 ? 'decision' : 'decisions'
                  }`}
          </span>
          <span className="text-xs text-stone-500">
            Search matches case name, citation, case number, bench, or keyword
          </span>
        </div>
      </div>

      {/* Results / Empty States */}
      <div className="py-8">
        {totalCount === 0 ? (
          <div className="bg-white border border-stone-200 rounded-lg p-6 sm:p-8 text-center">
            <BookOpen className="w-7 h-7 text-stone-400 mx-auto mb-3" aria-hidden="true" />
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-stone-950">
              No Verified Decisions Published Yet
            </h2>
            <p className="mt-2 text-sm sm:text-base text-stone-600 max-w-lg mx-auto leading-relaxed">
              This library lists only decisions verified against an official court source. No
              verified entries are currently loaded for {JUDGMENT_LIBRARY_COVERAGE.courtName}.
            </p>
          </div>
        ) : filteredDecisions.length === 0 ? (
          <div
            role="status"
            className="bg-white border border-stone-200 rounded-lg p-6 sm:p-8 text-center"
          >
            <Search className="w-6 h-6 text-stone-400 mx-auto mb-3" aria-hidden="true" />
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-stone-950">
              No matching decisions found
            </h2>
            <p className="mt-2 text-sm sm:text-base text-stone-600 max-w-lg mx-auto leading-relaxed">
              No decision in the current {JUDGMENT_LIBRARY_COVERAGE.courtName} collection matched{' '}
              <span className="font-medium text-stone-900">“{trimmedQuery}”</span>. Try searching by
              party name, neutral citation (such as <span className="tabular-nums">2026 INSC 668</span>
              ), case number, or a topic keyword like <span className="font-medium">Limitation Act</span>.
            </p>
            <div className="mt-5">
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
              >
                Show All {totalCount} Decisions
              </button>
            </div>
          </div>
        ) : (
          <ol className="space-y-6">
            {filteredDecisions.map((decision, index) => (
              <li
                key={decision.id}
                className="bg-white border border-stone-200 rounded-lg p-6 sm:p-8"
              >
                {/* Quiet Metadata Kicker */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-stone-500">
                  <span className="tabular-nums text-[#1E3A8A] font-semibold">
                    0{index + 1}.
                  </span>
                  <span>{decision.court}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={decision.decisionDateIso} className="tabular-nums">
                    {decision.decisionDate}
                  </time>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums text-stone-700 font-semibold">
                    {decision.neutralCitation}
                  </span>
                </div>

                {/* Case Name */}
                <h2 className="mt-2.5 font-serif text-xl sm:text-2xl font-semibold text-stone-950 leading-snug">
                  {decision.caseName}
                </h2>

                {/* Published Reference Definition List */}
                <dl className="mt-4 pt-4 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-stone-500">
                      Neutral Citation
                    </dt>
                    <dd className="mt-0.5 font-medium text-stone-900 tabular-nums">
                      {decision.neutralCitation}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-stone-500">
                      Case Number
                    </dt>
                    <dd className="mt-0.5 font-medium text-stone-900 tabular-nums">
                      {decision.caseNumber}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-stone-500">
                      Decision Date
                    </dt>
                    <dd className="mt-0.5 font-medium text-stone-900 tabular-nums">
                      {decision.decisionDate}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-stone-500">
                      Bench
                    </dt>
                    <dd className="mt-0.5 text-stone-800">{decision.bench}</dd>
                  </div>
                </dl>

                {/* Subject & Summary */}
                <div className="mt-5 pt-4 border-t border-stone-200">
                  <div className="text-xs uppercase tracking-wider text-stone-500">
                    Subject
                  </div>
                  <p className="mt-1 text-sm sm:text-base font-medium text-stone-900 leading-relaxed">
                    {decision.subject}
                  </p>
                  <p className="mt-2 text-sm text-stone-700 leading-relaxed">
                    {decision.summary}
                  </p>
                </div>

                {/* Unboxed Keyword Line */}
                <div className="mt-4 text-xs text-stone-500 leading-relaxed">
                  <span className="font-semibold text-stone-700">Keywords: </span>
                  {decision.keywords.join(' · ')}
                </div>

                {/* Official Source Action Bar */}
                <div className="mt-6 pt-5 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4">
                  <a
                    href={decision.officialDecisionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                  >
                    <span>Open Official Decision</span>
                    <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>
                  <span className="text-xs text-stone-500">
                    {decision.officialSourceLabel} · Verified {decision.verifiedDate}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Quick cross-links to other practice areas */}
      <div className="mt-4 pt-8 border-t border-stone-200">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-stone-500 mb-4">
          Other Practice Areas
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {otherSections.map((item) => (
            <a
              key={item.id}
              href={`#/${item.id}`}
              onClick={(event) => {
                event.preventDefault();
                onNavigateSection(item.id);
              }}
              className="group bg-white border border-stone-200 rounded-lg p-5 hover:border-stone-400 transition-colors flex items-center justify-between gap-4 min-h-[44px]"
            >
              <div>
                <div className="text-xs text-stone-500 mb-1">Module {item.number}</div>
                <div className="font-serif text-lg font-medium text-stone-900 group-hover:text-[#1E3A8A] transition-colors">
                  {item.title}
                </div>
              </div>
              <ArrowRight
                className="w-4 h-4 text-stone-400 group-hover:text-[#1E3A8A] shrink-0 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
