
import React, { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import {
  Sparkles,
  MessageCircle,
  Send,
  X,
  ArrowLeft,
  Bot,
  User,
  RotateCcw,
  Mic
} from "lucide-react";

import AIAssistantVoice from "./AIAssistantVoice";

export default function AIAssistant({ isOpen, setIsOpen, voiceRequest }) {
  const [message, setMessage] = useState("");
  const [voiceOpen, setVoiceOpen] = useState(false);

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! 👋 Welcome to Isaan Tech AI. I'm here to help you explore technology, learn new skills and solve problems. What would you like to know today?"
    }
  ]);

  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const resetConversation = () => {
    if (loading) return;

    setMessage("");
    setMessages([
      {
        role: "assistant",
        text: "Hello! 👋 Welcome to Isaan Tech AI. How can I help you today?"
      }
    ]);
  };

  const closeAssistant = () => {
    setVoiceOpen(false);
    setIsOpen(false);
    setMessage("");

    setMessages([
      {
        role: "assistant",
        text: "Hello! 👋 Welcome to Isaan Tech AI. How can I help you today?"
      }
    ]);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end"
    });
  }, [messages, loading]);

  useEffect(() => {
    if (isOpen && !voiceOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen, voiceOpen]);

  // Allow website buttons to launch Gemini Live directly.
  useEffect(() => {
    if (voiceRequest > 0) {
      setVoiceOpen(true);
    }
  }, [voiceRequest]);

  const handleSend = async (e) => {
    e.preventDefault();

    const prompt = message.trim();

    if (!prompt || loading) return;

    setMessages((prev) => [
      ...prev,
      { role: "user", text: prompt }
    ]);

    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("/.netlify/functions/gemini", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ prompt })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Gemini request failed.");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.text || "Sorry, I could not generate a response."
        }
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text:
            "Sorry, I couldn't connect to Isaan Tech AI. " +
            error.message
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Isaan Tech AI"
          style={{
            position: "fixed",
            bottom: "24px",
            left: "24px",
            zIndex: 100000,
            width: "62px",
            height: "62px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "50%",
            border: "none",
            background: "linear-gradient(135deg, #2563eb, #1d4ed8)",
            color: "#ffffff",
            boxShadow: "0 8px 25px rgba(37,99,235,0.35)",
            cursor: "pointer",
            transition: "transform 0.2s ease"
          }}
        >
          <MessageCircle size={28} />
        </button>
      )}

      {isOpen && voiceOpen && (
        <AIAssistantVoice
          onClose={() => setVoiceOpen(false)}
        />
      )}

      {isOpen && !voiceOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            display: "flex",
            flexDirection: "column",
            width: "100vw",
            height: "100dvh",
            minHeight: 0,
            overflow: "hidden",
            backgroundColor: "#f8fafc",
            fontFamily: "Inter, system-ui, sans-serif",
            boxSizing: "border-box"
          }}
        >
          {/* HEADER */}
          <header
            style={{
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              minHeight: "64px",
              padding: "0 16px",
              background: "linear-gradient(120deg, #1d4ed8, #2563eb, #3b82f6)",
              color: "#ffffff",
              boxShadow: "0 4px 15px rgba(37,99,235,0.18)"
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px"
              }}
            >
              <button
                type="button"
                onClick={closeAssistant}
                aria-label="Back to website"
                title="Back to website"
                style={{
                  width: "38px",
                  height: "38px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px solid rgba(255,255,255,0.35)",
                  borderRadius: "11px",
                  backgroundColor: "rgba(255,255,255,0.15)",
                  color: "#ffffff",
                  cursor: "pointer"
                }}
              >
                <ArrowLeft size={21} />
              </button>

              <div
                style={{
                  width: "40px",
                  height: "40px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: "12px",
                  backgroundColor: "rgba(255,255,255,0.18)"
                }}
              >
                <Sparkles size={22} />
              </div>

              <div>
                <h1
                  style={{
                    margin: 0,
                    fontSize: "17px",
                    fontWeight: 750,
                    lineHeight: 1.3
                  }}
                >
                  Isaan Tech AI
                </h1>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    marginTop: "3px"
                  }}
                >
                  <span
                    style={{
                      width: "7px",
                      height: "7px",
                      borderRadius: "50%",
                      backgroundColor: "#86efac"
                    }}
                  />
                  <span
                    style={{
                      fontSize: "11px",
                      color: "#dbeafe"
                    }}
                  >
                    AI Assistant
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: "8px" }}>

              {/* VOICE MODE BUTTON */}
              <button
                type="button"
                onClick={() => setVoiceOpen(true)}
                aria-label="Start voice conversation"
                title="Talk to Isaan Tech AI"
                style={{
                  width: "38px",
                  height: "38px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px solid rgba(255,255,255,0.35)",
                  borderRadius: "10px",
                  backgroundColor: "rgba(255,255,255,0.2)",
                  color: "#ffffff",
                  cursor: "pointer"
                }}
              >
                <Mic size={20} />
              </button>

              <button
                type="button"
                onClick={resetConversation}
                disabled={loading}
                aria-label="New conversation"
                title="New conversation"
                style={{
                  width: "36px",
                  height: "36px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px solid rgba(255,255,255,0.3)",
                  borderRadius: "10px",
                  backgroundColor: "rgba(255,255,255,0.12)",
                  color: "#ffffff",
                  cursor: loading ? "not-allowed" : "pointer",
                  opacity: loading ? 0.5 : 1
                }}
              >
                <RotateCcw size={17} />
              </button>

              <button
                type="button"
                onClick={closeAssistant}
                aria-label="Close assistant"
                title="Close assistant"
                style={{
                  width: "36px",
                  height: "36px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px solid rgba(255,255,255,0.3)",
                  borderRadius: "10px",
                  backgroundColor: "rgba(255,255,255,0.12)",
                  color: "#ffffff",
                  cursor: "pointer"
                }}
              >
                <X size={19} />
              </button>
            </div>
          </header>

          {/* CHAT INPUT */}
          <div
            style={{
              flexShrink: 0,
              padding: "12px 14px",
              backgroundColor: "#ffffff",
              borderBottom: "1px solid #e5eaf2"
            }}
          >
            <form
              onSubmit={handleSend}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                width: "100%",
                maxWidth: "900px",
                margin: "0 auto"
              }}
            >
              <input
                ref={inputRef}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask Isaan Tech AI anything..."
                disabled={loading}
                aria-label="Ask Isaan Tech AI"
                style={{
                  flex: 1,
                  minWidth: 0,
                  height: "46px",
                  padding: "0 17px",
                  borderRadius: "14px",
                  border: "1px solid #dbe3ef",
                  backgroundColor: "#f8fafc",
                  color: "#111827",
                  fontSize: "14px",
                  outline: "none",
                  boxSizing: "border-box"
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = "#3b82f6";
                  e.target.style.backgroundColor = "#ffffff";
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = "#dbe3ef";
                  e.target.style.backgroundColor = "#f8fafc";
                }}
              />

              <button
                type="submit"
                disabled={loading || !message.trim()}
                aria-label="Send message"
                style={{
                  width: "46px",
                  height: "46px",
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "none",
                  borderRadius: "14px",
                  background: "linear-gradient(135deg, #2563eb, #1d4ed8)",
                  color: "#ffffff",
                  cursor:
                    loading || !message.trim()
                      ? "not-allowed"
                      : "pointer",
                  opacity:
                    loading || !message.trim() ? 0.5 : 1,
                  boxShadow: "0 4px 10px rgba(37,99,235,0.2)"
                }}
              >
                <Send size={19} />
              </button>
            </form>
          </div>

          {/* CHAT AREA */}
          <main
            style={{
              flex: "1 1 auto",
              minHeight: 0,
              overflowY: "auto",
              overscrollBehaviorY: "contain",
              padding: "24px 14px",
              backgroundColor: "#f5f7fb",
              boxSizing: "border-box",
              WebkitOverflowScrolling: "touch"
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "19px",
                width: "100%",
                maxWidth: "900px",
                margin: "0 auto"
              }}
            >
              {messages.map((item, index) => {
                const isUser = item.role === "user";

                return (
                  <div
                    key={index}
                    style={{
                      display: "flex",
                      justifyContent: isUser
                        ? "flex-end"
                        : "flex-start",
                      alignItems: "flex-start",
                      gap: "9px",
                      width: "100%"
                    }}
                  >
                    {!isUser && (
                      <div
                        style={{
                          width: "34px",
                          height: "34px",
                          flexShrink: 0,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          borderRadius: "11px",
                          backgroundColor: "#dbeafe",
                          color: "#2563eb"
                        }}
                      >
                        <Bot size={19} />
                      </div>
                    )}

                    <div
                      style={{
                        maxWidth: "85%",
                        padding: "12px 16px",
                        borderRadius: isUser
                          ? "18px 18px 4px 18px"
                          : "4px 18px 18px 18px",
                        backgroundColor: isUser
                          ? "#2563eb"
                          : "#ffffff",
                        color: isUser
                          ? "#ffffff"
                          : "#374151",
                        border: isUser
                          ? "none"
                          : "1px solid #e5eaf2",
                        fontSize: "14px",
                        lineHeight: 1.75,
                        overflowWrap: "anywhere",
                        boxShadow: "0 3px 12px rgba(15,23,42,0.045)"
                      }}
                    >
                      {isUser ? (
                        item.text
                      ) : (
                        <ReactMarkdown
                          components={{
                            h1: ({ children }) => (
                              <h1 className="mb-3 mt-4 text-2xl font-bold leading-tight text-gray-900">
                                {children}
                              </h1>
                            ),
                            h2: ({ children }) => (
                              <h2 className="mb-3 mt-4 text-xl font-bold text-gray-900">
                                {children}
                              </h2>
                            ),
                            h3: ({ children }) => (
                              <h3 className="mb-2 mt-4 text-lg font-semibold text-gray-900">
                                {children}
                              </h3>
                            ),
                            p: ({ children }) => (
                              <p className="mb-3 last:mb-0">
                                {children}
                              </p>
                            ),
                            ul: ({ children }) => (
                              <ul className="mb-4 ml-6 list-disc space-y-1">
                                {children}
                              </ul>
                            ),
                            ol: ({ children }) => (
                              <ol className="mb-4 ml-6 list-decimal space-y-1">
                                {children}
                              </ol>
                            ),
                            li: ({ children }) => (
                              <li className="pl-1">{children}</li>
                            ),
                            strong: ({ children }) => (
                              <strong className="font-bold text-gray-900">
                                {children}
                              </strong>
                            ),
                            blockquote: ({ children }) => (
                              <blockquote className="my-4 border-l-4 border-blue-500 bg-blue-50 px-4 py-2 text-gray-700">
                                {children}
                              </blockquote>
                            ),
                            pre: ({ children }) => (
                              <pre className="my-4 overflow-x-auto rounded-lg bg-gray-900 p-4 text-sm text-gray-100">
                                {children}
                              </pre>
                            ),
                            code: ({ children, className }) => (
                              <code
                                className={
                                  className ||
                                  "rounded bg-gray-100 px-1 py-0.5 font-mono text-blue-700"
                                }
                              >
                                {children}
                              </code>
                            ),
                            a: ({ children, href }) => (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 underline hover:text-blue-800"
                              >
                                {children}
                              </a>
                            ),
                            hr: () => (
                              <hr className="my-4 border-gray-200" />
                            )
                          }}
                        >
                          {item.text}
                        </ReactMarkdown>
                      )}
                    </div>

                    {isUser && (
                      <div
                        style={{
                          width: "34px",
                          height: "34px",
                          flexShrink: 0,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          borderRadius: "11px",
                          backgroundColor: "#dbeafe",
                          color: "#2563eb"
                        }}
                      >
                        <User size={18} />
                      </div>
                    )}
                  </div>
                );
              })}

              {/* TYPING INDICATOR */}
              {loading && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "9px"
                  }}
                >
                  <div
                    style={{
                      width: "34px",
                      height: "34px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: "11px",
                      backgroundColor: "#dbeafe",
                      color: "#2563eb"
                    }}
                  >
                    <Bot size={19} />
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                      padding: "15px 17px",
                      border: "1px solid #e5eaf2",
                      borderRadius: "5px 17px 17px 17px",
                      backgroundColor: "#ffffff"
                    }}
                  >
                    {[0, 1, 2].map((dot) => (
                      <span
                        key={dot}
                        style={{
                          width: "7px",
                          height: "7px",
                          borderRadius: "50%",
                          backgroundColor: "#3b82f6",
                          animation: `isaantechTyping 1s infinite ${dot * 0.2}s`
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </main>

          {/* DISCLAIMER */}
          <div
            style={{
              flexShrink: 0,
              padding: "9px 12px",
              textAlign: "center",
              backgroundColor: "#ffffff",
              borderTop: "1px solid #e5eaf2",
              color: "#94a3b8",
              fontSize: "10px"
            }}
          >
            Powered by Isaan Tech AI · Verify important information
          </div>

          <style>
            {`
              @keyframes isaantechTyping {
                0%, 60%, 100% {
                  transform: translateY(0);
                  opacity: 0.45;
                }
                30% {
                  transform: translateY(-5px);
                  opacity: 1;
                }
              }

              * {
                box-sizing: border-box;
              }
            `}
          </style>
        </div>
      )}
    </>
  );
}
