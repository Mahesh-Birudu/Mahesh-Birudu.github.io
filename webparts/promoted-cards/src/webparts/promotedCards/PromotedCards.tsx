import * as React from 'react';
import { Icon, Spinner, MessageBar, MessageBarType } from '@fluentui/react';
import { CardItem, safeUrl } from './model';
import './promotedCards.css';
export interface Settings { siteUrl: string; listId: string; webpartTitle: string; webpartSubtitle: string; buttonLabel: string; ctaLabel: string; ctaLink: string; maxItems: number; openInNewTab: boolean; }
export interface Props { settings: Settings; load: () => Promise<CardItem[]>; editMode: boolean; }
export const PromotedCards: React.FC<Props> = ({ settings: s, load, editMode }) => {
    const [items, setItems] = React.useState<CardItem[]>([]), [loading, setLoading] = React.useState(true), [error, setError] = React.useState('');
    React.useEffect(() => { let current = true; setLoading(true); setError(''); void load().then(v => { if (current) setItems(v); }).catch(e => { if (current) setError(e instanceof Error ? e.message : 'Unable to load promoted cards.'); }).finally(() => { if (current) setLoading(false); }); return () => { current = false; }; }, [load]);
    const linkProps = s.openInNewTab ? { target: '_blank', rel: 'noopener noreferrer' } : {};
    if (!s.siteUrl || !s.listId) return editMode ? <MessageBar>Configure the source site and list in Promoted Cards settings.</MessageBar> : null;
    if (loading) return <div className="ds-promoted"><Spinner label="Loading promoted cards" /></div>;
    if (error) return <MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>;
    if (!items.length) return editMode ? <MessageBar>No active promoted cards. Add a URL and check the start/end dates in the source list.</MessageBar> : null;
    const cta = safeUrl(s.ctaLink, s.siteUrl);
    return <section className="ds-promoted" aria-label={s.webpartTitle || 'Promoted cards'}>
        <header>{s.webpartTitle && <h2>{s.webpartTitle}</h2>}{s.webpartSubtitle && <p className="ds-promoted-subtitle">{s.webpartSubtitle}</p>}</header>
        <div className="ds-promoted-grid">{items.map(item => <article className="ds-promoted-card" key={item.id}>
            {item.thumbnail ? <img className="ds-promoted-image" src={item.thumbnail} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = 'none'; }} /> : <div className="ds-promoted-placeholder" aria-hidden="true"><Icon iconName="Photo2" /></div>}
            <div className="ds-promoted-content"><h3>{item.title}</h3>{item.description && <p>{item.description}</p>}</div>
            <a className="ds-promoted-button" href={item.url} {...linkProps} aria-label={`${s.buttonLabel || 'View story'}: ${item.title}${s.openInNewTab ? ' (opens in a new tab)' : ''}`}><span>{s.buttonLabel || 'View story'}</span><Icon iconName="ChevronRight" aria-hidden="true" /></a>
        </article>)}</div>
        {s.ctaLabel && cta && <footer><a className="ds-promoted-more" href={cta} {...linkProps}>{s.ctaLabel}<Icon iconName="Forward" aria-hidden="true" />{s.openInNewTab && <span className="ds-promoted-sr"> (opens in a new tab)</span>}</a></footer>}
    </section>;
};
