export interface FilingStep {
  number: string;
  title: string;
  summary: string;
  keyActions: string[];
  registryNote: string;
}

export interface JudicialReferralTrigger {
  situation: string;
  whyRefer: string;
  registryAction: string;
}

export interface WorkedExampleStage {
  stage: string;
  title: string;
  whatHappened: string;
  registryRecord: string;
}

export interface ChecklistGroup {
  id: string;
  heading: string;
  items: {
    id: string;
    label: string;
  }[];
}

export interface PracticeQuestion {
  id: string;
  prompt: string;
  detail: string;
  options: {
    id: string;
    label: string;
  }[];
  correctOptionId: string;
  modelExplanation: string;
}

export const LESSON_META = {
  slug: 'new-case-filing',
  moduleTitle: 'Court Registry Procedures',
  lessonNumber: 'Lesson 01',
  title: 'New Case Filing',
  classification: 'General Practice Example',
  scopeNotice:
    'This lesson is a general practice example. Because it is not tied to a single verified court or local ruleset, jurisdiction-specific deadlines, filing fees, and official form numbers are intentionally omitted. Always verify local statutory rules, fee schedules, and published practice directions before applying these steps in a live court.',
};

export const FILING_STEPS: FilingStep[] = [
  {
    number: '01',
    title: 'Receive the Filing',
    summary:
      'Acknowledge physical or electronic receipt promptly and establish an accurate audit trail before conducting substantive registry checks.',
    keyActions: [
      'Confirm the submission is addressed to the correct court and registry division.',
      'Apply an intake date-and-time stamp (or confirm the electronic portal receipt timestamp) immediately upon presentation.',
      'Record the presenting party or representative, contact details, and the number of documents and enclosures received.',
      'Issue a temporary intake acknowledgment if registration is not completed immediately at the counter.',
    ],
    registryNote:
      'Receiving a packet at intake confirms delivery only—it does not mean the filing has been accepted or registered as a compliant court proceeding.',
  },
  {
    number: '02',
    title: 'Check Documents and Fees',
    summary:
      'Perform an objective, administrative review of the originating papers and fee status against the registry intake checklist.',
    keyActions: [
      'Verify that the originating document names the court, identifies the parties clearly, and bears the required signature and date.',
      'Check that every annexure, exhibit, or supporting affidavit referenced in the filing is physically attached or uploaded and legible.',
      'Confirm that any required cover sheet, party contact details, and copies for service or court use are included.',
      'Verify proof of payment under the applicable fee schedule, or confirm that a written fee-waiver or exemption request accompanies the filing.',
    ],
    registryNote:
      'Limit inspection to objective formal requirements. Registry staff must not evaluate whether the legal claim will succeed or advise the party on how to argue their case.',
  },
  {
    number: '03',
    title: 'Record Filing Defects',
    summary:
      'When an objective administrative requirement is missing, document every defect clearly, neutrally, and in writing so the filer knows exactly what to correct.',
    keyActions: [
      'List every formal defect in a single written defect notice rather than rejecting a filing piecemeal across multiple visits.',
      'State the exact missing item in plain language (for example, missing signature on the originating pleading or missing referenced annexure).',
      'Log the intake reference number, date of review, and defect items in the registry intake register.',
      'Return or hold the unaccepted packet strictly according to local registry procedure, noting any applicable correction window set by court rules.',
    ],
    registryNote:
      'Keep defect notices factual and neutral. Explain what is formally incomplete without drafting pleadings or giving legal advice.',
  },
  {
    number: '04',
    title: 'Handle a Corrected Submission',
    summary:
      'Link the resubmitted filing back to the original intake record and verify that every noted defect has been cured cleanly.',
    keyActions: [
      'Retrieve the prior intake reference and written defect notice before reviewing the resubmitted documents.',
      'Check each previously recorded defect item one by one to confirm it has been resolved.',
      'Confirm that the corrected pages did not introduce a new formal defect (such as an uninitialed alteration or missing page).',
      'Record the resubmission date and time separately from the original presentation date in the intake log.',
    ],
    registryNote:
      'If a dispute arises over whether the filing date should relate back to the first presentation date, do not resolve that legal question at the counter—refer it to a judicial officer.',
  },
  {
    number: '05',
    title: 'Register the Accepted Case',
    summary:
      'Once administrative checks and fee requirements are satisfied, formally enter the proceeding into the court register and route the file.',
    keyActions: [
      'Assign the next sequential docket or case number and enter the parties, case category, and registration date in the case register.',
      'Affix the official court seal and filing stamp to the court record copy and any conformed return copies for the filing party.',
      'Issue the official filing receipt showing the assigned case number, payment confirmation, and registration date.',
      'Create the physical or electronic case jacket and route the registered file to the assigned courtroom clerk or judicial division.',
    ],
    registryNote:
      'Double-check party spellings and docket numbering before releasing conformed copies—early transcription errors create downstream service and indexing problems.',
  },
];

