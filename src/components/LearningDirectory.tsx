import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Scale,
} from 'lucide-react';
import { COURT_REGISTRY_ESSENTIALS_COURSE } from '../data/courses';
import { JUDGMENT_DECISIONS, JUDGMENT_LIBRARY_COVERAGE } from '../data/judgmentLibrary';
import {
  OFFICIAL_COURT_RESOURCES,
  OFFICIAL_COURT_RESOURCES_META,
} from '../data/officialCourtResources';

interface LearningDirectoryProps {
  siteName: string;
  onBackToHome: () => void;
  onOpenCourses: () => void;
  onOpenNewCaseFiling: () => void;
  onOpenFilingChecklist: () => void;
  onOpenFilingCoverLetter: () => void;
  onOpenJudgmentLibrary: () => void;
}

export function LearningDirectory({
  siteName,
  onBackToHome,
  onOpenCourses,
  onOpenNewCaseFiling,
  onOpenFilingChecklist,
  onOpenFilingCoverLetter,
  onOpenJudgmentLibrary,
}: LearningDirectoryProps) {
  const decisionCount = JUDGMENT_DECISIONS.length;
  const featuredCourse = COURT_REGISTRY_ESSENTIALS_COURSE;

  const juniorAdvocateLinks = [
    {
      number: '01',
      title: 'New Case Filing',
      href: '#/registry/new-case-filing',
      category: 'Court Registry Procedures · Lesson 01',
      description:
        'Review the five-step intake workflow: receiving a filing, checking documents and fees, recording defects, handling resubmissions, registering accepted cases, and identifying judicial referrals.',
      actionLabel: 'Open New Case Filing',
      icon: Scale,
      onClick: onOpenNewCaseFiling,
    },
    {
      number: '02',
      title: 'Filing Checklist',
      href: '#/registry/new-case-filing/checklist',
      category: 'Desk Reference · Downloadable (.txt)',
      description:
        'Jump straight to the 12-item New Case Filing checklist inside Lesson 01 to verify intake readiness step by step or download a plain-text copy.',
      actionLabel: 'Open Filing Checklist',
      icon: ClipboardCheck,
      onClick: onOpenFilingChecklist,
    },
    {
      number: '03',
      title: 'Filing Cover Letter Exercise',
      href: '#/drafting/filing-cover-letter',
      category: 'Legal Drafting Practice · Exercise 01',
      description:
        'Inspect an annotated filing cover letter, edit the starter draft in your browser, save a practice copy on this device, and download a Word (.docx) file.',
      actionLabel: 'Open Filing Cover Letter',
      icon: FileText,
      onClick: onOpenFilingCoverLetter,
    },
    {
      number: '04',
      title: 'Judgment Library',
      href: '#/judgments',
      category: `${JUDGMENT_LIBRARY_COVERAGE.courtName} · ${decisionCount} Verified ${
        decisionCount === 1 ? 'Decision' : 'Decisions'
      }`,
      description:
        'Search verified court decisions by case name, neutral citation, case number, or keyword and open the official published PDF directly on sci.gov.in.',
      actionLabel: 'Open Judgment Library',
      icon: BookOpen,
      onClick: onOpenJudgmentLibrary,
    },
  ];

  const lawStudentSteps = [
    {
      step: 'Step 01',
      title: 'Read New Case Filing',
      href: '#/registry/new-case-filing',
      guidance:
        'Start with the core registry lesson to understand how court staff receive new filings, spot formal defects, and separate administrative intake from judicial decisions. Complete the short practice exercise at the end.',
      actionLabel: 'Start Step 01: Read New Case Filing',
      onClick: onOpenNewCaseFiling,
    },
    {
      step: 'Step 02',
      title: 'Practise Drafting the Cover Letter',
      href: '#/drafting/filing-cover-letter',
      guidance:
        'Next, study the annotated sample Filing Cover Letter to see what each section does. Edit the fictional starter draft, check your work against the review checklist, save your draft on this device, and export a Word (.docx) copy.',
      actionLabel: 'Start Step 02: Practise Filing Cover Letter',
      onClick: onOpenFilingCoverLetter,
    },
    {
      step: 'Step 03',
      title: 'Find and Read a Judgment',
      href: '#/judgments',
      guidance:
        'Finish by opening the Judgment Library. Search for a verified Supreme Court of India decision by party name, neutral citation, case number, or keyword, then open the official PDF from sci.gov.in to read how the court structures its reasoning.',
      actionLabel: 'Start Step 03: Open Judgment Library',
      onClick: onOpenJudgmentLibrary,
    },
  ];

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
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
          Guided Pathways · Open Without Sign-In
        </div>
        <h1 className="mt-3 font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-stone-950 text-balance leading-tight">
          Learning Directory
        </h1>
        <p className="mt-4 text-base sm:text-lg text-stone-700 leading-relaxed max-w-2xl">
          Direct entry points for Junior Advocates who need practical registry and research tools
          right away, and a three-step study sequence for Law Students building foundational
          court-practice habits.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-stone-600">
          <span>2 study tracks</span>
          <span aria-hidden="true">·</span>
          <span>
            {OFFICIAL_COURT_RESOURCES.length} official {OFFICIAL_COURT_RESOURCES_META.courtName}{' '}
            resources
          </span>
          <span aria-hidden="true">·</span>
          <span>Open without sign-in</span>
        </div>

        {/* Quick In-Page Jump Links */}
        <nav
          aria-label="Directory sections"
          className="mt-6 pt-5 border-t border-stone-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium"
        >
          <a
            href="#junior-advocates"
            onClick={(event) => {
              event.preventDefault();
              document
                .getElementById('junior-advocates')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="inline-flex items-center min-h-[44px] text-[#1E3A8A] hover:text-[#172E6E] underline underline-offset-4 decoration-stone-300 hover:decoration-[#1E3A8A] transition-colors whitespace-nowrap"
          >
            Junior Advocates
          </a>
          <a
            href="#law-students"
            onClick={(event) => {
              event.preventDefault();
              document
                .getElementById('law-students')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="inline-flex items-center min-h-[44px] text-[#1E3A8A] hover:text-[#172E6E] underline underline-offset-4 decoration-stone-300 hover:decoration-[#1E3A8A] transition-colors whitespace-nowrap"
          >
            Law Students
          </a>
          <a
            href="#official-court-resources"
            onClick={(event) => {
              event.preventDefault();
              document
                .getElementById('official-court-resources')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="inline-flex items-center min-h-[44px] text-[#1E3A8A] hover:text-[#172E6E] underline underline-offset-4 decoration-stone-300 hover:decoration-[#1E3A8A] transition-colors whitespace-nowrap"
          >
            Official Court Resources
          </a>
          <a
            href="#/courses"
            onClick={(event) => {
              event.preventDefault();
              onOpenCourses();
            }}
            className="inline-flex items-center gap-1.5 min-h-[44px] text-[#1E3A8A] hover:text-[#172E6E] underline underline-offset-4 decoration-stone-300 hover:decoration-[#1E3A8A] transition-colors whitespace-nowrap"
          >
            <span>Courses</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>
        </nav>

        {/* Structured Course Offer Callout */}
        <div className="mt-6 bg-[#F4F0E8] border border-stone-300/80 rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
              Structured Course Preview · Free Sample Available
            </div>
            <h2 className="mt-1 font-serif text-xl sm:text-2xl font-semibold text-stone-950">
              {featuredCourse.title}
            </h2>
            <p className="mt-1.5 text-sm text-stone-700 leading-relaxed">
              Review the syllabus, try the free sample lesson, or test the ₹1,499 Razorpay Test Mode
              checkout flow for junior advocates and law students.
            </p>
          </div>
          <a
            href="#/courses"
            onClick={(event) => {
              event.preventDefault();
              onOpenCourses();
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
          >
            <span>View Courses</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </header>

      {/* Group 1: Junior Advocates */}
      <section
        id="junior-advocates"
        aria-labelledby="junior-advocates-heading"
        className="scroll-mt-20 py-10 sm:py-12 border-b border-stone-200"
      >
        <div className="max-w-2xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
            Track 01 · Practical Quick Access
          </div>
          <h2
            id="junior-advocates-heading"
            className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-stone-950"
          >
            Junior Advocates
          </h2>
          <p className="mt-2 text-sm sm:text-base text-stone-700 leading-relaxed">
            Jump straight to the registry procedure guide, filing checklist, cover letter drafting
            workspace, or verified judgment search.
          </p>
        </div>

        <div className="mt-7 grid grid-cols-1 md:grid-cols-2 gap-6">
          {juniorAdvocateLinks.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="bg-white border border-stone-200 rounded-lg p-6 flex flex-col justify-between hover:border-stone-400 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs font-medium text-stone-500">
                    <span className="tabular-nums">
                      {item.number}. {item.category}
                    </span>
                    <Icon className="w-4 h-4 text-[#1E3A8A] shrink-0" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 font-serif text-xl sm:text-2xl font-semibold text-stone-950">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-stone-700 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-stone-200">
                  <a
                    href={item.href}
                    onClick={(event) => {
                      event.preventDefault();
                      item.onClick();
                    }}
                    className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-[#1E3A8A] hover:text-[#172E6E] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
                  >
                    <span>{item.actionLabel}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Group 2: Law Students */}
      <section
        id="law-students"
        aria-labelledby="law-students-heading"
        className="scroll-mt-20 py-10 sm:py-12 border-b border-stone-200"
      >
        <div className="max-w-2xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
            Track 02 · Recommended Study Order
          </div>
          <h2
            id="law-students-heading"
            className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-stone-950"
          >
            Law Students
          </h2>
          <p className="mt-2 text-sm sm:text-base text-stone-700 leading-relaxed">
            Follow these three steps in order to connect court filing rules, practical legal
            drafting, and primary judgment reading.
          </p>
        </div>

        <ol className="mt-7 space-y-5">
          {lawStudentSteps.map((item) => (
            <li
              key={item.step}
              className="bg-white border border-stone-200 rounded-lg p-6 sm:p-7"
            >
              <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A] tabular-nums">
                {item.step}
              </div>
              <h3 className="mt-2 font-serif text-xl sm:text-2xl font-semibold text-stone-950">
                {item.title}
              </h3>
              <p className="mt-2.5 text-sm sm:text-base text-stone-700 leading-relaxed max-w-3xl">
                {item.guidance}
              </p>
              <div className="mt-5 pt-4 border-t border-stone-200">
                <a
                  href={item.href}
                  onClick={(event) => {
                    event.preventDefault();
                    item.onClick();
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors sm:whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Group 3: Official Court Resources */}
      <section
        id="official-court-resources"
        aria-labelledby="official-court-resources-heading"
        className="scroll-mt-20 pt-10 sm:pt-12"
      >
        <div className="max-w-2xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
            Official Sources · Applies to {OFFICIAL_COURT_RESOURCES_META.courtName}
          </div>
          <h2
            id="official-court-resources-heading"
            className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-stone-950"
          >
            Official Court Resources
          </h2>
          <p className="mt-2 text-sm sm:text-base text-stone-700 leading-relaxed">
            Verified rules, practice directions, and official forms published directly by the{' '}
            <strong className="font-semibold text-stone-950">
              {OFFICIAL_COURT_RESOURCES_META.courtName}
            </strong>
            .
          </p>
        </div>

        {/* Jurisdiction Applicability Notice */}
        <div className="mt-6 bg-[#F4F0E8] border border-stone-300/80 rounded-lg p-5">
          <p className="text-xs sm:text-sm text-stone-800 leading-relaxed">
            <strong className="font-semibold text-stone-950">
              Court applicability ({OFFICIAL_COURT_RESOURCES_META.courtName}):{' '}
            </strong>
            {OFFICIAL_COURT_RESOURCES_META.scopeNotice}
          </p>
        </div>

        <ol className="mt-7 space-y-5">
          {OFFICIAL_COURT_RESOURCES.map((resource, index) => (
            <li
              key={resource.id}
              className="bg-white border border-stone-200 rounded-lg p-6 sm:p-7"
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-stone-500">
                <span className="tabular-nums font-semibold text-[#1E3A8A]">0{index + 1}.</span>
                <span>{resource.resourceType}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-stone-700">
                  Applies to: {resource.court}
                </span>
              </div>

              <h3 className="mt-2 font-serif text-xl sm:text-2xl font-semibold text-stone-950">
                {resource.title}
              </h3>

              <dl className="mt-4 pt-4 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                <div>
                  <dt className="text-xs uppercase tracking-wider text-stone-500">
                    Court It Applies To
                  </dt>
                  <dd className="mt-0.5 font-semibold text-stone-950">{resource.court}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wider text-stone-500">
                    Official Publisher
                  </dt>
                  <dd className="mt-0.5 font-medium text-stone-800">
                    {resource.officialSourceLabel}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 text-sm sm:text-base text-stone-700 leading-relaxed max-w-3xl">
                {resource.summary}
              </p>

              <div className="mt-5 pt-4 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4">
                <a
                  href={resource.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                >
                  <span>Open Official Source</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
                <span className="text-xs text-stone-500">
                  Verified against sci.gov.in · {resource.verifiedDate}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </section>
  );
}
