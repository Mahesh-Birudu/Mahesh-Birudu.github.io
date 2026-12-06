import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const playerModule = require("../projects/chiruflix-player/player.js");
const { PROTOCOL, createActivePlaybackTimer, createController } = playerModule;

const VIDEO_ID = "dQw4w9WgXcQ";
const PARENT_ORIGIN = "https://apps.powerapps.com";
const NONCE = "0123456789abcdef0123456789abcdef";

function createFakeScheduler() {
  let time = 0;
  let nextId = 1;
  const timers = new Map();

  function setTimeout(callback, delay) {
    const id = nextId++;
    timers.set(id, { callback, due: time + delay });
    return id;
  }

  function clearTimeout(id) {
    timers.delete(id);
  }

  function advanceBy(duration) {
    const target = time + duration;
    while (true) {
      const dueEntry = [...timers.entries()]
        .filter(([, timer]) => timer.due <= target)
        .sort((left, right) => left[1].due - right[1].due)[0];
      if (!dueEntry) {
        break;
      }
      const [id, timer] = dueEntry;
      timers.delete(id);
      time = timer.due;
      timer.callback();
    }
    time = target;
  }

  return {
    now: () => time,
    setTimeout,
    clearTimeout,
    advanceBy,
    pendingCount: () => timers.size
  };
}

function createFakeEnvironment({
  loadApi,
  allowedOrigins = [PARENT_ORIGIN],
  scheduler
} = {}) {
  const messages = [];
  const listeners = new Map();
  const resizeObservers = [];
  class FakeResizeObserver {
    constructor(callback) {
      this.callback = callback;
      this.disconnected = false;
      resizeObservers.push(this);
    }

    observe(target) {
      this.target = target;
    }

    disconnect() {
      this.disconnected = true;
    }

    trigger() {
      this.callback();
    }
  }
  const parentWindow = {
    postMessage: (data, targetOrigin) => messages.push({ data, targetOrigin })
  };
  const mount = {
    clientWidth: 640,
    clientHeight: 360,
    replaceChildren() {
      this.cleared = true;
    }
  };
  const notice = {
    hidden: true,
    querySelector: () => null
  };
  const browserDocument = {
    referrer: `${PARENT_ORIGIN}/play`,
    getElementById: (id) => (id === "player" ? mount : id === "standalone-notice" ? notice : null)
  };
  const browserWindow = {
    parent: parentWindow,
    location: { origin: "https://mahesh-birudu.github.io" },
    ResizeObserver: FakeResizeObserver,
    sessionStorage: {
      getItem: () => null,
      setItem() {}
    },
    console: { error() {} },
    addEventListener(type, listener) {
      const items = listeners.get(type) || new Set();
      items.add(listener);
      listeners.set(type, items);
    },
    removeEventListener(type, listener) {
      listeners.get(type)?.delete(listener);
    },
    setTimeout: scheduler?.setTimeout || setTimeout,
    clearTimeout: scheduler?.clearTimeout || clearTimeout
  };
  const controller = createController({
    window: browserWindow,
    document: browserDocument,
    allowedParentOrigins: allowedOrigins,
    loadYouTubeApi: loadApi,
    previewDurationMs: 20000,
    now: scheduler?.now,
    setTimeout: scheduler?.setTimeout,
    clearTimeout: scheduler?.clearTimeout
  });

  function dispatch(data, { origin = PARENT_ORIGIN, source = parentWindow } = {}) {
    for (const listener of listeners.get("message") || []) {
      listener({ data, origin, source });
    }
  }

  return {
    controller,
    browserWindow,
    browserDocument,
    listeners,
    messages,
    notice,
    mount,
    parentWindow,
    resizeObservers,
    dispatch
  };
}

function createMockApi() {
  const instances = [];
  class MockPlayer {
    constructor(_mount, options) {
      this.options = options;
      this.muted = false;
      this.destroyed = false;
      this.playCalls = 0;
      this.sizes = [];
      this.iframe = {
        setAttribute() {},
        referrerPolicy: ""
      };
      instances.push(this);
      queueMicrotask(() => options.events.onReady({ target: this }));
    }

    mute() {
      this.muted = true;
    }

    unMute() {
      this.muted = false;
    }

    isMuted() {
      return this.muted;
    }

    getIframe() {
      return this.iframe;
    }

    playVideo() {
      this.playCalls++;
      this.options.events.onStateChange({ data: 1, target: this });
    }

    setSize(width, height) {
      this.sizes.push({ width, height });
    }

    pauseVideo() {
      this.options.events.onStateChange({ data: 2, target: this });
    }

    stopVideo() {}

    destroy() {
      this.destroyed = true;
    }

    fail(code) {
      this.options.events.onError({ data: code, target: this });
    }

    blockAutoplay() {
      this.options.events.onAutoplayBlocked();
    }
  }

  return { api: { Player: MockPlayer }, instances };
}

