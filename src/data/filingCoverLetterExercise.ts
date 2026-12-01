export interface LetterSectionGuide {
  number: string;
  label: string;
  purpose: string;
  draftingTip: string;
}

export interface DraftReviewItem {
  id: string;
  label: string;
}

export const EXERCISE_META = {
  slug: 'filing-cover-letter',
  moduleTitle: 'Legal Drafting Practice',
  exerciseNumber: 'Exercise 01',
  title: 'Filing Cover Letter',
  classification: 'Educational Example',
  scopeNotice:
    'This exercise is an educational example using fictional parties and general registry practice. It is not legal advice and omits jurisdiction-specific court form numbers, filing fees, and statutory deadlines. Always confirm local court rules before submitting a real filing.',
};

export const SAMPLE_LETTER = {
  label: 'Annotated Sample Letter (Educational Example — Fictional Case)',
  caseCaption: 'Northbridge Timber Supply Ltd. v. K. Patel Builders',
  text: `[01] Northbridge Legal Chambers (Fictional Representative)
14 Market Row, Harbor City
filing-desk@northbridge-demo.example
Date: 14 October 2026

[02] To: The Civil Registry Clerk
Harbor City Civil Court (Fictional Court)

[03] Subject: New Case Filing — Northbridge Timber Supply Ltd. v. K. Patel Builders

[04] Dear Registry Officer,

Please accept for filing and registration the enclosed new civil claim on behalf of the Claimant, Northbridge Timber Supply Ltd. The submission packet contains:
  1. Signed Originating Civil Claim (original plus copies for service)
  2. Exhibit A — Delivery Invoice Record
  3. Exhibit B — Signed Supply Agreement

[05] Payment of the applicable filing fee has been completed at the registry cashier, and the payment receipt is attached to this packet.

[06] Please issue a filing receipt with the assigned case number and return one date-stamped copy of the Originating Civil Claim to the address or email listed above. If any formal administrative item requires correction, please notify us in writing using the contact details below.

[07] Yours faithfully,

A. Sharma
Representative for the Claimant (Fictional)
Telephone: +1 (555) 010-4820`,
  sections: [
    {
      number: '01',
      label: 'Sender Details & Date',
      purpose:
        'Identifies who is presenting the filing, provides a return address and email for defect notices or receipts, and records the submission date.',
      draftingTip:
        'Always verify that email and telephone details are current so the registry can reach you quickly if a formal defect is noted.',
    },
    {
      number: '02',
      label: 'Court & Registry Recipient',
      purpose:
        'Directs the packet to the right court and registry division at the intake counter or electronic desk.',
      draftingTip:
        'Match the exact division name (for example, Civil Registry) so the packet is not delayed in misrouted mail.',
    },
    {
      number: '03',
      label: 'Subject & Party Line',
      purpose:
        'Summarizes the type of submission and names the parties so intake staff can index the packet immediately.',
      draftingTip:
        'Keep the subject line factual and concise—include "New Case Filing" plus the exact party names shown on the originating pleading.',
    },
    {
      number: '04',
      label: 'Filing Purpose & Numbered Enclosures',
      purpose:
        'States what is being filed and lists every enclosed document and exhibit so the clerk can verify completeness against the physical or digital packet.',
      draftingTip:
        'Never argue the legal merits of the claim in a filing cover letter; stick strictly to identifying the enclosed papers.',
    },
    {
      number: '05',
      label: 'Fee Payment or Waiver Reference',
      purpose:
        'Confirms how the applicable filing fee is addressed—either attaching proof of payment or identifying an accompanying fee-waiver request.',
      draftingTip:
        'If requesting a discretionary fee waiver, identify the written waiver application clearly so staff know to refer it to a judicial officer.',
    },
    {
      number: '06',
      label: 'Return Copy & Defect Contact Request',
      purpose:
        'Requests the official filing receipt and conformed stamped copy, and confirms where written registry notices should be sent.',
      draftingTip:
        'Polite, clear administrative requests make it easy for intake staff to process return copies accurately.',
    },
    {
      number: '07',
      label: 'Signature & Capacity Block',
      purpose:
        'Confirms the name, role (claimant, counsel, or authorized representative), and contact number of the person responsible for the submission.',
      draftingTip:
        'Check that the signature block aligns with the party representation listed on the originating pleading.',
    },
  ] as LetterSectionGuide[],
};

export const PRACTICE_SCENARIO = {
  title: 'Greenvale Cold Storage Ltd. v. Orion Freight Services (Fictional Scenario)',
  summary:
    'You are preparing a filing cover letter for a new civil claim on behalf of Greenvale Cold Storage Ltd. (Claimant) against Orion Freight Services (Defendant) in the fictional Riverport Civil Court.',
  facts: [
    'Representative: M. Alvarez, Riverport Practice Group (Fictional), 22 Cedar Quay, Riverport · Email: malvarez@riverport-demo.example · Phone: +1 (555) 014-7721.',
    'Submission date: 18 November 2026, addressed to the Civil Registry Clerk, Riverport Civil Court (Fictional Court).',
    'Documents enclosed: (1) Signed Originating Civil Claim (original and service copies), (2) Exhibit A — Signed Cold-Storage Warehousing Agreement, and (3) Exhibit B — Statement of Unpaid Storage Invoices.',
    'Fee status: The applicable filing fee has been paid online and the payment confirmation receipt is enclosed.',
    'Special administrative request: Ask the registry to issue the official filing receipt with the assigned case number and return one date-stamped copy of the Originating Civil Claim to the representative.',
  ],
};

export const STARTER_LETTER_TEXT = `EDUCATIONAL EXAMPLE — FICTIONAL PRACTICE DRAFT

[Representative / Firm Name]
[Street Address]
[Email Address]
Date: [Submission Date]

To: [Registry Clerk / Division]
[Court Name]

Subject: New Case Filing — [Claimant Name] v. [Defendant Name]

Dear Registry Officer,

Please accept for filing and registration the enclosed new civil claim on behalf of [Claimant Name]. The following documents are enclosed:
  1. [Originating pleading and copy count]
  2. [First exhibit or annexure]
  3. [Second exhibit or annexure]

[State how the applicable filing fee is addressed and note the attached receipt.]

[Request the official filing receipt, assigned case number, and a date-stamped return copy, and confirm where written defect notices may be sent.]

Yours faithfully,

[Name of Signatory]
Representative for [Claimant Name]
Telephone: [Phone Number]`;

export const DRAFT_REVIEW_CHECKLIST: DraftReviewItem[] = [
  {
    id: 'r1',
    label: 'All bracketed [PLACEHOLDER] prompts have been replaced with accurate details from the fictional scenario.',
  },
  {
    id: 'r2',
    label: 'Sender name, address, email, telephone number, and submission date are complete.',
  },
  {
    id: 'r3',
    label: 'Recipient specifies the Civil Registry Clerk and Riverport Civil Court clearly.',
  },
  {
    id: 'r4',
    label: 'Subject line identifies this as a New Case Filing and spells both party names accurately.',
  },
  {
    id: 'r5',
    label: 'Every enclosed document (Originating Civil Claim, Exhibit A, and Exhibit B) is listed in order.',
  },
  {
    id: 'r6',
    label: 'Fee payment status and attached payment confirmation receipt are clearly stated.',
  },
  {
    id: 'r7',
    label: 'The letter keeps a neutral, administrative tone without arguing the legal merits of the dispute.',
  },
  {
    id: 'r8',
    label: 'The letter requests the official filing receipt and a date-stamped return copy, and ends with a complete signature block.',
  },
];
