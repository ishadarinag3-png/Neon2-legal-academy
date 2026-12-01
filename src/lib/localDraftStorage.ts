export interface LocalPracticeDraft {
  text: string;
  savedAt: string;
}

const FILING_COVER_LETTER_STORAGE_KEY = 'legal-academy:draft:filing-cover-letter:v1';

export function loadSavedFilingCoverLetter(): LocalPracticeDraft | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(FILING_COVER_LETTER_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<LocalPracticeDraft>;
    if (typeof parsed.text !== 'string' || typeof parsed.savedAt !== 'string') {
      return null;
    }

    return {
      text: parsed.text,
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

export function saveFilingCoverLetterLocally(text: string): LocalPracticeDraft {
  if (typeof window === 'undefined') {
    throw new Error('Browser storage is unavailable in this environment.');
  }

  const record: LocalPracticeDraft = {
    text,
    savedAt: new Date().toISOString(),
  };

  try {
    window.localStorage.setItem(FILING_COVER_LETTER_STORAGE_KEY, JSON.stringify(record));
    return record;
  } catch {
    throw new Error(
      'Unable to save to browser storage on this device. Please check your browser storage settings.'
    );
  }
}
