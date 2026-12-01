export type PracticeSectionId = 'registry' | 'drafting' | 'judgments';
export type SectionId = 'home' | PracticeSectionId | 'directory' | 'courses' | 'owner';

export interface PracticeSection {
  id: PracticeSectionId;
  number: string;
  navLabel: string;
  title: string;
  summary: string;
  scopeNote: string;
  plannedStage: string;
  upcomingItems: string[];
  actionLabel: string;
  featured?: boolean;
}

export const PRACTICE_SECTIONS: PracticeSection[] = [
  {
    id: 'registry',
    number: '01',
    navLabel: 'Court Registry',
    title: 'Court Registry Procedures',
    summary:
      'Step-by-step guidance on receiving new filings, checking documents and fee status, recording formal defects, handling corrected submissions, and knowing when to refer a matter to a judicial officer.',
    scopeNote: '1 lesson available · General practice example · Open without sign-in',
    plannedStage: '1 lesson live',
    upcomingItems: [
      'Lesson 01: New Case Filing — intake, document & fee checks, defects, resubmissions, registration, and judicial referral',
    ],
    actionLabel: 'Open Court Registry Procedures',
    featured: true,
  },
  {
    id: 'drafting',
    number: '02',
    navLabel: 'Drafting Practice',
    title: 'Legal Drafting Practice',
    summary:
      'Study annotated legal correspondence, edit starter drafts in your browser, save a practice draft on this device, and download your current text as a Word (.docx) document.',
    scopeNote: '1 exercise available · Saved on this device · Word (.docx) export',
    plannedStage: '1 exercise live',
    upcomingItems: [
      'Exercise 01: Filing Cover Letter — annotated sample, editable starter draft, Save Draft on this device, Word (.docx) export, and review checklist',
    ],
    actionLabel: 'Open Legal Drafting Practice',
  },
  {
    id: 'judgments',
    number: '03',
    navLabel: 'Judgment Library',
    title: 'Judgment Library',
    summary:
      'Search verified Supreme Court of India decisions by case name, neutral citation, case number, or keyword, with direct links to official published judgments on sci.gov.in.',
    scopeNote: 'Supreme Court of India · 3 verified decisions · Open without sign-in',
    plannedStage: '3 decisions live',
    upcomingItems: [
      'Supreme Court of India starter collection verified directly against sci.gov.in',
      'Instant search by case name, neutral citation, case number, or keyword',
      'Direct links to official court judgment PDFs with clear court and date coverage',
    ],
    actionLabel: 'Open Judgment Library',
  },
];

export const STUDY_PILLARS = [
  {
    number: '01',
    title: 'Primary Rules First',
    description:
      'Procedural lessons cite official court rules, practice directions, and published registry schedules rather than informal summaries.',
  },
  {
    number: '02',
    title: 'Hands-On Fictional Practice',
    description:
      'Every drafting and filing exercise uses clearly marked fictional parties and facts so learners can practice safely without exposing client data.',
  },
  {
    number: '03',
    title: 'Verifiable Case References',
    description:
      'Case entries link out to official judicial repositories and clearly disclose which courts and date ranges are covered.',
  },
];
