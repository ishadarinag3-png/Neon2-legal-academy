import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, FileText, Menu, Scale, X } from 'lucide-react';
import { CoursesPage } from './components/CoursesPage';
import { FilingCoverLetterExercise } from './components/FilingCoverLetterExercise';
import { JudgmentLibrary } from './components/JudgmentLibrary';
import { LearningDirectory } from './components/LearningDirectory';
import { NewCaseFilingLesson } from './components/NewCaseFilingLesson';
import { OwnerDashboard } from './components/OwnerDashboard';
import { PremiumPracticeLesson } from './components/PremiumPracticeLesson';
import { StagingReviewGate } from './components/StagingReviewGate';
import {
  PRACTICE_SECTIONS,
  STUDY_PILLARS,
  type PracticeSectionId,
  type SectionId,
} from './data/curriculum';
import { EXERCISE_META } from './data/filingCoverLetterExercise';
import { LESSON_META } from './data/newCaseFilingLesson';
import {
  fetchSiteSettings,
  getDefaultSiteSettings,
  type SiteSettingsRecord,
} from './lib/siteSettings';

type AppRoute =
  | { section: SectionId; detailSlug?: never; focusSection?: never }
  | { section: 'registry'; detailSlug: 'new-case-filing'; focusSection?: 'checklist' }
  | { section: 'drafting'; detailSlug: 'filing-cover-letter'; focusSection?: never }
  | { section: 'courses'; detailSlug: 'filing-defects-drill'; focusSection?: never };

function parseRouteFromHash(hash: string): AppRoute {
  const cleaned = hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (cleaned === 'courses/court-registry-essentials/lessons/filing-defects-drill') {
    return { section: 'courses', detailSlug: 'filing-defects-drill' };
  }
  if (cleaned === 'registry/new-case-filing/checklist') {
    return { section: 'registry', detailSlug: 'new-case-filing', focusSection: 'checklist' };
  }
  if (cleaned === 'registry/new-case-filing') {
    return { section: 'registry', detailSlug: 'new-case-filing' };
  }
  if (cleaned === 'drafting/filing-cover-letter') {
    return { section: 'drafting', detailSlug: 'filing-cover-letter' };
  }
  if (
    cleaned === 'registry' ||
    cleaned === 'drafting' ||
    cleaned === 'judgments' ||
    cleaned === 'directory' ||
    cleaned === 'courses' ||
    cleaned === 'owner'
  ) {
    return { section: cleaned };
  }
  return { section: 'home' };
}