async function flush() {
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));
}

function sendCommand(dispatch, type, nonce = NONCE, properties = {}) {
  dispatch({ protocol: PROTOCOL, type, nonce, ...properties });
}

test("active playback timer excludes paused and buffering intervals", () => {
  const scheduler = createFakeScheduler();
  let expired = 0;
  const timer = createActivePlaybackTimer({
    durationMs: 20000,
    now: scheduler.now,
    setTimeout: scheduler.setTimeout,
    clearTimeout: scheduler.clearTimeout,
    onExpire: () => expired++
  });

  timer.start();
  scheduler.advanceBy(7000);
  timer.pause();
  scheduler.advanceBy(30000);
  assert.equal(timer.getRemainingMs(), 13000);
  assert.equal(expired, 0);

  timer.start();
  scheduler.advanceBy(6000);
  timer.pause();
  scheduler.advanceBy(5000);
  timer.start();
  scheduler.advanceBy(7000);
  assert.equal(expired, 1);
  assert.equal(scheduler.pendingCount(), 0);
});

test("controller validates parent origin, source, and session nonce", async () => {
  let apiLoads = 0;
  const mockApi = createMockApi();
  const env = createFakeEnvironment({
    loadApi: () => {
      apiLoads++;
      return Promise.resolve(mockApi.api);
    }
  });

  env.controller.start();
  assert.deepEqual(env.messages[0], {
    data: { protocol: PROTOCOL, type: "hello" },
    targetOrigin: PARENT_ORIGIN
  });

  const init = {
    protocol: PROTOCOL,
    type: "init",
    nonce: NONCE,
    videoId: VIDEO_ID,
    autoplayDelayMs: 0
  };
  env.dispatch(init, { origin: "https://untrusted.example" });
  env.dispatch(init, { source: {} });
  env.dispatch({ ...init, nonce: "short" });
  assert.equal(env.messages.length, 1);

  env.dispatch(init);
  assert.equal(env.messages.at(-1).data.playerState, "consentRequired");
  assert.equal(apiLoads, 0);

  sendCommand(env.dispatch, "consent", "ffffffffffffffffffffffffffffffff");
  assert.equal(apiLoads, 0);
  sendCommand(env.dispatch, "consent");
  await flush();
  await new Promise((resolve) => setTimeout(resolve, 5));

  assert.equal(apiLoads, 1);
  assert.equal(mockApi.instances.length, 1);
  assert.equal(mockApi.instances[0].muted, true);
  assert.equal(env.messages.at(-1).data.playerState, "playing");
  env.controller.destroy();
});

test("one active session replaces the previous player and stop unloads it", async () => {
  const mockApi = createMockApi();
  const env = createFakeEnvironment({ loadApi: () => Promise.resolve(mockApi.api) });
  env.controller.start();
  env.dispatch({
    protocol: PROTOCOL,
    type: "init",
    nonce: NONCE,
    videoId: VIDEO_ID,
    autoplayDelayMs: 0
  });
  sendCommand(env.dispatch, "consent");
  await flush();
  await new Promise((resolve) => setTimeout(resolve, 5));

  const firstPlayer = mockApi.instances[0];
  const secondNonce = "abcdef0123456789abcdef0123456789";
  env.dispatch({
    protocol: PROTOCOL,
    type: "init",
    nonce: secondNonce,
    videoId: "M7lc1UVf-VE",
    autoplayDelayMs: 0
  });
  sendCommand(env.dispatch, "consent", secondNonce);
  await flush();
  assert.equal(firstPlayer.destroyed, true);
  assert.equal(mockApi.instances.length, 2);

  sendCommand(env.dispatch, "stop", NONCE);
  assert.equal(mockApi.instances[1].destroyed, false);
  sendCommand(env.dispatch, "stop", secondNonce);
  assert.equal(mockApi.instances[1].destroyed, true);
  assert.equal(env.mount.cleared, true);
  env.controller.destroy();
});

test("stopping during player initialization safely unloads an unready player", async () => {
  const errors = [];
  const env = createFakeEnvironment({
    loadApi: () =>
      Promise.resolve({
        Player: class UnreadyPlayer {}
      })
  });
  env.browserWindow.console.error = (...args) => errors.push(args);
  env.controller.start();
  env.dispatch({
    protocol: PROTOCOL,
    type: "init",
    nonce: NONCE,
    videoId: VIDEO_ID,
    autoplayDelayMs: 0
  });
  sendCommand(env.dispatch, "consent");
  await flush();

  sendCommand(env.dispatch, "stop");

  assert.deepEqual(errors, []);
  assert.equal(env.mount.cleared, true);
  assert.equal(env.messages.at(-1).data.playerState, "stopped");
  env.controller.destroy();
});

