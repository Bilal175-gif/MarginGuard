"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Compass, RotateCcw, Send, Volume2, VolumeX, X } from "lucide-react";
import {
  buildAssistantReply,
  getPageGuide,
  type AssistantAction,
  type AssistantReply,
} from "@/lib/assistant";
import { useDemo } from "@/lib/demo";
import { PERSONAS } from "@/lib/media";

interface ChatMessage {
  id: string;
  sender: "ai" | "user";
  reply: AssistantReply;
}

/** Floating Avatar AI Copilot drawer and launcher for guiding users across MarginGuard. */
export default function AiAssistant({
  page,
  link,
  open,
  setOpen,
  pendingPrompt,
  onClearPending,
  onStartTour,
}: {
  page: string;
  link: (s: string) => string;
  open: boolean;
  setOpen: (v: boolean) => void;
  pendingPrompt?: string;
  onClearPending?: () => void;
  onStartTour: () => void;
}) {
  const demo = useDemo();
  const router = useRouter();
  const guide = getPageGuide(page);
  const [input, setInput] = useState("");
  const [hideBubble, setHideBubble] = useState(false);
  const [voice, setVoice] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      sender: "ai",
      reply: buildAssistantReply("How do I use MarginGuard?", page, demo),
    },
  ]);

  function speak(text: string) {
    if (!voice || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text.replace(/\n+/g, " "));
      utter.rate = 1.04;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis errors on restricted browsers
    }
  }

  function submitQuestion(question: string) {
    const clean = question.trim();
    if (!clean) return;
    const userMsg: ChatMessage = {
      id: "u-" + Date.now(),
      sender: "user",
      reply: { text: clean },
    };
    const reply = buildAssistantReply(clean, page, demo);
    const aiMsg: ChatMessage = {
      id: "a-" + Date.now() + Math.random(),
      sender: "ai",
      reply,
    };
    setMessages((prev) => [...prev, userMsg, aiMsg]);
    setInput("");
    speak(reply.text);
  }

  useEffect(() => {
    if (pendingPrompt && open) {
      submitQuestion(pendingPrompt);
      onClearPending?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt, open]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  async function runAction(action: AssistantAction) {
    if (action.type === "tour") {
      setOpen(false);
      onStartTour();
      return;
    }
    if (action.type === "demo") {
      setOpen(false);
      router.push("/demo");
      return;
    }
    if (action.type === "login" && action.role) {
      await demo.login(action.role);
      setOpen(false);
      router.push(action.role === "Clerk" ? "/clerk/dashboard" : "/dashboard");
      return;
    }
    if (action.type === "navigate" && action.href) {
      const clean = action.href.replace(/^\//, "");
      const target =
        clean === "demo" || clean === "architecture" || clean === "login"
          ? "/" + clean
          : link(clean);
      setOpen(false);
      router.push(target);
    }
  }

  function resetChat() {
    setMessages([
      {
        id: "welcome-" + Date.now(),
        sender: "ai",
        reply: buildAssistantReply("Summary", page, demo),
      },
    ]);
  }

  return (
    <>
      {!open && (
        <div className="mg-ai-anchor">
          {!hideBubble && (
            <div className="mg-ai-bubble">
              <button
                type="button"
                className="mg-ai-bubble-go"
                onClick={() => setOpen(true)}
              >
                Hi! Need a quick tour or profit check? Ask Mina AI
              </button>
              <button
                type="button"
                className="mg-ai-bubble-x"
                aria-label="Dismiss assistant tip"
                onClick={() => setHideBubble(true)}
              >
                ×
              </button>
            </div>
          )}
          <button
            type="button"
            data-tour="ai-fab"
            className="mg-ai-fab"
            aria-label="Open Mina AI Assistant"
            onClick={() => setOpen(true)}
          >
            <span className="mg-ai-fab-pulse" aria-hidden="true" />
            <img src={PERSONAS.AI.avatar} alt={PERSONAS.AI.name} />
            <span className="mg-ai-fab-badge">AI</span>
          </button>
        </div>
      )}

      {open && (
        <section className="mg-ai-drawer" aria-label="Mina AI Assistant">
          <header className="mg-ai-head">
            <img src={PERSONAS.AI.avatar} alt={PERSONAS.AI.name} />
            <div className="mg-ai-head-info">
              <b>{PERSONAS.AI.name}</b>
              <small>
                <i /> {guide.title} · Online
              </small>
            </div>
            <div className="mg-ai-head-actions">
              <button
                type="button"
                title="Start guided UI tour"
                onClick={() => {
                  setOpen(false);
                  onStartTour();
                }}
              >
                <Compass size={13} /> Tour
              </button>
              <button
                type="button"
                title={voice ? "Mute voice" : "Read replies aloud"}
                aria-label={voice ? "Mute voice" : "Read replies aloud"}
                onClick={() => {
                  if (voice && typeof window !== "undefined" && "speechSynthesis" in window) {
                    window.speechSynthesis.cancel();
                  }
                  setVoice(!voice);
                }}
              >
                {voice ? <Volume2 size={13} /> : <VolumeX size={13} />}
              </button>
              <button type="button" title="Reset chat" aria-label="Reset chat" onClick={resetChat}>
                <RotateCcw size={13} />
              </button>
              <button
                type="button"
                title="Close assistant"
                aria-label="Close assistant"
                onClick={() => setOpen(false)}
              >
                <X size={14} />
              </button>
            </div>
          </header>

          <div className="mg-ai-messages" ref={scrollRef}>
            {messages.map((m) => (
              <div key={m.id} className={`mg-ai-msg ${m.sender}`}>
                {m.sender === "ai" && (
                  <img src={PERSONAS.AI.avatar} alt={PERSONAS.AI.name} className="mg-ai-msg-avatar" />
                )}
                <div className="mg-ai-bubble-msg">
                  <p>{m.reply.text}</p>
                  {m.reply.image && (
                    <div className="mg-ai-card-img">
                      <img src={m.reply.image} alt={m.reply.imageCaption || "Workflow preview"} />
                      {m.reply.imageCaption && <span>{m.reply.imageCaption}</span>}
                    </div>
                  )}
                  {m.reply.metrics && m.reply.metrics.length > 0 && (
                    <div className="mg-ai-metrics">
                      {m.reply.metrics.map((met) => (
                        <div key={met.label} className={`mg-ai-metric ${met.tone || "neutral"}`}>
                          <small>{met.label}</small>
                          <b>{met.value}</b>
                        </div>
                      ))}
                    </div>
                  )}
                  {m.reply.actions && m.reply.actions.length > 0 && (
                    <div className="mg-ai-actions">
                      {m.reply.actions.map((act) => (
                        <button key={act.label} type="button" onClick={() => void runAction(act)}>
                          {act.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="mg-ai-prompts" aria-label="Suggested questions">
            {guide.prompts.map((p) => (
              <button key={p} type="button" onClick={() => submitQuestion(p)}>
                {p}
              </button>
            ))}
          </div>

          <form
            className="mg-ai-inputbar"
            onSubmit={(e) => {
              e.preventDefault();
              submitQuestion(input);
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Mina (English / Roman Urdu)…"
              aria-label="Ask Mina AI"
            />
            <button type="submit" aria-label="Send message">
              <Send size={15} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
