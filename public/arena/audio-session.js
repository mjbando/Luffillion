// The lobby receives the player's gesture. The arena loads later, sometimes
// behind a vote, so its first sound cannot depend on a second gesture.
(() => {
  "use strict";
  const Native = window.AudioContext || window.webkitAudioContext;
  if (!Native) return;
  const contexts = new Set();
  const wake = ctx => {
    if (document.hidden || ctx.state === "closed" || ctx.state === "running") return;
    try { ctx.resume().catch(() => {}); } catch { /* Retry on the next gesture. */ }
  };
  const recover = () => contexts.forEach(wake);
  const track = ctx => {
    if (contexts.has(ctx)) return ctx;
    contexts.add(ctx);
    const changed = () => {
      if (ctx.state === "closed") {
        contexts.delete(ctx);
        ctx.removeEventListener("statechange", changed);
      } else if (ctx.state === "interrupted" || ctx.state === "suspended") {
        wake(ctx);
      }
    };
    ctx.addEventListener("statechange", changed);
    wake(ctx);
    return ctx;
  };
  const onReturn = () => {
    if (document.hidden) return;
    recover();
    // On mobile the audio device can become available after pageshow/focus.
    requestAnimationFrame(recover);
  };
  document.addEventListener("visibilitychange", onReturn);
  window.addEventListener("pageshow", onReturn);
  window.addEventListener("focus", onReturn);

  const arena = document.currentScript?.hasAttribute("data-arena");
  let spare = null;
  let expiry;
  const discardSpare = () => {
    window.clearTimeout(expiry);
    const ctx = spare;
    spare = null;
    if (ctx && ctx.state !== "closed") ctx.close().catch(() => {});
  };
  const gesture = event => {
    if (!event.isTrusted || document.hidden) return;
    if (arena || (contexts.size && !spare)) return recover();
    // Ranked hosts the vote and weekly raid. Adventure hosts Lost Voyage.
    if (!/^\/(ranked|adventure)\/?$/.test(window.location.pathname)) return discardSpare();
    try {
      if (localStorage.getItem("luffillion:muted") === "1") return discardSpare();
    } catch { /* Storage may be disabled. */ }
    if (spare && spare.state !== "closed") {
      window.clearTimeout(expiry);
      expiry = window.setTimeout(discardSpare, 180000);
      return recover();
    }
    if (event.type === "pointerdown" && event.pointerType === "touch") return;
    try {
      spare = track(new Native({ latencyHint: "interactive" }));
      window.clearTimeout(expiry);
      expiry = window.setTimeout(discardSpare, 180000);
      // Unlock WebKit during the original interaction. No audible sample.
      const source = spare.createBufferSource();
      source.buffer = spare.createBuffer(1, 1, spare.sampleRate);
      source.connect(spare.destination);
      source.start();
    } catch { /* The arena still has its own native fallback. */ }
  };
  for (const name of ["pointerdown", "keydown", "touchend", "click"]) {
    window.addEventListener(name, gesture, { capture: true, passive: true });
  }

  if (!arena) {
    // Dedicated contexts only. An arena can close its audio without touching
    // the lobby's shared music/SFX graph. Do not retain detached frames.
    window.luffillionArenaContext = (frame, options) => {
      if (!frame?.isConnected || frame.ownerDocument !== document) return null;
      const ctx = options?.latencyHint === "interactive" && spare && spare.state !== "closed"
        ? spare : new Native(options);
      if (ctx === spare) {
        window.clearTimeout(expiry);
        spare = null;
        wake(ctx);
      }
      track(ctx);
      const observer = new MutationObserver(() => {
        if (!frame.isConnected) {
          observer.disconnect();
          if (ctx.state !== "closed") ctx.close().catch(() => {});
        }
      });
      // Watch the mount path only, not every animation or score update.
      for (let node = frame.parentNode; node; node = node.parentNode) {
        observer.observe(node, { childList: true });
      }
      const release = () => {
        if (ctx.state !== "closed") return;
        observer.disconnect();
        ctx.removeEventListener("statechange", release);
      };
      ctx.addEventListener("statechange", release);
      return ctx;
    };
    return;
  }

  // Shim only these prebuilt arena documents. No parent constructor edits,
  // postMessage credentials, or changes to the games' mute/gain controls.
  const ArenaContext = new Proxy(Native, {
    construct(target, args) {
      try {
        const ctx = window.parent.luffillionArenaContext?.(window.frameElement, args[0]);
        if (ctx) return track(ctx);
      } catch { /* Standalone, cross-origin, or host at its audio limit. */ }
      return track(Reflect.construct(target, args));
    }
  });
  if (window.AudioContext) window.AudioContext = ArenaContext;
  if (window.webkitAudioContext) window.webkitAudioContext = ArenaContext;
  window.addEventListener("pagehide", event => {
    if (!event.persisted) {
      for (const ctx of contexts) if (ctx.state !== "closed") ctx.close().catch(() => {});
    }
  });
})();
