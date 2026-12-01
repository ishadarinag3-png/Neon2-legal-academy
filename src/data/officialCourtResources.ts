export interface OfficialCourtResource {
  id: string;
  title: string;
  resourceType: 'Court Rules' | 'Practice Directions & Guidelines' | 'Official Forms';
  court: string;
  summary: string;
  officialUrl: string;
  officialSourceLabel: string;
  verifiedDate: string;
}

export const OFFICIAL_COURT_RESOURCES_META = {
  courtName: 'Supreme Court of India',
  scopeNotice:
    'These official resources apply specifically to filings and proceedings before the Supreme Court of India—the court currently covered in the Judgment Library. Always check the separate rules, practice directions, and forms of the relevant High Court or District Court when appearing in another forum.',
};

export const OFFICIAL_COURT_RESOURCES: OfficialCourtResource[] = [
  {
    id: 'sci-rules',
    title: 'Supreme Court Rules',
    resourceType: 'Court Rules',
    court: 'Supreme Court of India',
    summary:
      'Official Supreme Court Rules and published Amendment Rules gazette notifications governing registry filing, pleadings, limitation, and procedure before the Supreme Court of India.',
    officialUrl: 'https://www.sci.gov.in/supreme-court-rules/',
    officialSourceLabel: 'sci.gov.in · Supreme Court Rules',
    verifiedDate: '26 November 2026',
  },
  {
    id: 'sci-guidelines-orders',
    title: 'Guidelines & Orders (Practice Directions)',
    resourceType: 'Practice Directions & Guidelines',
    court: 'Supreme Court of India',
    summary:
      'Official practice guidelines, standing directions, and procedural orders issued by the Supreme Court of India for advocates, litigants, and court registry practice.',
    officialUrl: 'https://www.sci.gov.in/guidelines-orders/',
    officialSourceLabel: 'sci.gov.in · Guidelines & Orders',
    verifiedDate: '26 November 2026',
  },
  {
    id: 'sci-forms',
    title: 'Official Court Forms',
    resourceType: 'Official Forms',
    court: 'Supreme Court of India',
    summary:
      'Official downloadable forms published by the Supreme Court of India, including applications for certified copies (such as Form 29) and registry-issued Advocate-on-Record formats.',
    officialUrl: 'https://www.sci.gov.in/forms/',
    officialSourceLabel: 'sci.gov.in · Forms',
    verifiedDate: '26 November 2026',
  },
];
