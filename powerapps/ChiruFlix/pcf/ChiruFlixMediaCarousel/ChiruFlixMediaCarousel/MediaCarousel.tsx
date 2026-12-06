import * as React from "react";
import { HostedPlayerFrame } from "../../ChiruFlixVideoPlayer/ChiruFlixVideoPlayer/components/HostedPlayerFrame";
import type { YouTubePlayerStatus } from "../../ChiruFlixVideoPlayer/ChiruFlixVideoPlayer/components/HostedPlayerFrame";
import {
  publishPreviewSession,
  subscribeToPreviewSessions
} from "../../../libraries/chiruflix-preview-session/previewSession";
import { MediaItem, parseMediaItems } from "./mediaItems";

const HOVER_DELAY_MS = 650;
let nextCarouselInstance = 1;

interface MediaCarouselProps {
  itemsJson: string;
  isActive: boolean;
  onPreviewActiveChange: (isActive: boolean) => void;
  onSelectItem: (item: MediaItem) => void;
}

export const MediaCarousel = React.memo(function MediaCarousel(
  props: MediaCarouselProps
): React.ReactElement {
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const hoverTimerRef = React.useRef<number | undefined>(undefined);
  const instanceIdRef = React.useRef<string | null>(null);
  const claimedPreviewRef = React.useRef(false);
  if (!instanceIdRef.current) {
    instanceIdRef.current = `media-carousel-${nextCarouselInstance}`;
    nextCarouselInstance += 1;
  }
  const instanceId = instanceIdRef.current;
  const [activePreviewId, setActivePreviewId] = React.useState<string | null>(null);
  const [hoveredItemId, setHoveredItemId] = React.useState<string | null>(null);
  const [rowHovered, setRowHovered] = React.useState(false);
  const [rowFocused, setRowFocused] = React.useState(false);
  const [hasPrevious, setHasPrevious] = React.useState(false);
  const [hasNext, setHasNext] = React.useState(false);
  const parsed = React.useMemo(() => parseMediaItems(props.itemsJson), [props.itemsJson]);
  const activePreviewItem = parsed.items.find((item) => item.id === activePreviewId);
  const hasActivePreview = props.isActive && Boolean(activePreviewItem?.videoUrl);

  const updateScrollState = React.useCallback((): void => {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }

    setHasPrevious(scroller.scrollLeft > 1);
    setHasNext(scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1);
  }, []);

  React.useEffect(() => {
    updateScrollState();
    const scroller = scrollerRef.current;
    if (!scroller) {
      return undefined;
    }

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateScrollState);
      observer.observe(scroller);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", updateScrollState);
    return () => window.removeEventListener("resize", updateScrollState);
  }, [parsed.items.length, updateScrollState]);

  React.useEffect(() => {
    if (claimedPreviewRef.current !== hasActivePreview) {
      claimedPreviewRef.current = hasActivePreview;
      publishPreviewSession({ ownerId: instanceId, active: hasActivePreview });
    }
    props.onPreviewActiveChange(hasActivePreview);
  }, [hasActivePreview, instanceId, props.onPreviewActiveChange]);

  React.useEffect(() => {
    if (props.isActive) {
      return;
    }

    if (hoverTimerRef.current !== undefined) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = undefined;
    }
    setActivePreviewId(null);
    setHoveredItemId(null);
    setRowHovered(false);
  }, [props.isActive]);

  React.useEffect(
    () => () => {
      if (hoverTimerRef.current !== undefined) {
        window.clearTimeout(hoverTimerRef.current);
      }
    },
    []
  );

  const clearPendingPreview = (): void => {
    if (hoverTimerRef.current !== undefined) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = undefined;
    }
  };

  const activatePreview = (itemId: string): void => {
    clearPendingPreview();
    setActivePreviewId(itemId);
  };

  React.useEffect(() => {
    return subscribeToPreviewSessions(({ ownerId, active }) => {
      if (!active || ownerId === instanceId) {
        return;
      }

      clearPendingPreview();
      setActivePreviewId(null);
      setHoveredItemId(null);
    });
  }, [instanceId]);

  React.useEffect(
    () => () => {
      clearPendingPreview();
      if (claimedPreviewRef.current) {
        claimedPreviewRef.current = false;
        publishPreviewSession({
          ownerId: instanceId,
          active: false
        });
      }
    },
    [instanceId]
  );

  const beginHoverPreview = (item: MediaItem): void => {
    if (!props.isActive) {
      return;
    }

    clearPendingPreview();
    hoverTimerRef.current = window.setTimeout(() => {
      hoverTimerRef.current = undefined;
      setHoveredItemId(item.id);
      if (item.videoUrl) {
        activatePreview(item.id);
      }
    }, HOVER_DELAY_MS);
  };

  const stopCardPreview = (): void => {
    clearPendingPreview();
    setHoveredItemId(null);
    setActivePreviewId(null);
  };

  const toggleTouchPreview = (item: MediaItem): void => {
    if (!props.isActive || !item.videoUrl) {
      return;
    }

    clearPendingPreview();
    if (activePreviewId === item.id) {
      setActivePreviewId(null);
      setHoveredItemId(null);
    } else {
      setHoveredItemId(item.id);
      activatePreview(item.id);
    }
  };

  const handlePreviewStatus = React.useCallback((status: YouTubePlayerStatus): void => {
    if (
      status.playerState === "previewEnded" ||
      status.playerState === "ended" ||
      status.playerState === "stopped" ||
      status.playerState === "autoplayBlocked" ||
      status.playerState === "error"
    ) {
      setActivePreviewId(null);
    }
  }, []);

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

  return (
    <div className="chiruflix-carousel">
      {parsed.error ? (
        <div className="chiruflix-carousel__error" role="alert">
          {parsed.error}
        </div>
      ) : (
        <div
          className="chiruflix-carousel__viewport"
          onMouseEnter={() => setRowHovered(true)}
          onMouseLeave={() => setRowHovered(false)}
          onFocusCapture={() => setRowFocused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setRowFocused(false);
            }
          }}
        >
          <div
            ref={scrollerRef}
            className="chiruflix-carousel__scroller"
            role="region"
            aria-label="Media carousel"
            tabIndex={0}
            onScroll={updateScrollState}
            onKeyDown={handleKeyboardScroll}
          >
            <div className="chiruflix-carousel__track">
              {parsed.items.map((item) => {
                const isExpanded = hoveredItemId === item.id || activePreviewId === item.id;
                const hasPreview = activePreviewId === item.id && props.isActive && Boolean(item.videoUrl);

                return (
                  <article
                    className={`chiruflix-carousel__card${isExpanded ? " chiruflix-carousel__card--expanded" : ""}`}
                    key={item.id}
                    aria-label={item.title}
                    tabIndex={0}
                    onMouseEnter={() => beginHoverPreview(item)}
                    onMouseLeave={stopCardPreview}
                    onFocus={(event) => {
                      if (event.target === event.currentTarget) {
                        beginHoverPreview(item);
                      }
                    }}
                    onBlur={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget)) {
                        stopCardPreview();
                      }
                    }}
                  >
                    <div className="chiruflix-carousel__media">
                      {item.thumbnailUrl ? (
                        <img src={item.thumbnailUrl} alt="" loading="lazy" />
                      ) : (
                        <div className="chiruflix-carousel__no-art">Artwork unavailable</div>
                      )}
                      {hasPreview && item.videoUrl && (
                        <div className="chiruflix-carousel__preview">
                          <HostedPlayerFrame
                            videoUrl={item.videoUrl}
                            thumbnailUrl={item.thumbnailUrl}
                            isActive={true}
                            onPlayerStatusChange={handlePreviewStatus}
                          />
                        </div>
                      )}
                      <button
                        className="chiruflix-carousel__touch-preview"
                        type="button"
                        aria-label={activePreviewId === item.id ? `Stop ${item.title} preview` : `Preview ${item.title}`}
                        aria-pressed={activePreviewId === item.id}
                        onClick={() => toggleTouchPreview(item)}
                      >
                        {activePreviewId === item.id ? "Stop preview" : "Preview"}
                      </button>
                    </div>
                    <div className="chiruflix-carousel__details">
                      <h3>{item.title}</h3>
                      {(item.movie || item.category || item.genre) && (
                        <p>
                          {[item.movie, item.category, item.genre].filter(Boolean).join(" · ")}
                        </p>
                      )}
                      {isExpanded && (
                        <button
                          className="chiruflix-carousel__play"
                          type="button"
                          disabled={!item.videoUrl}
                          onMouseEnter={(event) => event.stopPropagation()}
                          onClick={(event) => {
                            event.stopPropagation();
                            props.onSelectItem(item);
                          }}
                        >
                          Play
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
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
    </div>
  );
});
