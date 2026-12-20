import * as React from 'react';
import { SPHttpClient } from '@microsoft/sp-http';
import { FooterGroup } from './model';
import { FeedbackPanel } from './feedback/FeedbackPanel';
import './footer.css';

const isFeedbackLink = (title: string): boolean => {
    return /^(?:intranet\s+)?feedback(?:\s*(?:&|and)\s*(?:ideas|suggestions))?$/i
        .test(title.trim());
};

export function SiteFooter({
    groups,
    site,
    error,
    client
}: {
    groups: FooterGroup[];
    site: string;
    error?: string;
    client: SPHttpClient;
}): React.ReactElement {

    const [logoFailed, setLogoFailed] = React.useState(false);
    const [feedbackOpen, setFeedbackOpen] = React.useState(false);

    return (
        <>
            <footer
                className="ds-site-footer"
                aria-label="Dev Stories footer"
            >
                <div className="ds-site-footer-inner">

                    {/* Footer Branding */}
                    <div className="ds-site-footer-brand">
                        <a href={site} aria-label="Dev Stories home">
                            {logoFailed ? (
                                <strong>Dev Stories</strong>
                            ) : (
                                <img
                                    src={site + '/SiteAssets/Devstories.svg'}
                                    alt="Dev Stories"
                                    onError={() => setLogoFailed(true)}
                                />
                            )}
                        </a>

                        <p>
                            © {new Date().getFullYear()} Dev Stories.
                            All rights reserved.
                        </p>
                    </div>

                    {/* Footer Navigation */}
                    <nav
                        className="ds-site-footer-groups"
                        aria-label="Footer links"
                    >
                        {groups.map((group, index) => (
                            <section
                                key={group.label || 'ungrouped'}
                                aria-labelledby={
                                    group.label
                                        ? 'ds-footer-group-' + index
                                        : undefined
                                }
                                aria-label={
                                    group.label
                                        ? undefined
                                        : 'Other links'
                                }
                            >
                                {group.label && (
                                    <h2 id={'ds-footer-group-' + index}>
                                        {group.label}
                                    </h2>
                                )}

                                <ul>
                                    {group.links.map(link => (
                                        <li key={link.id}>

                                            {isFeedbackLink(link.title) ? (
                                                <button
                                                    type="button"
                                                    className="ds-footer-feedback-link"
                                                    aria-haspopup="dialog"
                                                    aria-expanded={feedbackOpen}
                                                    onClick={() =>
                                                        setFeedbackOpen(true)
                                                    }
                                                >
                                                    {link.title}
                                                </button>
                                            ) : link.url ? (
                                                <a href={link.url}>
                                                    {link.title}
                                                </a>
                                            ) : (
                                                <span>
                                                    {link.title}
                                                </span>
                                            )}

                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ))}

                        {error && (
                            <p
                                role="status"
                                className="ds-site-footer-status"
                            >
                                {error}
                            </p>
                        )}
                    </nav>
                </div>
            </footer>

            {/* Feedback Slide-out Panel */}
            <FeedbackPanel
                isOpen={feedbackOpen}
                onDismiss={() => setFeedbackOpen(false)}
                site={site}
                client={client}
            />
        </>
    );
}