export const JUDICIAL_REFERRAL_TRIGGERS: JudicialReferralTrigger[] = [
  {
    situation: 'Jurisdiction, limitation period, or legal merit questions',
    whyRefer:
      'Determining whether a court has jurisdiction, whether a claim is time-barred, or whether a pleading states a valid cause of action is a judicial decision.',
    registryAction:
      'Do not refuse filing on substantive grounds or advise on limitation periods; record the filing as received and refer any threshold question to a judicial officer.',
  },
  {
    situation: 'Urgent interim relief or ex parte applications',
    whyRefer:
      'Requests for immediate injunctions, stays, or emergency orders without notice require prompt judicial evaluation.',
    registryAction:
      'Timestamp and log the papers immediately, verify basic identification and legibility, and route the packet to the duty judicial officer without delay.',
  },
  {
    situation: 'Discretionary fee-waiver or fee-deferral applications',
    whyRefer:
      'Where local rules require judicial assessment of financial hardship or merit before waiving court fees, registry clerks cannot grant the waiver unilaterally.',
    registryAction:
      'Log the originating papers together with the fee-waiver application and refer the request to a judicial officer for determination before final registration.',
  },
  {
    situation: 'Requests to seal records or anonymize parties',
    whyRefer:
      'Restricting public access to court filings affects open-justice principles and requires a judicial order unless automatically mandated by statute.',
    registryAction:
      'Hold the restricted materials securely pending direction and refer the sealing or confidentiality request to a judicial officer.',
  },
  {
    situation: 'Contested defect notices or disputed filing dates',
    whyRefer:
      'If a filing party insists a document complies with court rules or asks to backdate a corrected submission, a formal ruling is required.',
    registryAction:
      'Place the submission and written defect note before a judicial officer (or authorized registrar) rather than arguing with the party at the counter.',
  },
];

export const WORKED_EXAMPLE = {
  caseCaption: 'Northbridge Timber Supply Ltd. v. K. Patel Builders',
  intakeRef: 'FICTIONAL-INTAKE-0412',
  disclaimer:
    'Fictional worked example created for training. All party names, references, and facts are invented.',
  stages: [
    {
      stage: '1. Initial Presentation',
      title: 'Packet received and checked at intake',
      whatHappened:
        'A representative for Northbridge Timber Supply Ltd. presents a civil claim for unpaid timber deliveries. The clerk stamps the intake log with the date and time, confirms the packet is addressed to the civil division, and begins the administrative check.',
      registryRecord:
        'Intake log opened under ref. FICTIONAL-INTAKE-0412. Documents checked: originating claim, Exhibit A (delivery invoice), and a letter requesting a fee deferral.',
    },
    {
      stage: '2. Defects & Referral Identified',
      title: 'Two administrative defects noted; fee deferral flagged',
      whatHappened:
        'During review, the clerk notices that (a) the originating claim is unsigned on the final page, (b) paragraph 9 refers to "Exhibit B (signed supply agreement)" which is missing from the packet, and (c) the accompanying fee-deferral letter asks for discretionary relief rather than citing an automatic statutory exemption.',
      registryRecord:
        'Written Defect Notice issued listing the missing signature and missing Exhibit B. Notice adds neutrally that if the filer proceeds with the discretionary fee-deferral request, the packet will be referred to a judicial officer once formal defects are cured.',
    },
    {
      stage: '3. Corrected Submission',
      title: 'Cured packet matched to prior intake reference',
      whatHappened:
        'The representative returns with a signed originating claim, attaches a legible copy of Exhibit B, withdraws the fee-deferral request, and pays the applicable filing fee at the cashier desk.',
      registryRecord:
        'Clerk pulls ref. FICTIONAL-INTAKE-0412, verifies the signature, confirms Exhibit B is attached and legible, attaches the cashier payment receipt, and logs the resubmission date separately.',
    },
    {
      stage: '4. Case Registration',
      title: 'Case numbered, sealed, and routed',
      whatHappened:
        'All administrative checks and fee requirements are now complete. No judicial referral is required because the discretionary fee-deferral request was withdrawn.',
      registryRecord:
        'Assigned sequential fictional docket number CIV-DEMO-1084, stamped court original and return copy, issued official filing receipt to the representative, and routed the new case jacket to the civil courtroom clerk.',
    },
  ] as WorkedExampleStage[],
};