test("setVideo reuses the hosted session while replacing its YouTube player", async () => {
  const mockApi = createMockApi();
  const env = createFakeEnvironment({ loadApi: () => Promise.resolve(mockApi.api) });
  env.controller.start();
  env.dispatch({
    protocol: PROTOCOL,
    type: "init",
    nonce: NONCE,
    videoId: VIDEO_ID,
    autoplayDelayMs: 0
  });
  sendCommand(env.dispatch, "consent");
  await flush();
  await new Promise((resolve) => setTimeout(resolve, 5));

  const firstPlayer = mockApi.instances[0];
  sendCommand(env.dispatch, "setVideo", NONCE, { videoId: "M7lc1UVf-VE" });
  await flush();
  await new Promise((resolve) => setTimeout(resolve, 5));

  assert.equal(firstPlayer.destroyed, true);
  assert.equal(mockApi.instances.length, 2);
  assert.equal(mockApi.instances[1].options.videoId, "M7lc1UVf-VE");
  assert.equal(env.messages.at(-1).data.playerState, "playing");
  env.controller.destroy();
});

test("controller suspends the 20-second budget during buffering and pauses", async () => {
  const scheduler = createFakeScheduler();
  const mockApi = createMockApi();
  const env = createFakeEnvironment({
    loadApi: () => Promise.resolve(mockApi.api),
    scheduler
  });
  env.controller.start();
  env.dispatch({
    protocol: PROTOCOL,
    type: "init",
    nonce: NONCE,
    videoId: VIDEO_ID,
    autoplayDelayMs: 0
  });
  sendCommand(env.dispatch, "consent");
  await flush();
  scheduler.advanceBy(0);
  await flush();

  const player = mockApi.instances[0];
  assert.equal(env.messages.at(-1).data.playerState, "playing");
  scheduler.advanceBy(5000);
  player.options.events.onStateChange({ data: 3, target: player });
  scheduler.advanceBy(30000);
  assert.notEqual(env.messages.at(-1).data.playerState, "previewEnded");

  player.options.events.onStateChange({ data: 1, target: player });
  scheduler.advanceBy(14999);
  assert.notEqual(env.messages.at(-1).data.playerState, "previewEnded");
  player.options.events.onStateChange({ data: 2, target: player });
  assert.equal(env.messages.at(-1).data.playerState, "paused");
  scheduler.advanceBy(10000);
  assert.notEqual(env.messages.at(-1).data.playerState, "previewEnded");

  player.options.events.onStateChange({ data: 1, target: player });
  scheduler.advanceBy(1);
  assert.equal(env.messages.at(-1).data.playerState, "previewEnded");
  assert.equal(player.destroyed, true);
  env.controller.destroy();
});

test("pause cancels pending autoplay and play resumes after one delay", async () => {
  const scheduler = createFakeScheduler();
  const mockApi = createMockApi();
  const env = createFakeEnvironment({
    loadApi: () => Promise.resolve(mockApi.api),
    scheduler
  });
  env.controller.start();
  env.dispatch({
    protocol: PROTOCOL,
    type: "init",
    nonce: NONCE,
    videoId: VIDEO_ID,
    autoplayDelayMs: 3000
  });
  sendCommand(env.dispatch, "consent");
  await flush();

  const player = mockApi.instances[0];
  sendCommand(env.dispatch, "pause");
  scheduler.advanceBy(5000);
  assert.equal(player.playCalls, 0);

  sendCommand(env.dispatch, "play");
  scheduler.advanceBy(2999);
  assert.equal(player.playCalls, 0);
  scheduler.advanceBy(1);
  assert.equal(player.playCalls, 1);
  env.controller.destroy();
});

test("resizing preserves the YouTube player and disconnects observation on stop", async () => {
  const mockApi = createMockApi();
  const env = createFakeEnvironment({ loadApi: () => Promise.resolve(mockApi.api) });
  env.controller.start();
  env.dispatch({
    protocol: PROTOCOL,
    type: "init",
    nonce: NONCE,
    videoId: VIDEO_ID,
    autoplayDelayMs: 0
  });
  sendCommand(env.dispatch, "consent");
  await flush();

  const player = mockApi.instances[0];
  const resizeObserver = env.resizeObservers[0];
  assert.ok(resizeObserver);
  env.mount.clientWidth = 800;
  env.mount.clientHeight = 450;
  resizeObserver.trigger();

  assert.deepEqual(player.sizes, [{ width: 800, height: 450 }]);
  assert.equal(mockApi.instances.length, 1);
  sendCommand(env.dispatch, "stop");
  assert.equal(resizeObserver.disconnected, true);
  env.controller.destroy();
});

