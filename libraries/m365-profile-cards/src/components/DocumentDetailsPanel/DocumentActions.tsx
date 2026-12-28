import * as React from 'react';
import { DefaultButton } from '@fluentui/react/lib/Button';
import { DocumentActionOptions } from './DocumentDetailsPanel.types';
import { DocumentLinks } from './documentLinks';

export const DocumentActions: React.FC<{ links: DocumentLinks; options?: DocumentActionOptions }> = ({ links, options = {} }) => {
  const [message, setMessage] = React.useState('');
  const [manualCopy, setManualCopy] = React.useState(false);
  const [download, setDownload] = React.useState(0);
  const mounted = React.useRef(true);
  React.useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const copy = async (): Promise<void> => {
    if (!links.file) return;
    try { await navigator.clipboard.writeText(links.file); if (mounted.current) { setMessage('Link copied'); setManualCopy(false); } }
    catch { if (mounted.current) { setMessage('Automatic copy is unavailable. Select and copy the link below.'); setManualCopy(true); } }
  };
  return <section className="m365-document-actions" aria-label="Document actions">
    <div className="m365-document-action-buttons">
      {options.view !== false && <DefaultButton text="View" iconProps={{ iconName: 'OpenInNewWindow' }} href={links.view} disabled={!links.view} target="_blank" rel="noopener noreferrer"/>}
      {options.open !== false && <DefaultButton text="Open" iconProps={{ iconName: 'OpenFolderHorizontal' }} href={links.open} disabled={!links.open} target="_blank" rel="noopener noreferrer"/>}
      {options.download !== false && <DefaultButton text="Download" iconProps={{ iconName: 'Download' }} disabled={!links.download} onClick={() => { setDownload(value => value + 1); setMessage('Download requested. SharePoint applies your existing permissions.'); }}/>}
      {options.copyLink !== false && <DefaultButton text="Copy link" iconProps={{ iconName: 'Copy' }} disabled={!links.file} onClick={() => { void copy(); }}/>}
    </div>
    {message && <span role="status" className="m365-document-action-status">{message}</span>}
    {manualCopy && <input aria-label="Document link to copy" readOnly value={links.file || ''} onFocus={event => event.target.select()}/>}
    {download > 0 && <iframe key={download} className="m365-document-download-frame" hidden src={links.download} title="Document download"/>}
  </section>;
};
