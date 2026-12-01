export interface JudgmentDecision {
  id: string;
  caseName: string;
  court: string;
  decisionDate: string;
  decisionDateIso: string;
  neutralCitation: string;
  caseNumber: string;
  bench: string;
  subject: string;
  summary: string;
  keywords: string[];
  officialDecisionUrl: string;
  officialSourceLabel: string;
  verifiedAgainstUrl: string;
  verifiedDate: string;
}

export interface JudgmentLibraryCoverage {
  courtName: string;
  dateRange: string;
  officialPortalName: string;
  officialPortalUrl: string;
  verificationNote: string;
}

export const JUDGMENT_LIBRARY_COVERAGE: JudgmentLibraryCoverage = {
  courtName: 'Supreme Court of India',
  dateRange: '9 February 2026 – 7 September 2026',
  officialPortalName: 'Supreme Court of India — Landmark Judgment Summaries (sci.gov.in)',
  officialPortalUrl: 'https://www.sci.gov.in/landmark-judgment-summaries/',
  verificationNote:
    'Every entry below was verified directly against the official Supreme Court of India website (sci.gov.in) and links to the court’s published PDF decision. Coverage currently reflects a starter collection from a single court and is not a complete index of all decisions.',
};

/**
 * Starter collection of officially verified Supreme Court of India decisions.
 * Add future verified entries to this array to expand the Judgment Library.
 */
export const JUDGMENT_DECISIONS: JudgmentDecision[] = [
  {
    id: 'sci-2026-insc-957',
    caseName: 'Sanofi India Ltd. v. Central Bureau of Investigation',
    court: 'Supreme Court of India',
    decisionDate: '7 September 2026',
    decisionDateIso: '2026-09-07',
    neutralCitation: '2026 INSC 957',
    caseNumber: 'Crl.A. No. 4250/2026',
    bench: 'Justice Jamshed B. Pardiwala and Justice Manoj Misra',
    subject: 'Corporate criminal liability and attribution of mens rea to corporate entities',
    summary:
      'Examines whether a High Court, exercising inherent power under Section 482 of the Code of Criminal Procedure, 1973, should quash criminal prosecution against a company for offences requiring mens rea merely because no natural person was arraigned as a co-accused, and clarifies the attribution of mens rea to corporate entities.',
    keywords: [
      'corporate criminal liability',
      'mens rea',
      'Section 482 CrPC',
      'quashing',
      'criminal appeal',
      'CBI',
    ],
    officialDecisionUrl:
      'https://www.sci.gov.in/view-pdf/?diary_no=133492019&type=j&order_date=2026-09-07&from=latest_judgements_order',
    officialSourceLabel: 'Official Judgment PDF (sci.gov.in)',
    verifiedAgainstUrl: 'https://www.sci.gov.in/landmark-judgment-summaries/',
    verifiedDate: '26 November 2026',
  },
  {
    id: 'sci-2026-insc-668',
    caseName: 'Pooja Ramesh Singh v. Jammu and Kashmir Bank Ltd.',
    court: 'Supreme Court of India',
    decisionDate: '2 July 2026',
    decisionDateIso: '2026-07-02',
    neutralCitation: '2026 INSC 668',
    caseNumber: 'C.A. No. 11950/2025',
    bench: 'Justice Pamidighantam Sri Narasimha and Justice Alok Aradhe',
    subject:
      'Reliance on AI-generated fake and hallucinated case law by courts and tribunals, and the consequences for judicial decision-making',
    summary:
      'Addresses judgments of the NCLT and NCLAT that relied on six AI-generated citations later found to be wholly non-existent or attributed with non-existent paragraphs, holding that a decision grounded in fake and hallucinated precedent cannot be sustained in law.',
    keywords: [
      'AI-generated citations',
      'hallucinated case law',
      'fake precedent',
      'NCLT',
      'NCLAT',
      'judicial decision-making',
      'civil appeal',
    ],
    officialDecisionUrl:
      'https://www.sci.gov.in/view-pdf/?diary_no=523382025&type=j&order_date=2026-07-02&from=latest_judgements_order',
    officialSourceLabel: 'Official Judgment PDF (sci.gov.in)',
    verifiedAgainstUrl: 'https://www.sci.gov.in/landmark-judgment-summaries/',
    verifiedDate: '26 November 2026',
  },
  {
    id: 'sci-2026-insc-138',
    caseName:
      'The Deputy Commissioner and Special Land Acquisition Officer v. M/s S.V. Global Mill Limited',
    court: 'Supreme Court of India',
    decisionDate: '9 February 2026',
    decisionDateIso: '2026-02-09',
    neutralCitation: '2026 INSC 138',
    caseNumber: 'C.A. No. 909-910/2026',
    bench: 'Justice M.M. Sundresh and Justice Satish Chandra Sharma',
    subject:
      'Applicability of the Limitation Act to appeals under Section 74 of the 2013 Land Acquisition Act for proceedings initiated under the Land Acquisition Act, 1894',
    summary:
      'Considers consolidated civil appeals against High Court orders dismissing first appeals under Section 74 of the Right to Fair Compensation and Transparency in Land Acquisition, Rehabilitation and Resettlement Act, 2013, addressing limitation periods and condonation of delay.',
    keywords: [
      'Limitation Act',
      'condonation of delay',
      'Section 74',
      'Land Acquisition Act',
      'first appeal',
      'civil appeal',
    ],
    officialDecisionUrl:
      'https://www.sci.gov.in/view-pdf/?diary_no=366642022&type=j&order_date=2026-02-09&from=latest_judgements_order',
    officialSourceLabel: 'Official Judgment PDF (sci.gov.in)',
    verifiedAgainstUrl: 'https://www.sci.gov.in/landmark-judgment-summaries/',
    verifiedDate: '26 November 2026',
  },
];

