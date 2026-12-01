export interface PremiumLessonDefectItem {
  number: string;
  packetItem: string;
  whatIsWrong: string;
  registryAction: string;
}

export interface PremiumLessonQuestion {
  id: string;
  prompt: string;
  options: {
    id: string;
    label: string;
  }[];
  correctOptionId: string;
  explanation: string;
}

export interface PremiumPracticeLessonPayload {
  courseId: string;
  courseTitle: string;
  slug: string;
  moduleNumber: string;
  title: string;
  classification: string;
  scopeNotice: string;
  scenario: {
    caption: string;
    intakeReference: string;
    summary: string;
    packetContents: string[];
  };
  defectsToSpot: PremiumLessonDefectItem[];
  questions: PremiumLessonQuestion[];
  resubmissionChecklist: string[];
}

/**
 * Server-only premium practice lesson content.
 * Never imported by browser bundles—served strictly after server-side
 * Firebase ID token verification and SQLite course access check.
 */
export const PREMIUM_PRACTICE_LESSONS: Record<string, PremiumPracticeLessonPayload> = {
  'court-registry-essentials:filing-defects-drill': {
    courseId: 'court-registry-essentials',
    courseTitle: 'Court Registry Essentials',
    slug: 'filing-defects-drill',
    moduleNumber: 'Module 02 · Premium Practice Lesson',
    title: 'Defect Notice & Resubmission Drill',
    classification: 'Fictional Practice Scenario · Educational Example',
    scopeNotice:
      'All party names, intake references, and facts in this drill are fictional. Always check the governing rules and fee schedule of the specific court before preparing a live filing or defect cure.',
    scenario: {
      caption: 'Riverbend Logistics Pvt. Ltd. v. Meridian Warehousing Services',
      intakeReference: 'FICTIONAL-DEFECT-2094',
      summary:
        'A junior advocate presents a fresh civil recovery packet on behalf of fictional claimant Riverbend Logistics Pvt. Ltd. At the intake desk, the clerk applies an intake timestamp and performs a single consolidated administrative check before registration.',
      packetContents: [
        'Originating plaint naming both parties, dated and signed on the final page, with an uninitialed handwritten change to the claimed principal amount on page 4.',
        'Verification affidavit attached at the back, signed by the director, but missing the date and place of attestation.',
        'Annexure P-1 (signed warehousing invoice) attached cleanly; Annexure P-2 (demand notice referenced in paragraph 11) omitted from the bundle.',
        'Cover note requesting an urgent interim restraint order preventing removal of stored goods before notice is issued to the respondent.',
      ],
    },
    defectsToSpot: [
      {
        number: '01',
        packetItem: 'Uninitialed alteration on page 4 of the plaint',
        whatIsWrong:
          'A handwritten change to the claimed sum has no authenticating initials, creating ambiguity in the formal court record.',
        registryAction:
          'Record the unauthenticated alteration in the single written defect notice so counsel can initial or replace the corrected page cleanly.',
      },
      {
        number: '02',
        packetItem: 'Incomplete attestation block on the verification affidavit',
        whatIsWrong:
          'The affidavit lacks the date and place of verification/attestation required for formal intake completeness.',
        registryAction:
          'List the incomplete attestation details in the same written defect notice rather than waiting for a second counter visit.',
      },
      {
        number: '03',
        packetItem: 'Missing Annexure P-2 referenced in paragraph 11',
        whatIsWrong:
          'The originating pleading cites Annexure P-2 (demand notice), but only Annexure P-1 is enclosed in the packet.',
        registryAction:
          'Record the missing enclosure clearly by paragraph and annexure label so the advocate attaches the exact document on resubmission.',
      },
    ],
    questions: [
      {
        id: 'pd-q1',
        prompt:
          '1. Should the registry clerk issue a separate defect slip for the missing Annexure P-2 first and inspect the verification affidavit only after the advocate returns?',
        options: [
          {
            id: 'a',
            label: 'Yes—check one document per visit to move the intake queue faster.',
          },
          {
            id: 'b',
            label:
              'No—inspect the entire packet once and list all three objective formal defects in a single written defect notice.',
          },
          {
            id: 'c',
            label: 'No—correct the date on the affidavit at the counter on the advocate’s behalf.',
          },
        ],
        correctOptionId: 'b',
        explanation:
          'Good registry practice requires listing every objective formal defect in one consolidated written notice so the filer can cure all issues cleanly in a single resubmission. Registry staff must never alter a party’s sworn affidavit.',
      },
      {
        id: 'pd-q2',
        prompt:
          '2. How should the clerk treat the cover note requesting an urgent ex parte interim restraint order?',
        options: [
          {
            id: 'a',
            label:
              'Refuse the urgent relief request permanently at the counter because the claim amount was altered on page 4.',
          },
          {
            id: 'b',
            label:
              'Log the intake timestamp immediately, note the formal defects neutrally, and follow local registry procedure to place the urgent interim relief request before the duty judicial officer.',
          },
          {
            id: 'c',
            label: 'Grant a temporary 48-hour restraint note signed by the intake clerk.',
          },
        ],
        correctOptionId: 'b',
        explanation:
          'Granting or refusing urgent interim relief is strictly a judicial function. The registry clerk preserves the intake timestamp, documents formal defects neutrally, and routes urgent relief requests for judicial direction.',
      },
      {
        id: 'pd-q3',
        prompt:
          '3. When the junior advocate returns with the cured packet under reference FICTIONAL-DEFECT-2094, what must be recorded in the intake log?',
        options: [
          {
            id: 'a',
            label:
              'Overwrite the original presentation date so only the resubmission date appears in the register.',
          },
          {
            id: 'b',
            label:
              'Record the resubmission date and time separately from the original presentation date, confirm each previously noted defect is cured, and verify no new formal defect was introduced.',
          },
          {
            id: 'c',
            label: 'Skip re-checking page 4 and the affidavit because they were already reviewed once.',
          },
        ],
        correctOptionId: 'b',
        explanation:
          'Keeping both the original presentation date and the resubmission date preserves an accurate audit trail. Always verify every defect item on the prior notice and confirm replacement pages are clean and properly signed.',
      },
    ],
    resubmissionChecklist: [
      'Pull the prior intake record (FICTIONAL-DEFECT-2094) and written defect notice before inspecting the cured packet.',
      'Confirm page 4 is cleanly reprinted or properly initialed according to local court practice.',
      'Confirm the verification affidavit displays the completed date, place, and required attestation.',
      'Confirm Annexure P-2 (demand notice) is enclosed, legible, and matches the index and cover letter.',
      'Log the resubmission timestamp separately from the original presentation date before assigning the case number.',
    ],
  },
};