export const CHECKLIST_GROUPS: ChecklistGroup[] = [
  {
    id: 'intake',
    heading: '1. Intake & Receipt',
    items: [
      { id: 'c1', label: 'Confirm the filing is directed to the correct court and registry division.' },
      { id: 'c2', label: 'Apply an accurate date-and-time intake stamp or verify electronic receipt.' },
      { id: 'c3', label: 'Record presenter name, contact details, and count of enclosures.' },
    ],
  },
  {
    id: 'docs-fees',
    heading: '2. Document & Fee Check',
    items: [
      { id: 'c4', label: 'Verify party names, case caption, date, and required signature on the originating filing.' },
      { id: 'c5', label: 'Confirm all referenced exhibits, annexures, and copies are attached and legible.' },
      { id: 'c6', label: 'Verify fee payment receipt or check for a formal fee-waiver/exemption request.' },
    ],
  },
  {
    id: 'defects-resubmit',
    heading: '3. Defects & Corrected Submissions',
    items: [
      { id: 'c7', label: 'Record any administrative defects clearly and neutrally in a single written notice.' },
      { id: 'c8', label: 'Avoid giving legal advice or commenting on the merits of the claim.' },
      { id: 'c9', label: 'On resubmission, match to the original intake reference and verify every defect is cured.' },
    ],
  },
  {
    id: 'referral-register',
    heading: '4. Judicial Referral & Final Registration',
    items: [
      { id: 'c10', label: 'Refer urgent relief, sealing requests, contested defects, or discretionary fee waivers to a judicial officer.' },
      { id: 'c11', label: 'Assign the next sequential case number and verify party spellings in the register.' },
      { id: 'c12', label: 'Seal court original and return copies, issue official receipt, and route file to division.' },
    ],
  },
];

export const PRACTICE_EXERCISE = {
  scenarioTitle: 'Harborview Catering Co. v. Crestline Events (Fictional Intake Scenario)',
  scenarioBody:
    'A representative arrives at the civil registry counter with a new breach-of-contract claim. On inspection, you observe three issues: (1) the signature line on the originating claim is blank, (2) a cover note asks the registry to seal the defendant’s name from the public docket because the dispute is commercially sensitive, and (3) the representative asks you whether the claim has been filed within the statutory limitation period.',
  questions: [
    {
      id: 'q1',
      prompt: '1. How should you handle the blank signature line on the originating claim?',
      detail: 'The document is otherwise legible and names both fictional parties.',
      options: [
        { id: 'a', label: 'Register the case anyway and ask the party to sign at the first hearing.' },
        { id: 'b', label: 'Record the missing signature in a written defect notice as an objective formal defect.' },
        { id: 'c', label: 'Dismiss the claim permanently because unsigned pleadings are void.' },
      ],
      correctOptionId: 'b',
      modelExplanation:
        'A missing signature is a classic objective administrative defect. Log the intake, record the defect clearly in writing so the party can cure it, and do not register the incomplete pleading or purport to dismiss the case.',
    },
    {
      id: 'q2',
      prompt: '2. How should you respond to the request to seal the defendant’s name from the public docket?',
      detail: 'No statutory confidentiality rule automatically applies on the face of the filing.',
      options: [
        { id: 'a', label: 'Grant the request immediately at the counter by replacing the name with initials.' },
        { id: 'b', label: 'Refuse the entire filing because civil cases can never be sealed.' },
        { id: 'c', label: 'Hold the confidentiality request for referral to a judicial officer for a formal order.' },
      ],
      correctOptionId: 'c',
      modelExplanation:
        'Restricting public access to a court record requires judicial authority (unless automatically required by statute). Registry staff must not independently grant sealing requests or deny the party access to a judicial ruling.',
    },
    {
      id: 'q3',
      prompt: '3. What should you tell the representative when they ask if the claim is within the limitation period?',
      detail: 'They point to an invoice date in the attached contract and ask for your confirmation.',
      options: [
        { id: 'a', label: 'Explain politely that registry staff cannot give legal advice or calculate limitation periods, and that limitation issues are for legal counsel or a judicial officer.' },
        { id: 'b', label: 'Calculate the limitation deadline for them using a general rule of thumb.' },
        { id: 'c', label: 'Reject the filing if the invoice appears old.' },
      ],
      correctOptionId: 'a',
      modelExplanation:
        'Whether a claim is time-barred is a substantive legal question—never an administrative intake decision. Registry staff must remain neutral, avoid legal advice, and leave limitation rulings to a judicial officer.',
    },
  ] as PracticeQuestion[],
};

export function buildChecklistText(checkedIds: Record<string, boolean>): string {
  const lines: string[] = [
    'LEGAL ACADEMY — COURT REGISTRY PROCEDURES',
    'Lesson 01: New Case Filing Checklist',
    'Classification: General Practice Example (no jurisdiction-specific deadlines, fees, or form numbers)',
    '========================================================================',
    '',
    'NOTICE: Always verify local court rules, statutory fee schedules, and',
    'official practice directions before using this checklist in a live court.',
    '',
  ];

  for (const group of CHECKLIST_GROUPS) {
    lines.push(group.heading.toUpperCase());
    lines.push('-'.repeat(group.heading.length));
    for (const item of group.items) {
      const mark = checkedIds[item.id] ? '[x]' : '[ ]';
      lines.push(`${mark} ${item.label}`);
    }
    lines.push('');
  }

  lines.push('JUDICIAL REFERRAL REMINDER');
  lines.push('--------------------------');
  lines.push('Refer to a judicial officer whenever a filing involves: disputed jurisdiction');
  lines.push('or limitation periods, urgent interim/ex parte relief, discretionary fee');
  lines.push('waivers, requests to seal or anonymize records, or contested defect notices.');
  lines.push('');

  return lines.join('\n');
}
