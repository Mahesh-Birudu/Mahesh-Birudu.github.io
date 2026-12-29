import * as React from 'react';

import { groupFooter } from '../../../../extensions/m365-extensions/src/modules/footer/model';



const isFeedbackLink = (title: string): boolean => {
    return /^(?:intranet\s+)?feedback(?:\s*(?:&|and)\s*(?:ideas|suggestions))?$/i
        .test(title.trim());
};

export function DemoFooter({
    feedbackOpen,
    onFeedback
}: {
    feedbackOpen: boolean;
    onFeedback: () => void;
}): React.ReactElement {

    const site = '#home';

    const rows = [
        {
            Id: 1,
            Title: 'Dev Stories Privacy Notice',
            SortOrder: 1,
            GroupHeader: 'Privacy',
            URL: '#privacy'
        },
        {
            Id: 2,
            Title: 'Feedback & Ideas',
            SortOrder: 2,
            GroupHeader: 'Feedback & Ideas',
            URL: ''
        },
        {
            Id: 3,
            Title: 'Contact Intranet Team',
            SortOrder: 2,
            GroupHeader: 'Feedback & Ideas',
            URL: '#people'
        },
        {
            Id: 4,
            Title: 'Intranet Help Center',
            SortOrder: 3,
            GroupHeader: 'Help',
            URL: './#setup'
        },
        {
            Id: 5,
            Title: 'Academia Learning Hub',
            SortOrder: 4,
            GroupHeader: 'Learning',
            URL: '#documents'
        },
        {
            Id: 6,
            Title: 'Service Updates',
            SortOrder: 5,
            GroupHeader: 'Services',
            URL: '#it'
        }
    ].map(row => ({
        ...row,
        URL: row.URL
            ? new URL(row.URL, window.location.href).href
            : ''
    }));

    const groups = groupFooter(
        rows,
        {
            title: 'Title',
            order: 'SortOrder',
            group: 'GroupHeader',
            url: 'URL'
        },
        window.location.origin
    );

    const error = undefined as string | undefined;

    const [logoFailed, setLogoFailed] = React.useState(false);
    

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
                                    src="logo.svg"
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
                                                        onFeedback()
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
            
        </>
    );
}