function normalizeSearchText(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

function stripPunctuation(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

export interface JudgmentCollectionStats {
  courtName: string;
  decisionCount: number;
  earliestDecisionDate: string | null;
  latestDecisionDate: string | null;
}

export function getJudgmentCollectionCoverage(
  decisions: JudgmentDecision[]
): JudgmentCollectionStats {
  if (decisions.length === 0) {
    return {
      courtName: JUDGMENT_LIBRARY_COVERAGE.courtName,
      decisionCount: 0,
      earliestDecisionDate: null,
      latestDecisionDate: null,
    };
  }

  const sortedByDate = [...decisions].sort((a, b) =>
    a.decisionDateIso.localeCompare(b.decisionDateIso)
  );

  return {
    courtName: JUDGMENT_LIBRARY_COVERAGE.courtName,
    decisionCount: decisions.length,
    earliestDecisionDate: sortedByDate[0].decisionDate,
    latestDecisionDate: sortedByDate[sortedByDate.length - 1].decisionDate,
  };
}

export function filterJudgments(
  decisions: JudgmentDecision[],
  rawQuery: string
): JudgmentDecision[] {
  const normalizedQuery = normalizeSearchText(rawQuery);
  if (!normalizedQuery) {
    return decisions;
  }

  const terms = normalizedQuery.split(' ').filter(Boolean);

  return decisions.filter((decision) => {
    const searchableRaw = normalizeSearchText(
      [
        decision.caseName,
        decision.court,
        decision.decisionDate,
        decision.decisionDateIso,
        decision.neutralCitation,
        decision.caseNumber,
        decision.bench,
        decision.subject,
        decision.summary,
        ...decision.keywords,
      ].join(' ')
    );

    const searchableLoose = stripPunctuation(searchableRaw);

    return terms.every((term) => {
      const looseTerm = stripPunctuation(term);
      return (
        searchableRaw.includes(term) ||
        (looseTerm.length > 0 && searchableLoose.includes(looseTerm))
      );
    });
  });
}