test("YouTube errors and autoplay-blocked events are reported and cleaned up", async (t) => {
  for (const scenario of [
    { name: "embed error", trigger: (player) => player.fail(101), state: "error", text: "does not allow" },
    {
      name: "autoplay blocked",
      trigger: (player) => player.blockAutoplay(),
      state: "autoplayBlocked",
      text: "Autoplay was blocked"
    }
  ]) {
    await t.test(scenario.name, async () => {
      const mockApi = createMockApi();
      const env = createFakeEnvironment({ loadApi: () => Promise.resolve(mockApi.api) });
      env.controller.start();
      env.dispatch({
        protocol: PROTOCOL,
        type: "init",
        nonce: NONCE,
        videoId: VIDEO_ID,
        autoplayDelayMs: 0
      });
      sendCommand(env.dispatch, "consent");
      await flush();
      await new Promise((resolve) => setTimeout(resolve, 5));
      scenario.trigger(mockApi.instances[0]);

      assert.equal(env.messages.at(-1).data.playerState, scenario.state);
      assert.match(env.messages.at(-1).data.playerError, new RegExp(scenario.text, "i"));
      assert.equal(mockApi.instances[0].destroyed, true);
      env.controller.destroy();
    });
  }
});

test("destroy removes event listeners and tears down the current session", async () => {
  const mockApi = createMockApi();
  const env = createFakeEnvironment({ loadApi: () => Promise.resolve(mockApi.api) });
  env.controller.start();
  env.dispatch({
    protocol: PROTOCOL,
    type: "init",
    nonce: NONCE,
    videoId: VIDEO_ID,
    autoplayDelayMs: 0
  });
  sendCommand(env.dispatch, "consent");
  await flush();
  await new Promise((resolve) => setTimeout(resolve, 5));
  const player = mockApi.instances[0];

  env.controller.destroy();
  assert.equal(player.destroyed, true);
  assert.equal(env.listeners.get("message").size, 0);
  assert.equal(env.listeners.get("pagehide").size, 0);
});

test("unapproved embedding origin fails closed", () => {
  const env = createFakeEnvironment({
    allowedOrigins: ["https://make.powerapps.com"]
  });
  env.browserDocument.referrer = "https://untrusted.example/page";
  env.controller.start();
  assert.equal(env.messages.length, 0);
  assert.equal(env.notice.hidden, false);
});

test("YouTube API script listeners are removed when initialization is aborted", async () => {
  const listeners = new Map();
  const previousReadyHandler = () => {};
  const script = {
    src: "",
    async: false,
    removed: false,
    addEventListener(type, listener) {
      listeners.set(type, listener);
    },
    removeEventListener(type, listener) {
      if (listeners.get(type) === listener) {
        listeners.delete(type);
      }
    },
    remove() {
      this.removed = true;
    }
  };
  let timeoutId;
  const browserWindow = {
    onYouTubeIframeAPIReady: previousReadyHandler,
    YT: undefined,
    setTimeout(callback) {
      timeoutId = setTimeout(callback, 1000);
      return timeoutId;
    },
    clearTimeout(id) {
      clearTimeout(id);
    }
  };
  const browserDocument = {
    createElement: () => script,
    head: { appendChild() {} }
  };
  const abortListeners = new Set();
  const signal = {
    aborted: false,
    addEventListener(type, listener) {
      if (type === "abort") {
        abortListeners.add(listener);
      }
    },
    removeEventListener(type, listener) {
      if (type === "abort") {
        abortListeners.delete(listener);
      }
    },
    abort() {
      this.aborted = true;
      for (const listener of abortListeners) {
        listener();
      }
    }
  };

  const pending = playerModule.loadYouTubeApi({
    window: browserWindow,
    document: browserDocument,
    signal
  });
  signal.abort();
  await assert.rejects(pending, /cancelled/i);
  assert.equal(script.src, "https://www.youtube.com/iframe_api");
  assert.equal(script.removed, true);
  assert.equal(listeners.size, 0);
  assert.equal(abortListeners.size, 0);
  assert.equal(browserWindow.onYouTubeIframeAPIReady, previousReadyHandler);
  clearTimeout(timeoutId);
});
