import { Document, Packer, Paragraph, TextRun } from 'docx';

export const FILING_COVER_LETTER_DOCX_FILENAME = 'Filing Cover Letter - Practice Draft.docx';

export function buildPracticeDraftDocument(draftText: string): Document {
  const normalized = draftText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');

  const paragraphs = lines.map(
    (line) =>
      new Paragraph({
        spacing: {
          before: 0,
          after: 0,
          line: 276,
        },
        children: [
          new TextRun({
            text: line,
            font: 'Georgia',
            size: 22, // 11pt in half-points
          }),
        ],
      })
  );

  return new Document({
    title: 'Filing Cover Letter - Practice Draft',
    description: 'Educational practice draft exported from Legal Academy.',
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440,
              right: 1440,
              bottom: 1440,
              left: 1440,
            },
          },
        },
        children: paragraphs,
      },
    ],
  });
}

export async function generatePracticeDraftDocxBlob(draftText: string): Promise<Blob> {
  const document = buildPracticeDraftDocument(draftText);
  return Packer.toBlob(document);
}

export async function downloadPracticeDraftDocx(
  draftText: string,
  filename: string = FILING_COVER_LETTER_DOCX_FILENAME
): Promise<void> {
  const blob = await generatePracticeDraftDocxBlob(draftText);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
