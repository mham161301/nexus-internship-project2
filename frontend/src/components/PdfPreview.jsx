import { useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

// react-pdf needs its worker script; loading it from a CDN keeps the bundle
// small and avoids fiddling with Vite's worker bundling.
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

export default function PdfPreview({ fileUrl }) {
  const [open, setOpen] = useState(false);
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [loadError, setLoadError] = useState('');

  if (!open) {
    return (
      <button className="pdf-preview-toggle" onClick={() => setOpen(true)}>
        Preview PDF
      </button>
    );
  }

  return (
    <div>
      <button className="pdf-preview-toggle" onClick={() => setOpen(false)}>Hide preview</button>
      {loadError && <div className="error-banner">{loadError}</div>}
      <div className="pdf-preview">
        <Document
          file={fileUrl}
          onLoadSuccess={({ numPages }) => setNumPages(numPages)}
          onLoadError={() => setLoadError('Could not load PDF preview')}
          loading={<div style={{ padding: 16 }}>Loading preview…</div>}
        >
          <Page pageNumber={pageNumber} width={300} />
        </Document>
      </div>
      {numPages > 1 && (
        <div className="pdf-preview-nav">
          <button disabled={pageNumber <= 1} onClick={() => setPageNumber((p) => p - 1)}>Prev</button>
          <span> Page {pageNumber} of {numPages} </span>
          <button disabled={pageNumber >= numPages} onClick={() => setPageNumber((p) => p + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
