import * as React from 'react';

import {
    Panel,
    PanelType,
    PrimaryButton,
    DefaultButton,
    Spinner,
    MessageBar,
    MessageBarType,
    IButtonStyles,
    IPanelStyles
} from '@fluentui/react';

import { FeedbackProps, FeedbackTerm } from './Feedback.props';
import { FeedbackService } from './FeedbackService';
import { brand, brandStyle } from '@mahesh/m365-search-brand';

import styles from './FeedbackPanel.module.scss';

const faces = ['😞', '🙁', '😐', '🙂', '😄'];

const labels = [
    'Very poor',
    'Poor',
    'Average',
    'Good',
    'Excellent'
];

/* Shared branding variables */

const branding = brandStyle(undefined) as React.CSSProperties;

/* Fluent UI Panel branding */

const panelStyles: Partial<IPanelStyles> = {
    main: {
        backgroundColor: brand.surface,
        fontFamily: brand.font
    },
    headerText: {
        color: brand.ink,
        fontFamily: brand.font,
        fontSize: 22,
        fontWeight: 600
    },
    content: {
        color: brand.ink,
        fontFamily: brand.font
    },
    footer: {
        backgroundColor: brand.surface,
        borderTop: `1px solid ${brand.border}`
    },
    closeButton: {
        color: brand.muted,
        selectors: {
            ':hover': {
                color: brand.primary,
                backgroundColor: brand.soft
            }
        }
    }
};

/* Primary button branding */

const primaryButtonStyles: Partial<IButtonStyles> = {
    root: {
        backgroundColor: brand.primary,
        borderColor: brand.primary,
        color: brand.surface,
        fontFamily: brand.font,
        borderRadius: brand.radius,
        minHeight: 42,
        padding: '0 22px',
        transition: 'filter 180ms ease'
    },
    rootHovered: {
        backgroundColor: brand.primary,
        borderColor: brand.primary,
        color: brand.surface,
        filter: 'brightness(0.92)'
    },
    rootPressed: {
        backgroundColor: brand.primary,
        borderColor: brand.primary,
        color: brand.surface,
        filter: 'brightness(0.85)'
    },
    rootDisabled: {
        backgroundColor: brand.soft,
        borderColor: brand.border,
        color: brand.muted
    },
    label: {
        fontWeight: 600,
        fontSize: 14
    }
};

/* Secondary button branding */

const defaultButtonStyles: Partial<IButtonStyles> = {
    root: {
        backgroundColor: brand.surface,
        borderColor: brand.border,
        color: brand.ink,
        fontFamily: brand.font,
        borderRadius: brand.radius,
        minHeight: 42,
        padding: '0 22px',
        transition: 'background-color 180ms ease'
    },
    rootHovered: {
        backgroundColor: brand.soft,
        borderColor: brand.primary,
        color: brand.primary
    },
    rootPressed: {
        backgroundColor: brand.soft,
        borderColor: brand.primary,
        color: brand.primary
    },
    rootDisabled: {
        backgroundColor: brand.soft,
        borderColor: brand.border,
        color: brand.muted
    },
    label: {
        fontSize: 14,
        fontWeight: 600
    }
};

