import * as React from 'react';
import { IconButton } from '@fluentui/react/lib/Button';
import { BrandedDetailsPanel } from '../BrandedDetailsPanel';
import { DocumentActions } from './DocumentActions';
import { DocumentPreview } from './DocumentPreview';
import { DocumentMetadata } from './DocumentMetadata';
import { DocumentDetailsPanelProps, defaultDocumentMetadata } from './DocumentDetailsPanel.types';
import { documentLinks } from './documentLinks';

export const DocumentDetailsPanel: React.FC<DocumentDetailsPanelProps> = props => {
  const { document: item, isOpen = true, panelWidth = 520, enablePreview = true } = props;
  const headerTitle = item.title.trim() || 'Untitled document';
  const dismiss = React.useRef(props.onDismiss || props.onClose || (() => undefined));
  dismiss.current = props.onDismiss || props.onClose || (() => undefined);
  const [favouriteBusy, setFavouriteBusy] = React.useState(false);
  const [favouriteError, setFavouriteError] = React.useState('');
  const mounted = React.useRef(true);
  React.useEffect(() => () => { mounted.current = false; }, []);
  const owner=props.returnFocus?.ownerDocument||document;
  const links = documentLinks(props.url ? { ...item, url: props.url } : item, owner.location.href);
  const toggleFavourite = async (): Promise<void> => {
    if (!props.favourites || favouriteBusy) return;
    setFavouriteBusy(true); setFavouriteError('');
    try { await props.favourites.onToggle(item); }
    catch { if (mounted.current) setFavouriteError('The favourite could not be updated. Try again.'); }
    finally { if (mounted.current) setFavouriteBusy(false); }
  };
  return <BrandedDetailsPanel title={headerTitle} isOpen={isOpen} onDismiss={()=>dismiss.current()}
    closeLabel="Close document details" panelWidth={panelWidth} returnFocus={props.returnFocus}>
      {props.favourites && <div className="m365-document-identity">
        {props.favourites && <IconButton iconProps={{ iconName: props.favourites.isFavourite ? 'FavoriteStarFill' : 'FavoriteStar' }}
          ariaLabel={props.favourites.isFavourite ? 'Remove favourite' : 'Add favourite'} aria-pressed={props.favourites.isFavourite}
          disabled={favouriteBusy} onClick={() => { void toggleFavourite(); }}/>}
      </div>}
      {favouriteError && <p role="alert">{favouriteError}</p>}
      {item.description && <p className="m365-document-description">{item.description}</p>}
      <DocumentActions links={links} options={props.actions}/>
      {enablePreview && isOpen && <DocumentPreview key={item.url+'|'+(item.fileType||'')} links={links} document={item} service={props.previewService} title={item.title} timeoutMs={props.previewTimeoutMs}/>}
      <DocumentMetadata document={item} fields={props.metadataFields || defaultDocumentMetadata}/>
  </BrandedDetailsPanel>;
};
