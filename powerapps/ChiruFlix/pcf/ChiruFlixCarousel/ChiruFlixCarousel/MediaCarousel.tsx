import * as React from "react";
import * as ReactDOM from "react-dom";
import {
  MediaItem,
  parseMediaItems
} from "../../ChiruFlixMediaCarousel/ChiruFlixMediaCarousel/mediaItems";
import { calculatePreviewPosition } from "./previewPosition";

const HOVER_DELAY_MS = 350;
const CLOSE_DELAY_MS = 180;
const PREVIEW_WIDTH = 340;
const PREVIEW_HEIGHT_ESTIMATE = 390;

type CarouselAction = "Play" | "MoreInfo";

interface MediaCarouselProps {
  itemsJson: string;
  rowLabel: string;
  isActive: boolean;
  onPreviewActiveChange: (isActive: boolean) => void;
  onSelectAction: (action: CarouselAction, item: MediaItem) => void;
}

interface PreviewCardProps {
  item: MediaItem;
  anchor: HTMLElement;
  isInMyList: boolean;
  isLiked: boolean;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
  onToggleMyList: () => void;
  onToggleLike: () => void;
  onSelectAction: (action: CarouselAction, item: MediaItem) => void;
  onRequestClose: () => void;
}

interface Position {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
}

function PreviewCard(props: PreviewCardProps): React.ReactPortal | null {
  const panelRef = React.useRef<HTMLDivElement>(null);
  const [position, setPosition] = React.useState<Position>({
    left: 8,
    top: 8,
    width: Math.min(PREVIEW_WIDTH, Math.max(0, window.innerWidth - 16)),
    maxHeight: Math.max(0, window.innerHeight - 16)
  });

  React.useLayoutEffect(() => {
    const updatePosition = (): void => {
      const panel = panelRef.current;
      if (!panel || !props.anchor.isConnected) {
        return;
      }

      const anchorRect = props.anchor.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
      setPosition(
        calculatePreviewPosition({
          anchor: {
            left: anchorRect.left,
            top: anchorRect.top,
            bottom: anchorRect.bottom,
            width: anchorRect.width
          },
          overlayWidth: panelRect.width || PREVIEW_WIDTH,
          overlayHeight: panelRect.height || PREVIEW_HEIGHT_ESTIMATE,
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight
        })
      );
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(updatePosition);
      resizeObserver.observe(props.anchor);
      if (panelRef.current) {
        resizeObserver.observe(panelRef.current);
      }
    }

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      resizeObserver?.disconnect();
    };
  }, [props.anchor]);

  if (!document.body) {
    return null;
  }

  return ReactDOM.createPortal(
    <div
      ref={panelRef}
      className="chiruflix-carousel__preview"
      role="dialog"
      aria-label={`${props.item.title} details`}
      style={{
        left: position.left,
        top: position.top,
        width: position.width,
        maxHeight: position.maxHeight
      }}
      onMouseEnter={props.onPointerEnter}
      onMouseLeave={props.onPointerLeave}
      onFocusCapture={props.onPointerEnter}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          props.onPointerLeave();
        }
      }}
    >
      <button
        className="chiruflix-carousel__close"
        type="button"
        aria-label="Close preview"
        onClick={props.onRequestClose}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      </button>
      <div className="chiruflix-carousel__preview-art">
        {props.item.thumbnailUrl ? (
          <img src={props.item.thumbnailUrl} alt={`${props.item.title} thumbnail`} />
        ) : (
          <div className="chiruflix-carousel__no-art">Artwork unavailable</div>
        )}
      </div>
      <div className="chiruflix-carousel__preview-content">
        <h3>{props.item.title}</h3>
        <div className="chiruflix-carousel__actions">
          <button
            className="chiruflix-carousel__action chiruflix-carousel__action--play"
            type="button"
            disabled={!props.item.videoUrl}
            onClick={() => props.onSelectAction("Play", props.item)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
            Play
          </button>
          <button
            className="chiruflix-carousel__action"
            type="button"
            aria-pressed={props.isInMyList}
            onClick={props.onToggleMyList}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {props.isInMyList ? (
                <path d="m5 12 4 4L19 6" />
              ) : (
                <path d="M12 5v14M5 12h14" />
              )}
            </svg>
            {props.isInMyList ? "Remove from My List" : "Add to My List"}
          </button>
          <button
            className="chiruflix-carousel__action"
            type="button"
            aria-pressed={props.isLiked}
            onClick={props.onToggleLike}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 10v10H4V10h3Zm3 10h7.2a2 2 0 0 0 1.9-1.4l1.5-5A2 2 0 0 0 18.7 11H14l.7-3.1A2.4 2.4 0 0 0 12.4 5L10 10v10Z" />
            </svg>
            {props.isLiked ? "Unlike" : "Like"}
          </button>
          <button
            className="chiruflix-carousel__action"
            type="button"
            onClick={() => props.onSelectAction("MoreInfo", props.item)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5m0-8h.01" />
            </svg>
            More Info
          </button>
        </div>
        <dl className="chiruflix-carousel__metadata">
          {props.item.movie && (
            <div>
              <dt>Movie</dt>
              <dd>{props.item.movie}</dd>
            </div>
          )}
          {props.item.category && (
            <div>
              <dt>Category</dt>
              <dd>{props.item.category}</dd>
            </div>
          )}
          {props.item.channel && (
            <div>
              <dt>Channel</dt>
              <dd>{props.item.channel}</dd>
            </div>
          )}
          {props.item.genre && (
            <div>
              <dt>Genre</dt>
              <dd>{props.item.genre}</dd>
            </div>
          )}
        </dl>
        <p className="chiruflix-carousel__session-note">
          Like and My List changes are session-only.
        </p>
      </div>
    </div>,
    document.body
  );
}

