import * as React from "react";
import { subscribeToPreviewSessions } from "../../../../libraries/chiruflix-preview-session/previewSession";
import { getVideoId } from "../utils/youtubeUrl";

const PLAYER_URL = "https://mahesh-birudu.github.io/projects/chiruflix-player/";
const PLAYER_ORIGIN = new URL(PLAYER_URL).origin;
const PRIVACY_URL = `${PLAYER_URL}privacy.html`;
const TERMS_URL = `${PLAYER_URL}terms.html`;
const PROTOCOL = "chiruflix.player.v1";
const AUTOPLAY_DELAY_MS = 3000;
const HANDSHAKE_TIMEOUT_MS = 10000;

export interface YouTubePlayerStatus {
  isPlaying: boolean;
  isMuted: boolean;
  playerState: string;
  playerError: string;
  isReady: boolean;
}

interface HostedPlayerFrameProps {
  videoUrl: string;
  thumbnailUrl: string;
  isActive: boolean;
  onPlayerStatusChange: (status: YouTubePlayerStatus) => void;
}

interface PlayerMessage {
  protocol: string;
  type: string;
  nonce?: string;
  playerState?: string;
  isPlaying?: boolean;
  isMuted?: boolean;
  isReady?: boolean;
  playerError?: string;
  requiresConsent?: boolean;
}

const INITIAL_STATUS: YouTubePlayerStatus = {
  isPlaying: false,
  isMuted: true,
  playerState: "idle",
  playerError: "",
  isReady: false
};

