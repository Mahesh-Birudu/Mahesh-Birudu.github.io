import * as React from 'react';
import { brandStyle } from '@mahesh/m365-search-brand';
import { DocumentDetails as DocumentModel, documentDisplayDate, documentUrl } from '../models/DocumentDetails';
import { documentDetailsStyles } from './documentDetailsStyles';
import { DocumentDetailsPanel, DocumentDetailsPanelProps } from './DocumentDetailsPanel';
export { DocumentDetailsPanel } from './DocumentDetailsPanel';
export type { DocumentDetailsPanelProps } from './DocumentDetailsPanel';

export interface DocumentDetailsProps {
  document: DocumentModel;
  showSummary?: boolean;
  panelOptions?: Omit<DocumentDetailsPanelProps, 'document' | 'isOpen' | 'onDismiss' | 'onClose' | 'returnFocus'>;
}
/** React owns the title, result row and panel. PnP only supplies data through its adapter. */
export const DocumentDetails: React.FC<DocumentDetailsProps> = ({ document: item, showSummary = false, panelOptions }) => {
  const trigger = React.useRef<HTMLButtonElement>(null);
  const [open, setOpen] = React.useState(false);
  const url = documentUrl(item.url, window.location.href);
  const title = item.title || 'Untitled document';
  const date = documentDisplayDate(item);
  const metadata = [item.kind, date && date.label + ': ' + date.value, item.category, item.department].filter(Boolean);
  React.useEffect(() => setOpen(false), [item.url]);
  React.useLayoutEffect(() => {
    const button = trigger.current;
    if (!button || !url) return;
    // Handle activation at the target, before a PnP/SharePoint ancestor can
    // consume the bubbling event ahead of React's delegated root listener.
    // Native buttons already translate Enter/Space into click: no second
    // React click or keyboard handler is needed.
    const activate = (event: MouseEvent): void => {
      event.preventDefault();
      event.stopPropagation();
      setOpen(true);
    };
    button.addEventListener('click', activate, true);
    return () => button.removeEventListener('click', activate, true);
  }, [url]);
  const link = url ? <button ref={trigger} type="button" className="m365-document-title" aria-haspopup="dialog" aria-expanded={open}>{title}</button>
    : <span className="m365-document-title">{title}</span>;
  return <div className="m365-document-details" style={brandStyle() as React.CSSProperties}>
    <style>{documentDetailsStyles}</style>
    {showSummary ? <article className="m365-document-result"><h3>{link}</h3>
      {item.description && <p className="m365-document-description">{item.description}</p>}
      <p className="m365-document-meta">{metadata.map((value, index) => <span key={index}>{value}</span>)}</p>
    </article> : link}
    <DocumentDetailsPanel {...panelOptions} document={item} isOpen={open && Boolean(url)} returnFocus={trigger.current || undefined} onDismiss={() => setOpen(false)}/>
  </div>;
};
