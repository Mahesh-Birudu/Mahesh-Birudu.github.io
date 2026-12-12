(function attachChiruFlixPlayer(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ChiruFlixHostedPlayer = api;
  }
})(typeof globalThis === "object" ? globalThis : this, function createChiruFlixPlayerModule() {
  "use strict";

  const PROTOCOL = "chiruflix.player.v1";
  const CONSENT_STORAGE_KEY = "chiruflix-youtube-consent-v1";
  const YOUTUBE_API_URL = "https://www.youtube.com/iframe_api";
  const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
  const DEFAULT_PREVIEW_DURATION_MS = 20000;
  const API_LOAD_TIMEOUT_MS = 15000;
  const MIN_PLAYER_SIZE = 200;
  const YOUTUBE_PLAYER_STATES = {
    Unstarted: -1,
    Ended: 0,
    Playing: 1,
    Paused: 2,
    Buffering: 3,
    Cued: 5
  };

  function getOrigin(value) {
    try {
      return new URL(value).origin;
    } catch {
      return "";
    }
  }

  function isValidNonce(value) {
    return typeof value === "string" && /^[A-Za-z0-9_-]{20,128}$/.test(value);
  }

  function getPlayerErrorMessage(code) {
    switch (code) {
      case 2:
        return "YouTube rejected the video ID or player parameters.";
      case 5:
        return "The YouTube HTML5 player could not play this video.";
      case 100:
        return "This YouTube video is unavailable, deleted, or private.";
      case 101:
      case 150:
        return "The video owner does not allow embedded playback.";
      case 153:
        return "YouTube could not verify the embedded player's referrer.";
      default:
        return "YouTube player error " + String(code) + ".";
    }
  }

  function getStateName(state) {
    switch (state) {
      case YOUTUBE_PLAYER_STATES.Unstarted:
        return "unstarted";
      case YOUTUBE_PLAYER_STATES.Ended:
        return "ended";
      case YOUTUBE_PLAYER_STATES.Playing:
        return "playing";
      case YOUTUBE_PLAYER_STATES.Paused:
        return "paused";
      case YOUTUBE_PLAYER_STATES.Buffering:
        return "buffering";
      case YOUTUBE_PLAYER_STATES.Cued:
        return "cued";
      default:
        return "unknown";
    }
  }

  function createActivePlaybackTimer(options) {
    const now = options.now || (() => performance.now());
    const schedule = options.setTimeout || ((callback, delay) => setTimeout(callback, delay));
    const cancel = options.clearTimeout || ((timerId) => clearTimeout(timerId));
    const onExpire = options.onExpire;
    let remainingMs = options.durationMs || DEFAULT_PREVIEW_DURATION_MS;
    let startedAt;
    let timerId;
    let stopped = false;
    let expired = false;

    function expire() {
      if (stopped || expired) {
        return;
      }

      timerId = undefined;
      remainingMs = 0;
      expired = true;
      onExpire();
    }

    function start() {
      if (stopped || expired || timerId !== undefined) {
        return;
      }
      if (remainingMs <= 0) {
        expire();
        return;
      }

      startedAt = now();
      timerId = schedule(expire, remainingMs);
    }

    function pause() {
      if (timerId === undefined) {
        return;
      }

      remainingMs = Math.max(0, remainingMs - Math.max(0, now() - startedAt));
      cancel(timerId);
      timerId = undefined;
      if (remainingMs === 0) {
        expire();
      }
    }

    function stop() {
      if (timerId !== undefined) {
        cancel(timerId);
        timerId = undefined;
      }
      stopped = true;
    }

    return {
      start,
      pause,
      stop,
      getRemainingMs: () =>
        timerId === undefined
          ? remainingMs
          : Math.max(0, remainingMs - Math.max(0, now() - startedAt))
    };
  }

  function loadYouTubeApi(environment) {
    const browserWindow = environment.window;
    const browserDocument = environment.document;
    const signal = environment.signal;
    if (browserWindow.YT && typeof browserWindow.YT.Player === "function") {
      return Promise.resolve(browserWindow.YT);
    }

    return new Promise((resolve, reject) => {
      let settled = false;
      const previousReadyHandler = browserWindow.onYouTubeIframeAPIReady;
      const script = browserDocument.createElement("script");
      let timeoutId;

      const cleanup = () => {
        if (timeoutId !== undefined) {
          browserWindow.clearTimeout(timeoutId);
        }
        script.removeEventListener("error", onScriptError);
        signal.removeEventListener("abort", onAbort);
        if (browserWindow.onYouTubeIframeAPIReady === onApiReady) {
          browserWindow.onYouTubeIframeAPIReady = previousReadyHandler;
        }
      };

      const fail = (message) => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        script.remove();
        reject(new Error(message));
      };

      const onScriptError = () => fail("The YouTube IFrame Player API failed to load.");
      const onAbort = () => fail("The YouTube player initialization was cancelled.");
      const onApiReady = () => {
        if (settled) {
          return;
        }
        if (!browserWindow.YT || typeof browserWindow.YT.Player !== "function") {
          fail("The YouTube IFrame Player API did not initialize.");
          return;
        }
        settled = true;
        cleanup();
        resolve(browserWindow.YT);
      };

      if (signal.aborted) {
        onAbort();
        return;
      }

      browserWindow.onYouTubeIframeAPIReady = onApiReady;
      script.async = true;
      script.src = YOUTUBE_API_URL;
      script.addEventListener("error", onScriptError, { once: true });
      signal.addEventListener("abort", onAbort, { once: true });
      timeoutId = browserWindow.setTimeout(
        () => fail("The YouTube IFrame Player API load timed out."),
        API_LOAD_TIMEOUT_MS
      );
      browserDocument.head.appendChild(script);
    });
  }

  function createController(options) {
    const browserWindow = options.window;
    const browserDocument = options.document;
    const allowedOrigins = new Set(options.allowedParentOrigins || []);
    const loadApi =
      options.loadYouTubeApi ||
      ((signal) => loadYouTubeApi({ window: browserWindow, document: browserDocument, signal }));
    const durationMs = options.previewDurationMs || DEFAULT_PREVIEW_DURATION_MS;
    const parentOrigin = getOrigin(browserDocument.referrer);
    const allowedParent =
      browserWindow.parent !== browserWindow &&
      allowedOrigins.has(parentOrigin);

    let started = false;
    let disposed = false;
    let activeSession = null;
    let player = null;
    let playerReady = false;
    let muted = true;
    let playerState = "idle";
    let delayTimerId;
    let playbackTimer;
    let playerResizeObserver;
    let lastPlayerSize;
    let apiAbortController;

    function send(session, status) {
      if (!session || disposed) {
        return;
      }

      browserWindow.parent.postMessage(
        {
          protocol: PROTOCOL,
          type: "status",
          nonce: session.nonce,
          playerState: status.playerState,
          isPlaying: status.isPlaying === true,
          isMuted: status.isMuted !== false,
          isReady: status.isReady === true,
          playerError: status.playerError || "",
          requiresConsent: status.requiresConsent === true
        },
        session.parentOrigin
      );
    }

    function setStandaloneNotice(message) {
      const notice = browserDocument.getElementById("standalone-notice");
      if (!notice) {
        return;
      }
      notice.hidden = false;
      const description = notice.querySelector("[data-notice]");
      if (description && message) {
        description.textContent = message;
      }
    }

    function disconnectPlayerResizeObserver() {
      if (playerResizeObserver) {
        playerResizeObserver.disconnect();
        playerResizeObserver = undefined;
      }
      lastPlayerSize = undefined;
    }

    function observePlayerResize(session, activePlayer, mount) {
      const ResizeObserverConstructor = browserWindow.ResizeObserver;
      if (
        typeof ResizeObserverConstructor !== "function" ||
        typeof activePlayer.setSize !== "function"
      ) {
        return;
      }

      lastPlayerSize = {
        width: mount.clientWidth,
        height: mount.clientHeight
      };
      playerResizeObserver = new ResizeObserverConstructor(() => {
        if (disposed || session !== activeSession || player !== activePlayer) {
          return;
        }

        const width = Math.round(mount.clientWidth);
        const height = Math.round(mount.clientHeight);
        if (
          width < MIN_PLAYER_SIZE ||
          height < MIN_PLAYER_SIZE ||
          (lastPlayerSize?.width === width && lastPlayerSize.height === height)
        ) {
          return;
        }

        try {
          activePlayer.setSize(width, height);
          lastPlayerSize = { width, height };
        } catch (error) {
          reportError(
            session,
            error instanceof Error ? error.message : "The YouTube player could not resize.",
            "error"
          );
        }
      });
      playerResizeObserver.observe(mount);
    }

    function destroyPlayer() {
      disconnectPlayerResizeObserver();
      const activePlayer = player;
      player = null;
      playerReady = false;
      playerState = "idle";
      if (activePlayer) {
        if (typeof activePlayer.stopVideo === "function") {
          try {
            activePlayer.stopVideo();
          } catch (error) {
            browserWindow.console.error("Unable to stop the YouTube player during cleanup.", error);
          }
        }
        if (typeof activePlayer.destroy === "function") {
          try {
            activePlayer.destroy();
          } catch (error) {
            browserWindow.console.error("Unable to destroy the YouTube player during cleanup.", error);
          }
        }
      }

      const mount = browserDocument.getElementById("player");
      if (mount) {
        mount.replaceChildren();
      }
    }

    function clearPlaybackTimers() {
      if (delayTimerId !== undefined) {
        browserWindow.clearTimeout(delayTimerId);
        delayTimerId = undefined;
      }
      if (playbackTimer) {
        playbackTimer.stop();
        playbackTimer = undefined;
      }
    }

    function endSession(playerState, playerError, shouldNotify) {
      const session = activeSession;
      if (!session) {
        return;
      }

      clearPlaybackTimers();
      if (apiAbortController) {
        apiAbortController.abort();
        apiAbortController = undefined;
      }
      destroyPlayer();
      if (shouldNotify) {
        send(session, {
          playerState,
          playerError,
          isPlaying: false,
          isMuted: true,
          isReady: false
        });
      }
      activeSession = null;
    }

    function reportError(session, playerError, playerState) {
      if (session !== activeSession) {
        return;
      }
      endSession(playerState || "error", playerError, true);
    }

    function tryPlay(session) {
      if (
        session !== activeSession ||
        session.suspended ||
        !session.delayElapsed ||
        !playerReady ||
        !player
      ) {
        return;
      }

      try {
        player.mute();
        muted = true;
        player.playVideo();
      } catch (error) {
        reportError(
          session,
          error instanceof Error ? error.message : "The YouTube player could not start.",
          "error"
        );
      }
    }

    function handlePlayerStateChange(session, event) {
      if (session !== activeSession) {
        return;
      }

      const stateName = getStateName(event.data);
      playerState = stateName;
      if (event.data === YOUTUBE_PLAYER_STATES.Playing) {
        if (!playbackTimer) {
          playbackTimer = createActivePlaybackTimer({
            durationMs,
            onExpire: () => endSession("previewEnded", "", true),
            now: options.now,
            setTimeout: options.setTimeout,
            clearTimeout: options.clearTimeout
          });
        }
        playbackTimer.start();
      } else if (
        event.data === YOUTUBE_PLAYER_STATES.Paused ||
        event.data === YOUTUBE_PLAYER_STATES.Buffering
      ) {
        playbackTimer?.pause();
      } else if (event.data === YOUTUBE_PLAYER_STATES.Ended) {
        endSession("ended", "", true);
        return;
      }

      let currentMuted = muted;
      if (player && typeof player.isMuted === "function") {
        currentMuted = player.isMuted();
        muted = currentMuted;
      }
      send(session, {
        playerState: stateName,
        isPlaying: event.data === YOUTUBE_PLAYER_STATES.Playing,
        isMuted: currentMuted,
        isReady: playerReady
      });
    }

    function createPlayer(session) {
      const mount = browserDocument.getElementById("player");
      if (!mount) {
        reportError(session, "The YouTube player container is unavailable.", "error");
        return;
      }
      if (mount.clientWidth < MIN_PLAYER_SIZE || mount.clientHeight < MIN_PLAYER_SIZE) {
        reportError(
          session,
          "The embedded player needs a viewport of at least 200 by 200 pixels.",
          "error"
        );
        return;
      }

      const generation = {};
      session.playerGeneration = generation;
      apiAbortController = new AbortController();
      const abortController = apiAbortController;
      send(session, {
        playerState: "loading",
        isPlaying: false,
        isMuted: true,
        isReady: false
      });

      loadApi(abortController.signal).then(
        (youtubeApi) => {
          if (
            disposed ||
            session !== activeSession ||
            session.playerGeneration !== generation
          ) {
            return;
          }

          try {
            const createdPlayer = new youtubeApi.Player(mount, {
              videoId: session.videoId,
              width: mount.clientWidth,
              height: mount.clientHeight,
              playerVars: {
                autoplay: 0,
                controls: 1,
                enablejsapi: 1,
                origin: browserWindow.location.origin,
                playsinline: 1,
                rel: 0
              },
              events: {
                onReady: (event) => {
                  if (disposed || session !== activeSession || session.playerGeneration !== generation) {
                    event.target.destroy();
                    return;
                  }
                  player = event.target;
                  playerReady = true;
                  playerState = "ready";
                  try {
                    player.mute();
                    muted = player.isMuted();
                    observePlayerResize(session, player, mount);
                    const iframe = player.getIframe();
                    iframe.setAttribute(
                      "allow",
                      "autoplay; encrypted-media; picture-in-picture; fullscreen"
                    );
                    iframe.referrerPolicy = "strict-origin-when-cross-origin";
                    send(session, {
                      playerState: "ready",
                      isPlaying: false,
                      isMuted: muted,
                      isReady: true
                    });
                    tryPlay(session);
                  } catch (error) {
                    reportError(
                      session,
                      error instanceof Error
                        ? error.message
                        : "The YouTube player could not be muted.",
                      "error"
                    );
                  }
                },
                onStateChange: (event) => handlePlayerStateChange(session, event),
                onError: (event) =>
                  reportError(session, getPlayerErrorMessage(event.data), "error"),
                onAutoplayBlocked: () =>
                  reportError(
                    session,
                    "Autoplay was blocked by the browser or Canvas host.",
                    "autoplayBlocked"
                  )
              }
            });
            player = createdPlayer;
          } catch (error) {
            reportError(
              session,
              error instanceof Error ? error.message : "The YouTube player could not be initialized.",
              "error"
            );
          }
        },
        (error) => {
          if (session === activeSession && !abortController.signal.aborted) {
            reportError(
              session,
              error instanceof Error ? error.message : "The YouTube API could not be loaded.",
              "error"
            );
          }
        }
      );
    }

    function hasConsent() {
      try {
        return browserWindow.sessionStorage.getItem(CONSENT_STORAGE_KEY) === "accepted";
      } catch {
        return false;
      }
    }

    function acceptConsent(session) {
      if (session !== activeSession) {
        return;
      }
      session.consented = true;
      try {
        browserWindow.sessionStorage.setItem(CONSENT_STORAGE_KEY, "accepted");
      } catch {
        session.consentStorageUnavailable = true;
      }
      beginPreview(session);
    }

    function beginPreview(session) {
      if (session !== activeSession) {
        return;
      }

      session.suspended = false;
      session.delayElapsed = false;
      clearPlaybackTimers();
      scheduleAutoplay(session, session.autoplayDelayMs);
      createPlayer(session);
    }

    function scheduleAutoplay(session, delayMs) {
      if (delayTimerId !== undefined) {
        browserWindow.clearTimeout(delayTimerId);
      }
      delayTimerId = browserWindow.setTimeout(() => {
        delayTimerId = undefined;
        if (session !== activeSession || session.suspended) {
          return;
        }
        session.delayElapsed = true;
        tryPlay(session);
      }, delayMs);
    }

    function replaceVideo(session, videoId) {
      if (session !== activeSession) {
        return;
      }
      if (typeof videoId !== "string" || !VIDEO_ID_PATTERN.test(videoId)) {
        reportError(session, "The active video URL did not contain a valid YouTube video ID.", "error");
        return;
      }
      if (session.videoId === videoId) {
        return;
      }

      clearPlaybackTimers();
      if (apiAbortController) {
        apiAbortController.abort();
        apiAbortController = undefined;
      }
      destroyPlayer();
      session.videoId = videoId;
      session.playerGeneration = undefined;
      if (session.consented) {
        beginPreview(session);
      } else {
        send(session, {
          playerState: "consentRequired",
          isPlaying: false,
          isMuted: true,
          isReady: false,
          requiresConsent: true
        });
      }
    }

    function onMessage(event) {
      if (
        disposed ||
        event.source !== browserWindow.parent ||
        !allowedOrigins.has(event.origin) ||
        event.origin !== parentOrigin ||
        !event.data ||
        typeof event.data !== "object" ||
        event.data.protocol !== PROTOCOL
      ) {
        return;
      }

      const message = event.data;
      if (message.type === "init") {
        if (
          !isValidNonce(message.nonce) ||
          typeof message.videoId !== "string" ||
          !VIDEO_ID_PATTERN.test(message.videoId) ||
          !Number.isFinite(message.autoplayDelayMs) ||
          message.autoplayDelayMs < 0 ||
          message.autoplayDelayMs > 10000
        ) {
          return;
        }

        if (activeSession && activeSession.nonce === message.nonce) {
          send(activeSession, {
            playerState: activeSession.consented ? "loading" : "consentRequired",
            isPlaying: false,
            isMuted: true,
            isReady: false,
            requiresConsent: !activeSession.consented
          });
          return;
        }
        if (activeSession) {
          endSession("stopped", "", false);
        }

        activeSession = {
          nonce: message.nonce,
          parentOrigin: event.origin,
          videoId: message.videoId,
          autoplayDelayMs: message.autoplayDelayMs,
          delayElapsed: false,
          suspended: false,
          consented: hasConsent(),
          playerGeneration: undefined
        };
        const session = activeSession;
        if (session.consented) {
          beginPreview(session);
        } else {
          send(session, {
            playerState: "consentRequired",
            isPlaying: false,
            isMuted: true,
            isReady: false,
            requiresConsent: true
          });
        }
        return;
      }

      const session = activeSession;
      if (!session || message.nonce !== session.nonce) {
        return;
      }

      switch (message.type) {
        case "consent":
          acceptConsent(session);
          break;
        case "setVideo":
          replaceVideo(session, message.videoId);
          break;
        case "toggleMute":
          if (player && playerReady) {
            try {
              if (player.isMuted()) {
                player.unMute();
              } else {
                player.mute();
              }
              muted = player.isMuted();
              send(session, {
                playerState,
                isPlaying: playerState === "playing",
                isMuted: muted,
                isReady: true
              });
            } catch (error) {
              reportError(
                session,
                error instanceof Error ? error.message : "The mute state could not be changed.",
                "error"
              );
            }
          }
          break;
        case "play":
          session.suspended = false;
          try {
            if (session.delayElapsed) {
              if (playerReady && player) {
                player.playVideo();
              } else {
                tryPlay(session);
              }
            } else if (session.consented && delayTimerId === undefined) {
              scheduleAutoplay(session, session.autoplayDelayMs);
            }
          } catch (error) {
            reportError(
              session,
              error instanceof Error ? error.message : "The YouTube player could not resume.",
              "error"
            );
          }
          break;
        case "pause":
          session.suspended = true;
          if (delayTimerId !== undefined) {
            browserWindow.clearTimeout(delayTimerId);
            delayTimerId = undefined;
          }
          try {
            player?.pauseVideo();
          } catch (error) {
            reportError(
              session,
              error instanceof Error ? error.message : "The YouTube player could not pause.",
              "error"
            );
          }
          break;
        case "stop":
          endSession("stopped", "", true);
          break;
        default:
          break;
      }
    }

    function start() {
      if (started || disposed) {
        return;
      }
      started = true;
      browserWindow.addEventListener("message", onMessage);
      browserWindow.addEventListener("pagehide", onPageHide);

      if (!allowedParent) {
        setStandaloneNotice("This player requires an approved ChiruFlix parent frame.");
        return;
      }

      browserWindow.parent.postMessage({ protocol: PROTOCOL, type: "hello" }, parentOrigin);
    }

    function onPageHide() {
      destroy();
    }

    function destroy() {
      if (disposed) {
        return;
      }
      disposed = true;
      browserWindow.removeEventListener("message", onMessage);
      browserWindow.removeEventListener("pagehide", onPageHide);
      endSession("stopped", "", false);
    }

    return { start, destroy };
  }

  function getAllowedParentOrigins(location) {
    const origins = new Set([
      "https://make.powerapps.com",
      "https://apps.powerapps.com"
    ]);
    if (
      location &&
      location.protocol === "http:" &&
      location.hostname === "127.0.0.1" &&
      location.port === "4184"
    ) {
      origins.add(location.origin);
    }
    return origins;
  }

  return {
    PROTOCOL,
    CONSENT_STORAGE_KEY,
    createActivePlaybackTimer,
    createController,
    getAllowedParentOrigins,
    getPlayerErrorMessage,
    loadYouTubeApi
  };
});

if (typeof window !== "undefined" && window.document) {
  const playerApi = window.ChiruFlixHostedPlayer;
  const controller = playerApi.createController({
    window,
    document: window.document,
    allowedParentOrigins: playerApi.getAllowedParentOrigins(window.location)
  });
  controller.start();
}
