export type SectionId = 'home' | 'registry' | 'drafting' | 'judgments';

export interface PracticeSection {
  id: Exclude<SectionId, 'home'>;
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
      'Step-by-step guidance on filing civil and appellate matters, assembling compliant packets, tracking statutory deadlines, and resolving registry defect notices.',
    scopeNote: 'Verified official rules · Filing checklists · Fictional exercises',
    plannedStage: 'Stage 3',
    upcomingItems: [
      'New Case Filing workflow from intake to stamped receipt',
      'Required cover sheets, supporting documents, and filing deadlines',
      'Common registry defects with a fictional filing exercise and checklist',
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
      'Work directly on annotated legal correspondence and court filings. Edit a private practice copy, reset to the model text at any time, and export your draft to Word.',
    scopeNote: 'Annotated models · Private practice drafts · Word (.docx) export',
    plannedStage: 'Stage 4',
    upcomingItems: [
      'Annotated fictional filing cover letter with explanatory margin notes',
      'Interactive practice editor with one-click reset to the original model',
      'Private learner draft saving and browser-based Word (.docx) download',
    ],
    actionLabel: 'Open Legal Drafting Practice',
  },
  {
    id: 'judgments',
    number: '03',
    navLabel: 'Judgment Library',
    title: 'Judgment Library',
    summary:
      'Search a verified collection of court decisions by case name, neutral citation, or procedural keyword, with direct links to official published judgments.',
    scopeNote: 'Verified citations · Direct official links · Transparent coverage',
    plannedStage: 'Stage 5',
    upcomingItems: [
      'Curated single-court starter collection with verified official sources',
      'Search and filter by case name, citation, and legal keyword',
      'Explicit court and date coverage notices for every indexed record',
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
