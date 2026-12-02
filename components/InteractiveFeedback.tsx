"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import "./InteractiveFeedback.css";

const INTERACTIVE_SELECTOR = [
  "a",
  "button",
  '[role="button"]',
  '[role="menuitem"]',
  '[role="option"]',
  '[role="tab"]',
  'input[type="button"]',
  'input[type="submit"]',
  'input[type="reset"]',
  'input[type="checkbox"]',
  'input[type="radio"]',
  "summary",
  "select",
  "label[for]",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

function getInteractiveTarget(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  return target.closest<HTMLElement>(INTERACTIVE_SELECTOR);
}

export function InteractiveFeedback() {
  const [cursorSupported, setCursorSupported] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [hapticsActive, setHapticsActive] = useState(true);

  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const hapticsActiveRef = useRef(hapticsActive);
  const lastHoveredRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    hapticsActiveRef.current = hapticsActive;
  }, [hapticsActive]);

  useEffect(() => {
    const pointerQuery = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateSupport = () => {
      const enabled = pointerQuery.matches;
      setCursorSupported(enabled);
      setReducedMotion(motionQuery.matches);
      if (!enabled) {
        setVisible(false);
        setHovering(false);
        setPressed(false);
      }
    };

    updateSupport();
    pointerQuery.addEventListener("change", updateSupport);
    motionQuery.addEventListener("change", updateSupport);

    return () => {
      pointerQuery.removeEventListener("change", updateSupport);
      motionQuery.removeEventListener("change", updateSupport);
      document.documentElement.classList.remove("mg-custom-cursor-active");
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle(
      "mg-custom-cursor-active",
      cursorSupported && visible
    );
  }, [cursorSupported, visible]);

  const ensureAudioContext = (): AudioContext | null => {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === "suspended") {
      void audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  };

  const playTick = (kind: "hover" | "click", fromGesture: boolean) => {
    if (!hapticsActiveRef.current) return;

    const ctx = fromGesture ? ensureAudioContext() : audioCtxRef.current;
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime;
    const duration = kind === "click" ? 0.045 : 0.032;
    const startFreq = kind === "click" ? 850 : 1100;
    const endFreq = kind === "click" ? 360 : 700;
    const volume = kind === "click" ? 0.075 : 0.045;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  };

  useEffect(() => {
    const unlockAudio = () => {
      ensureAudioContext();
    };

    const onMouseOver = (e: MouseEvent) => {
      const interactive = getInteractiveTarget(e.target);
      if (interactive && interactive !== lastHoveredRef.current) {
        lastHoveredRef.current = interactive;
        playTick("hover", false);
      } else if (!interactive) {
        lastHoveredRef.current = null;
      }
    };

    const onClick = (e: MouseEvent) => {
      ensureAudioContext();
      if (!hapticsActiveRef.current) return;

      const interactive = getInteractiveTarget(e.target);
      if (interactive) {
        playTick("click", true);
        if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
          navigator.vibrate(10);
        }
      }
    };

    window.addEventListener("pointerdown", unlockAudio, { passive: true, once: true });
    window.addEventListener("keydown", unlockAudio, { passive: true, once: true });
    document.addEventListener("mouseover", onMouseOver, { passive: true });
    document.addEventListener("click", onClick, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
      document.removeEventListener("mouseover", onMouseOver);
      document.removeEventListener("click", onClick);
    };
  }, []);

  useEffect(() => {
    if (!cursorSupported) return;

    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let initialized = false;
    let rafId = 0;

    const tick = () => {
      if (reducedMotion) {
        ringX = targetX;
        ringY = targetY;
      } else {
        ringX += (targetX - ringX) * 0.15;
        ringY += (targetY - ringY) * 0.15;
      }

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const onMouseMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!initialized) {
        ringX = targetX;
        ringY = targetY;
        initialized = true;
      }
      setVisible(true);
      setHovering(Boolean(getInteractiveTarget(e.target)));
    };

    const onMouseDown = () => {
      setPressed(true);
    };

    const onMouseUp = () => {
      setPressed(false);
    };

    const onMouseLeave = () => {
      setVisible(false);
      setHovering(false);
      setPressed(false);
    };

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mousedown", onMouseDown, { passive: true });
    window.addEventListener("mouseup", onMouseUp, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave);
    window.addEventListener("blur", onMouseLeave);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      document.removeEventListener("mouseleave", onMouseLeave);
      window.removeEventListener("blur", onMouseLeave);
    };
  }, [cursorSupported, reducedMotion]);

  const toggleHaptics = () => {
    const next = !hapticsActive;
    setHapticsActive(next);
    hapticsActiveRef.current = next;
    if (next) {
      ensureAudioContext();
    }
  };

  return (
    <>
      {cursorSupported && (
        <>
          <div
            ref={dotRef}
            className="mg-cursor-dot"
            style={{ opacity: visible ? 1 : 0 }}
            aria-hidden="true"
          />
          <div
            ref={ringRef}
            className={`mg-cursor-ring${hovering ? " is-hovering" : ""}${pressed ? " is-pressed" : ""}`}
            style={{ opacity: visible ? 1 : 0 }}
            aria-hidden="true"
          >
            <div className="mg-cursor-ring-visual">
              <span className="mg-cursor-plus">+</span>
            </div>
          </div>
        </>
      )}

      <button
        type="button"
        className={`mg-haptics-pill${hapticsActive ? "" : " is-off"}`}
        onClick={toggleHaptics}
        aria-pressed={hapticsActive}
        aria-label={hapticsActive ? "Disable sound and haptic feedback" : "Enable sound and haptic feedback"}
      >
        {hapticsActive ? <Volume2 size={13} aria-hidden="true" /> : <VolumeX size={13} aria-hidden="true" />}
        <span>{hapticsActive ? "HAPTICS: ACTIVE" : "HAPTICS: OFF"}</span>
      </button>
    </>
  );
}