function getSectionIcon(id: PracticeSectionId) {
  switch (id) {
    case 'registry':
      return Scale;
    case 'drafting':
      return FileText;
    case 'judgments':
      return BookOpen;
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseRouteFromHash(window.location.hash) : { section: 'home' }
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [siteSettings, setSiteSettings] = useState<SiteSettingsRecord>(() =>
    getDefaultSiteSettings()
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRouteFromHash(window.location.hash));
      setMobileMenuOpen(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let active = true;
    fetchSiteSettings()
      .then((nextSettings) => {
        if (active) {
          setSiteSettings(nextSettings);
        }
      })
      .catch((error) => {
        console.error('Failed to load site settings:', error);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (route.detailSlug === 'new-case-filing') {
      document.title = `${LESSON_META.title} · ${siteSettings.siteName}`;
    } else if (route.detailSlug === 'filing-cover-letter') {
      document.title = `${EXERCISE_META.title} · ${siteSettings.siteName}`;
    } else if (route.detailSlug === 'filing-defects-drill') {
      document.title = `Defect Notice & Resubmission Drill · ${siteSettings.siteName}`;
    } else if (route.section === 'judgments') {
      document.title = `Judgment Library · ${siteSettings.siteName}`;
    } else if (route.section === 'directory') {
      document.title = `Learning Directory · ${siteSettings.siteName}`;
    } else if (route.section === 'courses') {
      document.title = `Courses · ${siteSettings.siteName}`;
    } else {
      document.title = siteSettings.siteName;
    }
  }, [siteSettings.siteName, route.detailSlug, route.section]);

  const navigateTo = (
    section: SectionId,
    detailSlug?: 'new-case-filing' | 'filing-cover-letter' | 'filing-defects-drill',
    focusSection?: 'checklist'
  ) => {
    let nextHash = section === 'home' ? '#/' : `#/${section}`;
    let nextRoute: AppRoute = { section };

    if (section === 'registry' && detailSlug === 'new-case-filing') {
      nextHash =
        focusSection === 'checklist'
          ? '#/registry/new-case-filing/checklist'
          : '#/registry/new-case-filing';
      nextRoute = {
        section: 'registry',
        detailSlug: 'new-case-filing',
        focusSection,
      };
    } else if (section === 'drafting' && detailSlug === 'filing-cover-letter') {
      nextHash = '#/drafting/filing-cover-letter';
      nextRoute = { section: 'drafting', detailSlug: 'filing-cover-letter' };
    } else if (section === 'courses' && detailSlug === 'filing-defects-drill') {
      nextHash = '#/courses/court-registry-essentials/lessons/filing-defects-drill';
      nextRoute = { section: 'courses', detailSlug: 'filing-defects-drill' };
    }

    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }

    setRoute(nextRoute);
    setMobileMenuOpen(false);
    if (focusSection !== 'checklist') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activeSection = route.section;
  const currentModule =
    activeSection === 'home' ||
    activeSection === 'owner' ||
    activeSection === 'directory' ||
    activeSection === 'courses'
      ? null
      : PRACTICE_SECTIONS.find((section) => section.id === activeSection) ?? null;

  const siteName = siteSettings.siteName;

  return (
    <StagingReviewGate siteName={siteName}>
      <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#FBF9F5]/95 border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#/"
            onClick={(event) => {
              event.preventDefault();
              navigateTo('home');
            }}
            className="font-serif text-xl font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0 max-w-[220px] sm:max-w-[280px] truncate focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
          >
            {siteName}
          </a>

          {/* Zone 2: Primary Text Navigation */}
          <nav
            aria-label="Primary"
            className="hidden xl:flex items-center gap-5 text-sm font-medium text-stone-600"
          >
            <a
              href="#/"
              onClick={(event) => {
                event.preventDefault();
                navigateTo('home');
              }}
              aria-current={activeSection === 'home' ? 'page' : undefined}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeSection === 'home'
                  ? 'text-stone-950 border-[#1E3A8A]'
                  : 'border-transparent hover:text-stone-950 hover:border-stone-300'
              }`}
            >
              Home
            </a>
            <a
              href="#/directory"
              onClick={(event) => {
                event.preventDefault();
                navigateTo('directory');
              }}
              aria-current={activeSection === 'directory' ? 'page' : undefined}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeSection === 'directory'
                  ? 'text-stone-950 border-[#1E3A8A]'
                  : 'border-transparent hover:text-stone-950 hover:border-stone-300'
              }`}
            >
              Learning Directory
            </a>
            <a
              href="#/courses"
              onClick={(event) => {
                event.preventDefault();
                navigateTo('courses');
              }}
              aria-current={activeSection === 'courses' ? 'page' : undefined}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeSection === 'courses'
                  ? 'text-stone-950 border-[#1E3A8A]'
                  : 'border-transparent hover:text-stone-950 hover:border-stone-300'
              }`}
            >
              Courses
            </a>
            {PRACTICE_SECTIONS.map((section) => {
              const isActive = activeSection === section.id;
              return (
                <a
                  key={section.id}
                  href={`#/${section.id}`}
                  onClick={(event) => {
                    event.preventDefault();
                    navigateTo(section.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    isActive
                      ? 'text-stone-950 border-[#1E3A8A]'
                      : 'border-transparent hover:text-stone-950 hover:border-stone-300'
                  }`}
                >
                  {section.navLabel}
                </a>
              );
            })}
            <a
              href="#/owner"
              onClick={(event) => {
                event.preventDefault();
                navigateTo('owner');
              }}
              aria-current={activeSection === 'owner' ? 'page' : undefined}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeSection === 'owner'
                  ? 'text-stone-950 border-[#1E3A8A]'
                  : 'border-transparent hover:text-stone-950 hover:border-stone-300'
              }`}
            >
              Owner
            </a>
          </nav>

          {/* Zone 3: Primary Action & Mobile Drawer Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#/registry"
              onClick={(event) => {
                event.preventDefault();
                navigateTo('registry');
              }}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              Start Curriculum
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="xl:hidden inline-flex items-center justify-center w-11 h-11 rounded-md border border-stone-300 text-stone-800 hover:bg-stone-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            id="mobile-navigation"
            aria-label="Mobile"
            className="xl:hidden border-t border-stone-200 bg-white px-4 py-4"
          >
            <div className="flex flex-col gap-1">
              <a
                href="#/"
                onClick={(event) => {
                  event.preventDefault();
                  navigateTo('home');
                }}
                aria-current={activeSection === 'home' ? 'page' : undefined}
                className={`px-3 py-3 rounded-md text-base font-medium transition-colors ${
                  activeSection === 'home'
                    ? 'bg-stone-100 text-stone-950'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                Home
              </a>
              <a
                href="#/directory"
                onClick={(event) => {
                  event.preventDefault();
                  navigateTo('directory');
                }}
                aria-current={activeSection === 'directory' ? 'page' : undefined}
                className={`px-3 py-3 rounded-md text-base font-medium transition-colors ${
                  activeSection === 'directory'
                    ? 'bg-stone-100 text-stone-950'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                Learning Directory
              </a>
              <a
                href="#/courses"
                onClick={(event) => {
                  event.preventDefault();
                  navigateTo('courses');
                }}
                aria-current={activeSection === 'courses' ? 'page' : undefined}
                className={`px-3 py-3 rounded-md text-base font-medium transition-colors ${
                  activeSection === 'courses'
                    ? 'bg-stone-100 text-stone-950'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                Courses
              </a>
              {PRACTICE_SECTIONS.map((section) => {
                const isActive = activeSection === section.id;
                return (
                  <a
                    key={section.id}
                    href={`#/${section.id}`}
                    onClick={(event) => {
                      event.preventDefault();
                      navigateTo(section.id);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`px-3 py-3 rounded-md text-base font-medium transition-colors ${
                      isActive
                        ? 'bg-stone-100 text-stone-950'
                        : 'text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {section.title}
                  </a>
                );
              })}
              <a
                href="#/owner"
                onClick={(event) => {
                  event.preventDefault();
                  navigateTo('owner');
                }}
                aria-current={activeSection === 'owner' ? 'page' : undefined}
                className={`px-3 py-3 rounded-md text-base font-medium transition-colors ${
                  activeSection === 'owner'
                    ? 'bg-stone-100 text-stone-950'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                Owner Dashboard
              </a>
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeSection === 'owner' ? (
          <OwnerDashboard
            siteSettings={siteSettings}
            onSettingsSaved={setSiteSettings}
            onNavigateHome={() => navigateTo('home')}
          />
        ) : route.section === 'directory' ? (
          <LearningDirectory
            siteName={siteName}
            onBackToHome={() => navigateTo('home')}
            onOpenCourses={() => navigateTo('courses')}
            onOpenNewCaseFiling={() => navigateTo('registry', 'new-case-filing')}
            onOpenFilingChecklist={() => navigateTo('registry', 'new-case-filing', 'checklist')}
            onOpenFilingCoverLetter={() => navigateTo('drafting', 'filing-cover-letter')}
            onOpenJudgmentLibrary={() => navigateTo('judgments')}
          />
        ) : route.section === 'courses' && route.detailSlug === 'filing-defects-drill' ? (
          <PremiumPracticeLesson
            siteName={siteName}
            courseId="court-registry-essentials"
            lessonSlug="filing-defects-drill"
            onBackToCourses={() => navigateTo('courses')}
            onOpenFreeSample={() => navigateTo('registry', 'new-case-filing')}
            onBackToHome={() => navigateTo('home')}
          />
        ) : route.section === 'courses' ? (
          <CoursesPage
            siteName={siteName}
            onBackToHome={() => navigateTo('home')}
            onOpenLearningDirectory={() => navigateTo('directory')}
            onOpenFreeSample={() => navigateTo('registry', 'new-case-filing')}
            onOpenPremiumLesson={() => navigateTo('courses', 'filing-defects-drill')}
            onOpenFilingCoverLetter={() => navigateTo('drafting', 'filing-cover-letter')}
            onOpenJudgmentLibrary={() => navigateTo('judgments')}
          />
        ) : route.section === 'registry' && route.detailSlug === 'new-case-filing' ? (
          <NewCaseFilingLesson
            siteName={siteName}
            onBackToRegistry={() => navigateTo('registry')}
            onBackToHome={() => navigateTo('home')}
            onOpenFilingCoverLetter={() => navigateTo('drafting', 'filing-cover-letter')}
            focusSection={route.focusSection}
          />
        ) : route.section === 'drafting' && route.detailSlug === 'filing-cover-letter' ? (
          <FilingCoverLetterExercise
            siteName={siteName}
            onBackToDrafting={() => navigateTo('drafting')}
            onOpenNewCaseFiling={() => navigateTo('registry', 'new-case-filing')}
            onBackToHome={() => navigateTo('home')}
          />
        ) : route.section === 'judgments' ? (
          <JudgmentLibrary
            siteName={siteName}
            onBackToHome={() => navigateTo('home')}
            onNavigateSection={(section) => navigateTo(section)}
          />
        ) : currentModule ? (
          <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
            <a
              href="#/"
              onClick={(event) => {
                event.preventDefault();
                navigateTo('home');
              }}
              className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-stone-950 transition-colors mb-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to {siteName} Home</span>
            </a>

            <div className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-3">
              Module {currentModule.number} · {currentModule.scopeNote}
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-stone-950 text-balance leading-tight">
              {currentModule.title}
            </h1>

            <p className="mt-5 text-base sm:text-lg text-stone-700 leading-relaxed max-w-2xl">
              {currentModule.summary}
            </p>

            {currentModule.id === 'registry' ? (
              /* Court Registry Procedures Active Lesson Catalog (Stage 3) */
              <div className="mt-10 bg-white border border-stone-200 rounded-lg p-6 sm:p-8">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5 border-b border-stone-200">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
                      {LESSON_META.lessonNumber} · {LESSON_META.classification}
                    </div>
                    <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-stone-950">
                      {LESSON_META.title}
                    </h2>
                  </div>
                  <span className="text-xs font-medium text-stone-600 whitespace-nowrap">
                    No sign-in required
                  </span>
                </div>

                <p className="mt-4 text-sm sm:text-base text-stone-700 leading-relaxed max-w-2xl">
                  Walk through how court registry staff receive a filing, check documents and fee
                  status, record administrative defects, handle a corrected resubmission, register
                  an accepted case, and refer matters requiring judicial authority.
                </p>

                <ul className="mt-5 space-y-2 text-sm text-stone-700">
                  <li>01. Five-step intake, defect, resubmission, and registration workflow</li>
                  <li>02. Clear triggers for referring a matter to a judicial officer</li>
                  <li>03. Fictional worked example, downloadable checklist, and practice exercise</li>
                </ul>

                <div className="mt-7 pt-6 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4">
                  <a
                    href="#/registry/new-case-filing"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateTo('registry', 'new-case-filing');
                    }}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors sm:whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                  >
                    <span>Open Lesson: New Case Filing</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <span className="text-xs text-stone-500">
                    General practice example · Local rules vary by court
                  </span>
                </div>
              </div>
            ) : currentModule.id === 'drafting' ? (
              /* Legal Drafting Practice Active Exercise Catalog (Stage 4A) */
              <div className="mt-10 bg-white border border-stone-200 rounded-lg p-6 sm:p-8">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5 border-b border-stone-200">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
                      {EXERCISE_META.exerciseNumber} · {EXERCISE_META.classification}
                    </div>
                    <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-stone-950">
                      {EXERCISE_META.title}
                    </h2>
                  </div>
                  <span className="text-xs font-medium text-stone-600 whitespace-nowrap">
                    No sign-in required
                  </span>
                </div>

                <p className="mt-4 text-sm sm:text-base text-stone-700 leading-relaxed max-w-2xl">
                  Review an annotated sample cover letter for a fictional court filing, edit the
                  starter draft, save one practice draft on this device, and reopen it after
                  refreshing.
                </p>

                <ul className="mt-5 space-y-2 text-sm text-stone-700">
                  <li>01. Annotated sample filing cover letter with 7-part structural guide</li>
                  <li>02. Fictional drafting scenario and editable starter letter</li>
                  <li>03. Save Draft (Saved on this device), Download Word (.docx), Reset, and review checklist</li>
                </ul>

                <div className="mt-7 pt-6 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4">
                  <a
                    href="#/drafting/filing-cover-letter"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateTo('drafting', 'filing-cover-letter');
                    }}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors sm:whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                  >
                    <span>Open Exercise: Filing Cover Letter</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <span className="text-xs text-stone-500">
                    Educational example · Saved on this device · Word (.docx) export
                  </span>
                </div>
              </div>
            ) : (
              /* Planned Module (Stage 5: Judgment Library) */
              <div className="mt-10 bg-white border border-stone-200 rounded-lg p-6 sm:p-8">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5 border-b border-stone-200">
                  <h2 className="font-serif text-xl sm:text-2xl font-medium text-stone-900">
                    Planned Module Content
                  </h2>
                  <span className="text-xs font-medium tracking-wide text-stone-500">
                    Scheduled for {currentModule.plannedStage}
                  </span>
                </div>

                <ul className="mt-6 space-y-4">
                  {currentModule.upcomingItems.map((item, index) => (
                    <li key={item} className="flex items-start gap-4 text-stone-700 leading-relaxed">
                      <span className="text-xs font-semibold tabular-nums text-[#1E3A8A] pt-1 shrink-0">
                        0{index + 1}.
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 pt-6 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm text-stone-600">
                    Navigation and layout are active. Full interactive features will be added in{' '}
                    {currentModule.plannedStage}.
                  </p>
                  <a
                    href="#/"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateTo('home');
                    }}
                    className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-stone-900 border border-stone-300 rounded-md hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0"
                  >
                    Return to Overview
                  </a>
                </div>
              </div>
            )}

            {/* Quick cross-links to the other two sections */}
            <div className="mt-10 pt-8 border-t border-stone-200">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-stone-500 mb-4">
                Other Practice Areas
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {PRACTICE_SECTIONS.filter((item) => item.id !== currentModule.id).map((item) => (
                  <a
                    key={item.id}
                    href={`#/${item.id}`}
                    onClick={(event) => {
                      event.preventDefault();
                      navigateTo(item.id);
                    }}
                    className="group bg-white border border-stone-200 rounded-lg p-5 hover:border-stone-400 transition-colors flex items-center justify-between gap-4"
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
        ) : (
          <>
            {/* Hero Section */}
            <section className="border-b border-stone-200">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
                <div className="max-w-3xl">
                  <div className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-4">
                    Practical Legal Training · English Edition
                  </div>
                  <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-stone-950 text-balance leading-[1.12]">
                    {siteSettings.homepageHeading}
                  </h1>
                  <p className="mt-6 text-base sm:text-lg text-stone-700 leading-relaxed max-w-2xl whitespace-pre-line">
                    {siteSettings.homepageIntro}
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                    <a
                      href="#/registry"
                      onClick={(event) => {
                        event.preventDefault();
                        navigateTo('registry');
                      }}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm sm:text-base font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors sm:whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                    >
                      <span>Explore Court Registry Procedures</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </a>
                    <a
                      href="#/judgments"
                      onClick={(event) => {
                        event.preventDefault();
                        navigateTo('judgments');
                      }}
                      className="text-sm sm:text-base font-medium text-stone-800 hover:text-[#1E3A8A] underline underline-offset-4 decoration-stone-300 hover:decoration-[#1E3A8A] transition-colors whitespace-nowrap shrink-0"
                    >
                      Browse Judgment Library
                    </a>
                  </div>

                  <div className="mt-10 pt-6 border-t border-stone-200 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-stone-600">
                    <span>3 core practice areas</span>
                    <span aria-hidden="true">·</span>
                    <span>Official procedural sources</span>
                    <span aria-hidden="true">·</span>
                    <span>Fictional drafting exercises</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Learning Directory Highlight Section */}
            <section
              aria-labelledby="learning-directory-home-heading"
              className="border-b border-stone-200 bg-[#F4F0E8]"
            >
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                  <div className="max-w-2xl">
                    <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
                      Guided Pathways · Open Without Sign-In
                    </div>
                    <h2
                      id="learning-directory-home-heading"
                      className="mt-2 font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-stone-950"
                    >
                      Learning Directory for Junior Advocates &amp; Law Students
                    </h2>
                    <p className="mt-3 text-sm sm:text-base text-stone-700 leading-relaxed">
                      Choose your role to jump straight to filing checklists, cover letter
                      drafting, and verified Supreme Court of India judgments—or follow a
                      step-by-step study order designed for law students.
                    </p>
                  </div>

                  <div className="shrink-0">
                    <a
                      href="#/directory"
                      onClick={(event) => {
                        event.preventDefault();
                        navigateTo('directory');
                      }}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-sm sm:text-base font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors sm:whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                    >
                      <span>Open Learning Directory</span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-stone-300/80 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white border border-stone-200 rounded-lg p-5 sm:p-6">
                    <div className="text-xs font-semibold uppercase tracking-widest text-stone-500">
                      Track 01 · Quick Access
                    </div>
                    <h3 className="mt-1.5 font-serif text-xl font-semibold text-stone-950">
                      Junior Advocates
                    </h3>
                    <p className="mt-2 text-sm text-stone-700 leading-relaxed">
                      Direct links to New Case Filing, the Filing Checklist, the Filing Cover
                      Letter drafting workspace, and the Judgment Library.
                    </p>
                  </div>

                  <div className="bg-white border border-stone-200 rounded-lg p-5 sm:p-6">
                    <div className="text-xs font-semibold uppercase tracking-widest text-stone-500">
                      Track 02 · 3-Step Order
                    </div>
                    <h3 className="mt-1.5 font-serif text-xl font-semibold text-stone-950">
                      Law Students
                    </h3>
                    <p className="mt-2 text-sm text-stone-700 leading-relaxed">
                      Follow a clear sequence: read New Case Filing, practise drafting the cover
                      letter, then find and read a verified judgment.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Core Practice Areas — Asymmetric Institutional Grid */}
            <section
              aria-labelledby="practice-areas-heading"
              className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-stone-200">
                <div>
                  <h2
                    id="practice-areas-heading"
                    className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-stone-950"
                  >
                    Core Practice Areas
                  </h2>
                  <p className="mt-2 text-sm sm:text-base text-stone-600 max-w-2xl">
                    Select a section below to open its workspace and review the structured curriculum.
                  </p>
                </div>
                <div className="text-xs font-medium tracking-wide text-stone-500 whitespace-nowrap shrink-0">
                  Court Registry · Drafting · Judgments
                </div>
              </div>

              <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
                {PRACTICE_SECTIONS.map((section) => {
                  const Icon = getSectionIcon(section.id);
                  const isFeatured = Boolean(section.featured);

                  return (
                    <article
                      key={section.id}
                      className={`bg-white border border-stone-200 rounded-lg p-6 sm:p-8 flex flex-col justify-between transition-colors hover:border-stone-400 ${
                        isFeatured ? 'lg:col-span-2' : ''
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-4 text-xs font-medium text-stone-500">
                          <span className="tabular-nums tracking-widest uppercase">
                            {section.number}. {section.navLabel}
                          </span>
                          <Icon className="w-5 h-5 text-[#1E3A8A] shrink-0" aria-hidden="true" />
                        </div>

                        <h3 className="mt-4 font-serif text-2xl sm:text-3xl font-semibold text-stone-950 tracking-tight">
                          {section.title}
                        </h3>

                        <p
                          className={`mt-3 text-sm sm:text-base text-stone-700 leading-relaxed ${
                            isFeatured ? 'max-w-3xl' : ''
                          }`}
                        >
                          {section.summary}
                        </p>

                        <p className="mt-4 text-xs text-stone-500">{section.scopeNote}</p>
                      </div>

                      <div className="mt-8 pt-5 border-t border-stone-200 flex items-center justify-between gap-4">
                        <a
                          href={`#/${section.id}`}
                          onClick={(event) => {
                            event.preventDefault();
                            navigateTo(section.id);
                          }}
                          className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E3A8A] hover:text-[#172E6E] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
                        >
                          <span>{section.actionLabel}</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </a>
                        <span className="text-xs text-stone-500 whitespace-nowrap shrink-0">
                          {section.plannedStage}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Institutional Approach */}
            <section
              aria-labelledby="standards-heading"
              className="border-t border-stone-200 bg-[#F4F0E8]"
            >
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
                <div className="max-w-2xl">
                  <h2
                    id="standards-heading"
                    className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-stone-950"
                  >
                    Built Around Primary Legal Standards
                  </h2>
                  <p className="mt-2 text-sm sm:text-base text-stone-700 leading-relaxed">
                    Every section of {siteName} separates verified procedural guidance from safe,
                    fictional practice materials.
                  </p>
                </div>

                <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 border-t border-stone-300/80">
                  {STUDY_PILLARS.map((pillar) => (
                    <div key={pillar.number}>
                      <div className="text-xs font-semibold tabular-nums tracking-widest text-[#1E3A8A] mb-2">
                        {pillar.number}.
                      </div>
                      <h3 className="font-serif text-xl font-medium text-stone-950">
                        {pillar.title}
                      </h3>
                      <p className="mt-2 text-sm text-stone-700 leading-relaxed">
                        {pillar.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-stone-200 bg-[#FBF9F5]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-stone-600">
            <span className="font-serif font-semibold text-stone-900">{siteName}</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>English Curriculum</span>
          </div>

          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-stone-600"
          >
            <a
              href="#/directory"
              onClick={(event) => {
                event.preventDefault();
                navigateTo('directory');
              }}
              className="hover:text-stone-950 transition-colors whitespace-nowrap"
            >
              Learning Directory
            </a>
            <a
              href="#/courses"
              onClick={(event) => {
                event.preventDefault();
                navigateTo('courses');
              }}
              className="hover:text-stone-950 transition-colors whitespace-nowrap"
            >
              Courses
            </a>
            <a
              href="#/registry"
              onClick={(event) => {
                event.preventDefault();
                navigateTo('registry');
              }}
              className="hover:text-stone-950 transition-colors whitespace-nowrap"
            >
              Court Registry Procedures
            </a>
            <a
              href="#/drafting"
              onClick={(event) => {
                event.preventDefault();
                navigateTo('drafting');
              }}
              className="hover:text-stone-950 transition-colors whitespace-nowrap"
            >
              Legal Drafting Practice
            </a>
            <a
              href="#/judgments"
              onClick={(event) => {
                event.preventDefault();
                navigateTo('judgments');
              }}
              className="hover:text-stone-950 transition-colors whitespace-nowrap"
            >
              Judgment Library
            </a>
            <a
              href="#/owner"
              onClick={(event) => {
                event.preventDefault();
                navigateTo('owner');
              }}
              className="hover:text-stone-950 transition-colors whitespace-nowrap"
            >
              Owner Dashboard
            </a>
          </nav>
        </div>
      </footer>
    </div>
    </StagingReviewGate>
  );
}