function createSessionNonce(): string {
  if (!window.crypto?.getRandomValues) {
    throw new Error("Secure random values are unavailable in this browser.");
  }

  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export const HostedPlayerFrame = React.memo(function HostedPlayerFrame(
  props: HostedPlayerFrameProps
): React.ReactElement {
  const playerHostRef = React.useRef<HTMLDivElement>(null);
  const sessionRef = React.useRef<{ send: (type: string) => void } | null>(null);
  const carouselPauseOwnerRef = React.useRef<string | null>(null);
  const statusRef = React.useRef<YouTubePlayerStatus>(INITIAL_STATUS);
  const [showVideo, setShowVideo] = React.useState(false);
  const [isReady, setIsReady] = React.useState(false);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [isMuted, setIsMuted] = React.useState(true);
  const [requiresConsent, setRequiresConsent] = React.useState(false);
  const [consentChecked, setConsentChecked] = React.useState(false);

  const videoId = getVideoId(props.videoUrl);
  const hasVideoUrl = props.videoUrl.trim().length > 0;
  const onPlayerStatusChange = props.onPlayerStatusChange;

  const reportStatus = React.useCallback(
    (status: YouTubePlayerStatus): void => {
      const previous = statusRef.current;
      if (
        previous.isPlaying === status.isPlaying &&
        previous.isMuted === status.isMuted &&
        previous.playerState === status.playerState &&
        previous.playerError === status.playerError &&
        previous.isReady === status.isReady
      ) {
        return;
      }

      statusRef.current = status;
      setIsPlaying(status.isPlaying);
      setIsMuted(status.isMuted);
      setIsReady(status.isReady);
      onPlayerStatusChange(status);
    },
    [onPlayerStatusChange]
  );

  React.useEffect(() => {
    let iframe: HTMLIFrameElement | null = null;
    let handshakeTimerId: number | undefined;
    let finished = false;
    let helloAccepted = false;
    const root = playerHostRef.current;

    const unloadFrame = (): void => {
      if (!iframe) {
        return;
      }

      iframe.src = "about:blank";
      iframe.remove();
      iframe = null;
    };

    const finish = (playerState: string, playerError = ""): void => {
      if (finished) {
        return;
      }

      finished = true;
      if (handshakeTimerId !== undefined) {
        window.clearTimeout(handshakeTimerId);
      }
      window.removeEventListener("message", handleMessage);
      sessionRef.current = null;
      unloadFrame();
      setShowVideo(false);
      setRequiresConsent(false);
      setConsentChecked(false);
      reportStatus({
        isPlaying: false,
        isMuted: true,
        playerState,
        playerError,
        isReady: false
      });
    };

    const handleMessage = (event: MessageEvent): void => {
      if (
        finished ||
        event.origin !== PLAYER_ORIGIN ||
        !iframe ||
        event.source !== iframe.contentWindow ||
        !event.data ||
        typeof event.data !== "object"
      ) {
        return;
      }

      const message = event.data as PlayerMessage;
      if (message.protocol !== PROTOCOL) {
        return;
      }

      if (message.type === "hello") {
        if (helloAccepted) {
          return;
        }

        helloAccepted = true;
        if (handshakeTimerId !== undefined) {
          window.clearTimeout(handshakeTimerId);
          handshakeTimerId = undefined;
        }

        try {
          const nonce = nonceForSession;
          if (!nonce) {
            finish("error", "The player session nonce is unavailable.");
            return;
          }
          const send = (type: string): void => {
            iframe?.contentWindow?.postMessage(
              { protocol: PROTOCOL, type, nonce },
              PLAYER_ORIGIN
            );
          };
          const targetWindow = iframe.contentWindow;
          if (!targetWindow) {
            finish("error", "The hosted player frame has no active window.");
            return;
          }
          sessionRef.current = { send };
          targetWindow.postMessage(
            {
              protocol: PROTOCOL,
              type: "init",
              nonce,
              videoId,
              autoplayDelayMs: AUTOPLAY_DELAY_MS
            },
            PLAYER_ORIGIN
          );
        } catch (error) {
          finish(
            "error",
            error instanceof Error ? error.message : "The player session could not be secured."
          );
        }
        return;
      }

      if (
        message.type !== "status" ||
        !sessionRef.current ||
        message.nonce !== getCurrentNonce()
      ) {
        return;
      }

      if (typeof message.playerState !== "string") {
        return;
      }

      const nextStatus: YouTubePlayerStatus = {
        isPlaying: message.isPlaying === true,
        isMuted: message.isMuted !== false,
        playerState: message.playerState,
        playerError: typeof message.playerError === "string" ? message.playerError : "",
        isReady: message.isReady === true
      };

      if (
        carouselPauseOwnerRef.current &&
        ["loading", "ready", "playing", "buffering"].includes(message.playerState)
      ) {
        sessionRef.current?.send("pause");
      }

      if (message.requiresConsent === true) {
        setRequiresConsent(true);
      } else if (message.requiresConsent === false) {
        setRequiresConsent(false);
      }

      if (nextStatus.isPlaying) {
        setShowVideo(true);
      }

      if (
        message.playerState === "previewEnded" ||
        message.playerState === "ended" ||
        message.playerState === "stopped" ||
        message.playerState === "autoplayBlocked" ||
        message.playerState === "error"
      ) {
        finish(message.playerState, nextStatus.playerError);
        return;
      }

      reportStatus(nextStatus);
    };

    function getCurrentNonce(): string | undefined {
      return nonceForSession;
    }

    let nonceForSession: string | undefined;

    if (!props.isActive) {
      setShowVideo(false);
      setRequiresConsent(false);
      setConsentChecked(false);
      reportStatus(INITIAL_STATUS);
      return undefined;
    }

    if (!videoId) {
      setShowVideo(false);
      setRequiresConsent(false);
      reportStatus(
        hasVideoUrl
          ? {
              ...INITIAL_STATUS,
              playerState: "error",
              playerError: "The active video URL is not a supported YouTube URL."
            }
          : INITIAL_STATUS
      );
      return undefined;
    }

    if (!root) {
      reportStatus({
        ...INITIAL_STATUS,
        playerState: "error",
        playerError: "The hosted player container is unavailable."
      });
      return undefined;
    }

    try {
      nonceForSession = createSessionNonce();
    } catch (error) {
      reportStatus({
        ...INITIAL_STATUS,
        playerState: "error",
        playerError: error instanceof Error ? error.message : "The player session could not be secured."
      });
      return undefined;
    }

    setShowVideo(false);
    setRequiresConsent(false);
    setConsentChecked(false);
    reportStatus({
      ...INITIAL_STATUS,
      playerState: "connecting"
    });

    iframe = document.createElement("iframe");
    iframe.title = "ChiruFlix YouTube preview";
    iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.src = PLAYER_URL;
    iframe.addEventListener(
      "error",
      () => finish("error", "The hosted player page could not be loaded.")
    );

    sessionRef.current = {
      send: (type: string): void => {
        iframe?.contentWindow?.postMessage(
          { protocol: PROTOCOL, type, nonce: nonceForSession },
          PLAYER_ORIGIN
        );
      }
    };
    window.addEventListener("message", handleMessage);
    root.replaceChildren(iframe);

    handshakeTimerId = window.setTimeout(
      () => finish("error", "The hosted player did not establish a trusted session."),
      HANDSHAKE_TIMEOUT_MS
    );

    return () => {
      if (handshakeTimerId !== undefined) {
        window.clearTimeout(handshakeTimerId);
      }
      if (!finished) {
        sessionRef.current?.send("stop");
      }
      window.removeEventListener("message", handleMessage);
      sessionRef.current = null;
      unloadFrame();
    };
  }, [props.isActive, videoId, hasVideoUrl, reportStatus]);

  React.useEffect(() => {
    if (!props.isActive) {
      carouselPauseOwnerRef.current = null;
      return undefined;
    }

    return subscribeToPreviewSessions(({ ownerId, active }) => {
      if (active) {
        carouselPauseOwnerRef.current = ownerId;
        sessionRef.current?.send("pause");
      } else if (carouselPauseOwnerRef.current === ownerId) {
        carouselPauseOwnerRef.current = null;
        sessionRef.current?.send("play");
      }
    });
  }, [props.isActive]);

  const acceptConsent = (): void => {
    if (!consentChecked) {
      return;
    }

    sessionRef.current?.send("consent");
    setRequiresConsent(false);
    setConsentChecked(false);
  };

  const toggleMute = (): void => {
    if (!isReady || !isPlaying) {
      return;
    }

    sessionRef.current?.send("toggleMute");
  };

  return (
    <div
      className={`chiruflix-video-player${showVideo ? " chiruflix-video-player--playing" : ""}`}
    >
      {props.thumbnailUrl && (
        <img
          className="chiruflix-video-player__thumbnail"
          src={props.thumbnailUrl}
          alt=""
          aria-hidden="true"
        />
      )}
      <div ref={playerHostRef} className="chiruflix-video-player__player-host" />
      {props.isActive && requiresConsent && (
        <div className="chiruflix-video-player__consent" role="dialog" aria-modal="true" aria-labelledby="chiruflix-consent-title">
          <div className="chiruflix-video-player__consent-card">
            <h2 id="chiruflix-consent-title">YouTube video preview</h2>
            <p>
              Loading this preview connects to YouTube, which may process device and playback
              information. Review the local privacy notice and terms before continuing.
            </p>
            <p className="chiruflix-video-player__policy-links">
              <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">Privacy notice</a>
              <a href={TERMS_URL} target="_blank" rel="noopener noreferrer">Terms of use</a>
              <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube Terms</a>
            </p>
            <label className="chiruflix-video-player__consent-label">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(event) => setConsentChecked(event.currentTarget.checked)}
              />
              I have read and agree to the privacy notice and terms.
            </label>
            <button
              className="chiruflix-video-player__consent-button"
              type="button"
              disabled={!consentChecked}
              onClick={acceptConsent}
            >
              Agree and load preview
            </button>
          </div>
        </div>
      )}
      {props.isActive && (
        <div className="chiruflix-video-player__policy-footer">
          <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">Privacy</a>
          <span aria-hidden="true">·</span>
          <a href={TERMS_URL} target="_blank" rel="noopener noreferrer">Terms</a>
        </div>
      )}
      <div className="chiruflix-video-player__gradient" aria-hidden="true" />
      {props.isActive && (
        <button
          className="chiruflix-video-player__mute-button"
          type="button"
          aria-label={isMuted ? "Unmute video" : "Mute video"}
          aria-pressed={!isMuted}
          title={isMuted ? "Unmute video" : "Mute video"}
          disabled={!isReady || !isPlaying}
          onClick={toggleMute}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {isMuted ? (
              <>
                <path d="M4 9v6h4l5 4V5L8 9H4Z" />
                <path d="m17 9 5 6m0-6-5 6" />
              </>
            ) : (
              <>
                <path d="M4 9v6h4l5 4V5L8 9H4Z" />
                <path d="M16 9a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12" />
              </>
            )}
          </svg>
        </button>
      )}
    </div>
  );
});
