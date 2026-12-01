export interface CourseSyllabusModule {
  number: string;
  title: string;
  summary: string;
  accessLabel:
    | 'Free sample · Open now'
    | 'Premium practice lesson · Unlocks after test checkout'
    | 'Planned full-course module';
  isFreeSample?: boolean;
  premiumLessonSlug?: string;
  premiumLessonRouteHash?: string;
}

export interface CourseOffer {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  audienceSummary: string;
  whoItIsFor: string[];
  whatYouWillPractise: string[];
  syllabus: CourseSyllabusModule[];
  examplePrice: string;
  examplePriceNote: string;
  checkoutStatusLabel: string;
  checkoutNotice: string;
  freeSampleLabel: string;
  freeSampleRouteHash: string;
  premiumLessonSlug: string;
  premiumLessonTitle: string;
  premiumLessonRouteHash: string;
}

export const COURT_REGISTRY_ESSENTIALS_COURSE: CourseOffer = {
  id: 'court-registry-essentials',
  slug: 'court-registry-essentials',
  title: 'Court Registry Essentials',
  subtitle:
    'A practical English course on court filing workflows, defect checks, registry correspondence, and verifying official court sources.',
  audienceSummary: 'Designed for junior advocates and law students',
  whoItIsFor: [
    'Junior advocates preparing, filing, and curing defects on court packets in their first years of practice.',
    'Law students preparing for litigation internships, chambers work, and practical court procedure training.',
    'Legal trainees and clerks who want a clear distinction between administrative registry intake and judicial orders.',
  ],
  whatYouWillPractise: [
    'Walking a new filing from initial presentation and intake stamping through formal registration.',
    'Checking originating documents, annexures, signatures, and fee status using an objective desk checklist.',
    'Identifying common formal filing defects, reading written defect notices, and preparing clean resubmissions.',
    'Drafting a clear filing cover letter with an accurate enclosure schedule and registry return details.',
    'Recognizing threshold issues—such as urgent relief, sealing requests, or limitation questions—that require a judicial officer.',
    'Verifying official court rules, practice directions, court forms, and published judgments directly from official sources.',
  ],
  syllabus: [
    {
      number: '01',
      title: 'New Case Filing: Intake to Registration',
      summary:
        'Core five-stage filing workflow, judicial referral triggers, fictional worked example, downloadable desk checklist, and try-first practice exercise.',
      accessLabel: 'Free sample · Open now',
      isFreeSample: true,
    },
    {
      number: '02',
      title: 'Defect Notice & Resubmission Drill',
      summary:
        'Short premium practice lesson using a fictional filing packet: spot three formal intake defects, decide what requires judicial direction, and verify a resubmission checklist.',
      accessLabel: 'Premium practice lesson · Unlocks after test checkout',
      premiumLessonSlug: 'filing-defects-drill',
      premiumLessonRouteHash:
        '#/courses/court-registry-essentials/lessons/filing-defects-drill',
    },
    {
      number: '03',
      title: 'Registry Correspondence & Filing Cover Letters',
      summary:
        'Structuring clear filing cover letters, enclosure schedules, and defect-cure forwarding notes for physical and electronic filings.',
      accessLabel: 'Planned full-course module',
    },
    {
      number: '04',
      title: 'Judicial Referral Boundaries at the Counter',
      summary:
        'Worked scenarios covering ex parte interim relief, discretionary fee waivers, sealing requests, and contested defect notices.',
      accessLabel: 'Planned full-course module',
    },
    {
      number: '05',
      title: 'Using Official Court Rules, Forms & Judgment Archives',
      summary:
        'How to verify current rules, practice directions, court forms, and published decisions directly from official court portals before relying on them.',
      accessLabel: 'Planned full-course module',
    },
  ],
  examplePrice: '₹1,499',
  examplePriceNote:
    'Test amount set on the server (₹1,499 INR). Uses Razorpay Test Mode only—no real money is charged. Verified test payments unlock the Module 02 premium practice lesson for your signed-in Google account.',
  checkoutStatusLabel: 'Test Mode (Razorpay)',
  checkoutNotice:
    'Sign in with Google, create a server-linked test order for ₹1,499, and unlock the premium practice lesson after the server verifies the payment with Razorpay.',
  freeSampleLabel: 'Open Free Sample: New Case Filing',
  freeSampleRouteHash: '#/registry/new-case-filing',
  premiumLessonSlug: 'filing-defects-drill',
  premiumLessonTitle: 'Defect Notice & Resubmission Drill',
  premiumLessonRouteHash: '#/courses/court-registry-essentials/lessons/filing-defects-drill',
};

export const COURSES_LIST: CourseOffer[] = [COURT_REGISTRY_ESSENTIALS_COURSE];