export const MediaCarousel = React.memo(function MediaCarousel(
  props: MediaCarouselProps
): React.ReactElement {
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const cardRefs = React.useRef<Map<string, HTMLElement>>(new Map());
  const openTimerRef = React.useRef<number | undefined>(undefined);
  const closeTimerRef = React.useRef<number | undefined>(undefined);
  const [activePreviewId, setActivePreviewId] = React.useState<string | null>(null);
  const [rowHovered, setRowHovered] = React.useState(false);
  const [rowFocused, setRowFocused] = React.useState(false);
  const [hasPrevious, setHasPrevious] = React.useState(false);
  const [hasNext, setHasNext] = React.useState(false);
  const [myList, setMyList] = React.useState<Set<string>>(() => new Set());
  const [likedItems, setLikedItems] = React.useState<Set<string>>(() => new Set());
  const parsed = React.useMemo(() => parseMediaItems(props.itemsJson), [props.itemsJson]);
  const activePreviewItem = parsed.items.find((item) => item.id === activePreviewId);
  const activePreviewAnchor = activePreviewId ? cardRefs.current.get(activePreviewId) : undefined;
  const hasActivePreview = props.isActive && Boolean(activePreviewItem);
  const onPreviewActiveChange = props.onPreviewActiveChange;

  const updateScrollState = React.useCallback((): void => {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }

    setHasPrevious(scroller.scrollLeft > 1);
    setHasNext(scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1);
  }, []);

  const clearOpenTimer = React.useCallback((): void => {
    if (openTimerRef.current !== undefined) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = undefined;
    }
  }, []);

  const clearCloseTimer = React.useCallback((): void => {
    if (closeTimerRef.current !== undefined) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = undefined;
    }
  }, []);

  const closePreview = React.useCallback((): void => {
    clearOpenTimer();
    clearCloseTimer();
    setActivePreviewId(null);
  }, [clearCloseTimer, clearOpenTimer]);

  const scheduleClose = React.useCallback((): void => {
    clearOpenTimer();
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = undefined;
      setActivePreviewId(null);
    }, CLOSE_DELAY_MS);
  }, [clearCloseTimer, clearOpenTimer]);

  const beginPreview = React.useCallback(
    (item: MediaItem): void => {
      if (!props.isActive) {
        return;
      }

      clearOpenTimer();
      clearCloseTimer();
      openTimerRef.current = window.setTimeout(() => {
        openTimerRef.current = undefined;
        setActivePreviewId(item.id);
      }, HOVER_DELAY_MS);
    },
    [clearCloseTimer, clearOpenTimer, props.isActive]
  );

  React.useEffect(() => {
    updateScrollState();
    const scroller = scrollerRef.current;
    if (!scroller) {
      return undefined;
    }

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(updateScrollState);
      resizeObserver.observe(scroller);
      if (scroller.firstElementChild) {
        resizeObserver.observe(scroller.firstElementChild);
      }
    }

    window.addEventListener("resize", updateScrollState);
    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", updateScrollState);
    };
  }, [parsed.items.length, updateScrollState]);

  React.useEffect(() => {
    onPreviewActiveChange(hasActivePreview);
  }, [hasActivePreview, onPreviewActiveChange]);

  React.useEffect(
    () => () => {
      clearOpenTimer();
      clearCloseTimer();
      onPreviewActiveChange(false);
    },
    [clearCloseTimer, clearOpenTimer, onPreviewActiveChange]
  );

  React.useEffect(() => {
    if (props.isActive) {
      return;
    }

    closePreview();
    setRowHovered(false);
  }, [closePreview, props.isActive]);

  React.useEffect(() => {
    if (!activePreviewId) {
      return undefined;
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        const anchor = cardRefs.current.get(activePreviewId);
        closePreview();
        anchor?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activePreviewId, closePreview]);

  React.useEffect(
    () => () => {
      cardRefs.current.clear();
    },
    []
  );

  const handleKeyboardScroll = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      return;
    }

    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }

    event.preventDefault();
    scroller.scrollBy({
      left: event.key === "ArrowRight" ? scroller.clientWidth * 0.8 : -scroller.clientWidth * 0.8,
      behavior: "smooth"
    });
  };

  const scrollByPage = (direction: -1 | 1): void => {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }

    scroller.scrollBy({
      left: direction * scroller.clientWidth * 0.8,
      behavior: "smooth"
    });
  };

  const toggleSetValue = (
    current: Set<string>,
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    itemId: string
  ): void => {
    const next = new Set(current);
    if (next.has(itemId)) {
      next.delete(itemId);
    } else {
      next.add(itemId);
    }
    setter(next);
  };

  const handleAction = (action: CarouselAction, item: MediaItem): void => {
    closePreview();
    props.onSelectAction(action, item);
  };

  const toggleTouchPreview = (item: MediaItem): void => {
    if (!props.isActive) {
      return;
    }

    clearOpenTimer();
    clearCloseTimer();
    setActivePreviewId((current) => (current === item.id ? null : item.id));
  };

  return (
    <div
      className="chiruflix-carousel"
      onMouseEnter={() => setRowHovered(true)}
      onMouseLeave={() => setRowHovered(false)}
      onFocusCapture={() => setRowFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setRowFocused(false);
        }
      }}
    >
      {parsed.error ? (
        <div className="chiruflix-carousel__error" role="alert">
          {parsed.error}
        </div>
      ) : (
        <div className="chiruflix-carousel__viewport">
          <div
            ref={scrollerRef}
            className="chiruflix-carousel__scroller"
            role="region"
            aria-label={props.rowLabel || "ChiruFlix media"}
            tabIndex={0}
            onScroll={updateScrollState}
            onKeyDown={handleKeyboardScroll}
          >
            <div className="chiruflix-carousel__track">
              {parsed.items.map((item) => (
                <article
                  className="chiruflix-carousel__card"
                  key={item.id}
                  ref={(node) => {
                    if (node) {
                      cardRefs.current.set(item.id, node);
                    } else {
                      cardRefs.current.delete(item.id);
                    }
                  }}
                  aria-label={item.title}
                  tabIndex={0}
                  onMouseEnter={() => beginPreview(item)}
                  onMouseLeave={scheduleClose}
                  onFocus={(event) => {
                    if (event.target === event.currentTarget) {
                      beginPreview(item);
                    }
                  }}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) {
                      scheduleClose();
                    }
                  }}
                >
                  <div className="chiruflix-carousel__media">
                    {item.thumbnailUrl ? (
                      <img src={item.thumbnailUrl} alt="" loading="lazy" />
                    ) : (
                      <div className="chiruflix-carousel__no-art">Artwork unavailable</div>
                    )}
                    <button
                      className="chiruflix-carousel__touch-preview"
                      type="button"
                      aria-label={
                        activePreviewId === item.id ? `Close ${item.title} preview` : `Preview ${item.title}`
                      }
                      aria-pressed={activePreviewId === item.id}
                      onClick={() => toggleTouchPreview(item)}
                    >
                      {activePreviewId === item.id ? "Close preview" : "Preview"}
                    </button>
                  </div>
                  <div className="chiruflix-carousel__card-details">
                    <h3>{item.title}</h3>
                    {(item.movie || item.category) && (
                      <p>{[item.movie, item.category].filter(Boolean).join(" · ")}</p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
          {(rowHovered || rowFocused) && hasPrevious && (
            <button
              className="chiruflix-carousel__arrow chiruflix-carousel__arrow--previous"
              type="button"
              aria-label="Scroll to previous items"
              onClick={() => scrollByPage(-1)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
          )}
          {(rowHovered || rowFocused) && hasNext && (
            <button
              className="chiruflix-carousel__arrow chiruflix-carousel__arrow--next"
              type="button"
              aria-label="Scroll to more items"
              onClick={() => scrollByPage(1)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          )}
        </div>
      )}
      {props.isActive && activePreviewItem && activePreviewAnchor && (
        <PreviewCard
          item={activePreviewItem}
          anchor={activePreviewAnchor}
          isInMyList={myList.has(activePreviewItem.id)}
          isLiked={likedItems.has(activePreviewItem.id)}
          onPointerEnter={() => {
            clearCloseTimer();
            setRowHovered(true);
          }}
          onPointerLeave={() => {
            setRowHovered(false);
            scheduleClose();
          }}
          onToggleMyList={() => toggleSetValue(myList, setMyList, activePreviewItem.id)}
          onToggleLike={() => toggleSetValue(likedItems, setLikedItems, activePreviewItem.id)}
          onSelectAction={handleAction}
          onRequestClose={closePreview}
        />
      )}
    </div>
  );
});