export function FeedbackPanel({
    isOpen,
    onDismiss,
    site,
    client
}: FeedbackProps): React.ReactElement {

    const service = React.useMemo(
        () => new FeedbackService(client, site),
        [client, site]
    );

    const [options, setOptions] = React.useState<{
        positives: FeedbackTerm[];
        negatives: FeedbackTerm[];
    }>({
        positives: [],
        negatives: []
    });

    const [rating, setRating] = React.useState(0);

    const [positives, setPositives] =
        React.useState<FeedbackTerm[]>([]);

    const [negatives, setNegatives] =
        React.useState<FeedbackTerm[]>([]);

    const [comments, setComments] = React.useState('');
    const [loading, setLoading] = React.useState(false);
    const [saving, setSaving] = React.useState(false);
    const [ready, setReady] = React.useState(false);
    const [error, setError] = React.useState('');
    const [done, setDone] = React.useState(false);

    /* Load Managed Metadata feedback options */

    React.useEffect(() => {

        if (!isOpen) return;

        let active = true;

        setLoading(true);
        setReady(false);
        setError('');
        setDone(false);
        setRating(0);
        setPositives([]);
        setNegatives([]);
        setComments('');

        setOptions({
            positives: [],
            negatives: []
        });

        service.load()
            .then(
                result => {
                    if (active) {
                        setOptions(result);
                        setReady(true);
                    }
                },
                err => {
                    if (active) {
                        setError(
                            err instanceof Error
                                ? err.message
                                : String(err)
                        );
                    }
                }
            )
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };

    }, [isOpen, service]);

    /* Multiple Managed Metadata selections */

    const toggle = (
        term: FeedbackTerm,
        setter: React.Dispatch<
            React.SetStateAction<FeedbackTerm[]>
        >
    ): void => {

        setter(selected =>
            selected.some(item => item.id === term.id)
                ? selected.filter(item => item.id !== term.id)
                : [...selected, term]
        );
    };

    /* Feedback option chips */

    const chips = (
        title: string,
        terms: FeedbackTerm[],
        selected: FeedbackTerm[],
        setter: React.Dispatch<
            React.SetStateAction<FeedbackTerm[]>
        >,
        negative: boolean
    ): React.ReactElement => (

        <fieldset className={styles.section}>

            <legend>{title}</legend>

            <p>Select all that apply</p>

            <div className={styles.chips}>

                {terms.map(term => {

                    const isSelected = selected.some(
                        item => item.id === term.id
                    );

                    return (
                        <button
                            type="button"
                            key={term.id}
                            disabled={saving}
                            aria-pressed={isSelected}
                            className={
                                negative
                                    ? styles.negative
                                    : styles.positive
                            }
                            onClick={() => toggle(term, setter)}
                        >
                            {isSelected && (
                                <span
                                    className={styles.checkmark}
                                    aria-hidden="true"
                                >
                                    ✓
                                </span>
                            )}

                            {term.label}

                        </button>
                    );
                })}

            </div>

        </fieldset>
    );

    /* Submit feedback to SharePoint */

    const submit = async (): Promise<void> => {

        if (!rating || saving || !ready) return;

        setSaving(true);
        setError('');

        try {

            await service.submit({
                rating,
                positives,
                negatives,
                comments,
                pageUrl:
                    window.location.origin +
                    window.location.pathname
            });

            setDone(true);

        } catch (err) {

            setError(
                err instanceof Error
                    ? err.message
                    : String(err)
            );

        } finally {

            setSaving(false);

        }
    };

    /* Panel footer buttons */

    const renderFooter = (): React.ReactElement => (

        <div
            className={styles.actions}
            style={branding}
        >

            {!done && (
                <PrimaryButton
                    text={
                        saving
                            ? 'Submitting…'
                            : 'Submit feedback'
                    }
                    disabled={!rating || saving || !ready}
                    styles={primaryButtonStyles}
                    onClick={() => {
                        void submit();
                    }}
                />
            )}

            <DefaultButton
                text={done ? 'Close' : 'Cancel'}
                disabled={saving}
                styles={defaultButtonStyles}
                onClick={onDismiss}
            />

        </div>
    );

    return (

        <Panel
            isOpen={isOpen}
            onDismiss={() => {
                if (!saving) {
                    onDismiss();
                }
            }}
            isBlocking
            type={PanelType.custom}
            customWidth="min(100vw, 580px)"
            headerText="Tell us how we're doing"
            closeButtonAriaLabel="Close feedback"
            isFooterAtBottom
            styles={panelStyles}
            onRenderFooterContent={renderFooter}
        >

            <div
                className={styles.body}
                style={branding}
            >

                <div
                    className={styles.brandAccent}
                    aria-hidden="true"
                />

                {error && (
                    <MessageBar
                        messageBarType={MessageBarType.error}
                    >
                        {error}
                    </MessageBar>
                )}

                {done ? (

                    <div className={styles.success}>

                        <div
                            className={styles.successIcon}
                            aria-hidden="true"
                        >
                            ✓
                        </div>

                        <h2>Thank you for your feedback!</h2>

                        <p>
                            Your feedback has been submitted
                            successfully.
                        </p>

                        <p>
                            Your suggestions help us create a
                            better intranet experience.
                        </p>

                    </div>

                ) : (

                    <>

                        <p className={styles.intro}>
                            Help us make your intranet
                            experience better.
                        </p>

                        {/* Emoji rating */}

                        <fieldset className={styles.section}>

                            <legend>
                                How was your experience today?
                            </legend>

                            <div className={styles.ratings}>

                                {faces.map((face, index) => (

                                    <button
                                        type="button"
                                        key={face}
                                        disabled={saving}
                                        aria-pressed={
                                            rating === index + 1
                                        }
                                        onClick={() =>
                                            setRating(index + 1)
                                        }
                                    >

                                        <span aria-hidden="true">
                                            {face}
                                        </span>

                                        {labels[index]}

                                    </button>

                                ))}

                            </div>

                        </fieldset>

                        {/* Managed Metadata options */}

                        {loading ? (

                            <div className={styles.loading}>

                                <Spinner
                                    label="Loading feedback options…"
                                    styles={{
                                        circle: {
                                            borderTopColor:
                                                brand.primary
                                        },
                                        label: {
                                            color: brand.muted,
                                            fontFamily: brand.font
                                        }
                                    }}
                                />

                            </div>

                        ) : (

                            <>

                                {chips(
                                    'What worked well?',
                                    options.positives,
                                    positives,
                                    setPositives,
                                    false
                                )}

                                {chips(
                                    'What could we improve?',
                                    options.negatives,
                                    negatives,
                                    setNegatives,
                                    true
                                )}

                            </>

                        )}

                        {/* Additional comments */}

                        <label className={styles.comment}>

                            Anything else you would like to share?

                            <textarea
                                disabled={saving}
                                rows={5}
                                value={comments}
                                onChange={event =>
                                    setComments(event.target.value)
                                }
                                placeholder="Share your suggestions…"
                            />

                        </label>

                        {/* Privacy notice */}

                        <p className={styles.privacy}>
                            Your name and the current page address
                            are recorded with your feedback.
                        </p>

                    </>

                )}

            </div>

        </Panel>
    );
}