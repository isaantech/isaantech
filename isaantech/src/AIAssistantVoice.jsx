
import React, { useRef, useState, useEffect } from "react";
import { GoogleGenAI, Modality } from "@google/genai";
import { Mic, PhoneOff, X, Volume2 } from "lucide-react";

export default function AIAssistantVoice({ onClose }) {
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [speaking, setSpeaking] = useState(false);

  const sessionRef = useRef(null);
  const streamRef = useRef(null);
  const inputContextRef = useRef(null);
  const outputContextRef = useRef(null);
  const processorRef = useRef(null);
  const sourceRef = useRef(null);
  const nextStartTimeRef = useRef(0);
  const activeRef = useRef(false);
  const startingRef = useRef(false);
  const greetingSentRef = useRef(false);

  const encodeAudio = (float32) => {
    const pcm = new Int16Array(float32.length);

    for (let i = 0; i < float32.length; i++) {
      const sample = Math.max(-1, Math.min(1, float32[i]));
      pcm[i] = sample < 0
        ? sample * 32768
        : sample * 32767;
    }

    const bytes = new Uint8Array(pcm.buffer);
    let binary = "";

    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }

    return btoa(binary);
  };

  const playAudio = async (base64Audio) => {
    const context = outputContextRef.current;

    if (!context || context.state === "closed") return;

    if (context.state === "suspended") {
      try {
        await context.resume();
      } catch (err) {
        console.warn("Audio playback could not resume:", err);
        return;
      }
    }

    const binary = atob(base64Audio);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const pcm = new Int16Array(
      bytes.buffer,
      bytes.byteOffset,
      Math.floor(bytes.byteLength / 2)
    );

    const audioBuffer = context.createBuffer(
      1,
      pcm.length,
      24000
    );

    const channel = audioBuffer.getChannelData(0);

    for (let i = 0; i < pcm.length; i++) {
      channel[i] = pcm[i] / 32768;
    }

    const source = context.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(context.destination);

    const startTime = Math.max(
      context.currentTime,
      nextStartTimeRef.current
    );

    source.start(startTime);

    nextStartTimeRef.current =
      startTime + audioBuffer.duration;

    setSpeaking(true);

    source.onended = () => {
      if (
        context.currentTime >= nextStartTimeRef.current - 0.05
      ) {
        setSpeaking(false);
      }
    };
  };

  const stopConversation = () => {
    activeRef.current = false;
    startingRef.current = false;

    try {
      sessionRef.current?.close();
    } catch (e) {
      console.warn("Session close:", e);
    }

    sessionRef.current = null;

    try {
      processorRef.current?.disconnect();
      sourceRef.current?.disconnect();
    } catch (e) {
      // Audio nodes may already be disconnected.
    }

    processorRef.current = null;
    sourceRef.current = null;

    streamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });

    streamRef.current = null;

    inputContextRef.current?.close().catch(() => {});
    outputContextRef.current?.close().catch(() => {});

    inputContextRef.current = null;
    outputContextRef.current = null;

    nextStartTimeRef.current = 0;
    greetingSentRef.current = false;

    setSpeaking(false);
    setStatus("idle");
  };

  const startConversation = async () => {
    if (startingRef.current || activeRef.current) return;

    startingRef.current = true;

    try {
      setError("");
      setStatus("connecting");

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Microphone access is unavailable. Please use HTTPS or localhost."
        );
      }

      // Request microphone access.
      const microphone =
        await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          }
        });

      streamRef.current = microphone;

      // Obtain a temporary Gemini Live token.
      const tokenResponse = await fetch(
        "/.netlify/functions/gemini-live-token",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({})
        }
      );

      const tokenData = await tokenResponse.json();

      if (!tokenResponse.ok || !tokenData.token) {
        throw new Error(
          tokenData.error || "Could not obtain Gemini Live token."
        );
      }

      const ai = new GoogleGenAI({
        apiKey: tokenData.token,
        httpOptions: {
          apiVersion: "v1alpha"
        }
      });

      // Prepare audio input and output.
      const inputContext = new AudioContext({
        sampleRate: 16000
      });

      const outputContext = new AudioContext({
        sampleRate: 24000
      });

      inputContextRef.current = inputContext;
      outputContextRef.current = outputContext;

      await inputContext.resume();
      await outputContext.resume();

      activeRef.current = true;

      // Connect to Gemini Live.
      const session = await ai.live.connect({
        model: tokenData.model || "gemini-3.8-live",

        config: {
          responseModalities: [Modality.AUDIO],

          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: "Aoede"
              }
            }
          },

          systemInstruction:
            "You are ISAANTECH's friendly AI voice assistant. " +
            "You welcome visitors warmly and naturally. " +
            "Speak clearly, conversationally and helpfully. " +
            "Keep your answers concise and engaging. " +
            "You represent ISAANTECH, a platform for sharing practical technology knowledge."
        },

        callbacks: {
          onopen: () => {
            if (activeRef.current) {
              setStatus("connected");
            }
          },

          onmessage: async (message) => {
            const parts =
              message.serverContent?.modelTurn?.parts || [];

            for (const part of parts) {
              if (part.inlineData?.data) {
                await playAudio(part.inlineData.data);
              }
            }

            if (message.serverContent?.turnComplete) {
              setSpeaking(false);
            }
          },

          onerror: (event) => {
            console.error("Gemini Live error:", event);

            setError(
              event.message ||
              "A voice connection error occurred."
            );

            stopConversation();
          },

          onclose: () => {
            if (activeRef.current) {
              stopConversation();
            }
          }
        }
      });

      if (!activeRef.current) {
        session.close();
        return;
      }

      sessionRef.current = session;

      // Set up continuous microphone audio transmission.
      const microphoneSource =
        inputContext.createMediaStreamSource(microphone);

      const processor =
        inputContext.createScriptProcessor(4096, 1, 1);

      processorRef.current = processor;
      sourceRef.current = microphoneSource;

      processor.onaudioprocess = (event) => {
        if (!activeRef.current || !sessionRef.current) {
          return;
        }

        const input = event.inputBuffer.getChannelData(0);
        const audioData = encodeAudio(input);

        try {
          sessionRef.current.sendRealtimeInput({
            audio: {
              data: audioData,
              mimeType: "audio/pcm;rate=16000"
            }
          });
        } catch (err) {
          console.error("Audio transmission error:", err);
        }
      };

      microphoneSource.connect(processor);
      processor.connect(inputContext.destination);

      setStatus("connected");

      // Send the automatic welcome request exactly once.
      if (!greetingSentRef.current) {
        greetingSentRef.current = true;

        session.sendClientContent({
          turns: [
            {
              role: "user",
              parts: [
                {
                  text:
                    "Please immediately greet the visitor warmly and naturally. " +
                    "Say: Hello and welcome to ISAANTECH! I'm your Isaan Tech Live AI assistant. " +
                    "It's great to have you here. What would you like to learn or explore today? " +
                    "Speak this greeting aloud, then wait for the visitor to respond."
                }
              ]
            }
          ],
          turnComplete: true
        });
      }

    } catch (err) {
      console.error("Voice assistant error:", err);

      setError(
        err.message || "Unable to start the voice assistant."
      );

      stopConversation();
    } finally {
      startingRef.current = false;
    }
  };

  // Automatically connect when the voice assistant opens.
  useEffect(() => {
    startConversation();

    return () => {
      stopConversation();
    };
  }, []);

  return (
    <div style={styles.container}>
      <style>{`
        @keyframes voicePulse {
          0% { transform: scale(1); opacity: 0.65; }
          50% { transform: scale(1.12); opacity: 1; }
          100% { transform: scale(1); opacity: 0.65; }
        }

        @keyframes voiceGlow {
          0%, 100% {
            box-shadow: 0 0 25px rgba(70,150,255,0.3);
          }
          50% {
            box-shadow: 0 0 65px rgba(70,150,255,0.8);
          }
        }
      `}</style>

      <button
        onClick={() => {
          stopConversation();
          onClose?.();
        }}
        style={styles.closeButton}
        aria-label="Close voice assistant"
      >
        <X size={24} />
      </button>

      <div style={styles.content}>
        <div style={styles.heading}>ISAANTECH AI</div>

        <div style={styles.subtitle}>
          {status === "connecting"
            ? "Connecting to Gemini..."
            : status === "connected"
              ? speaking
                ? "Gemini is speaking..."
                : "Listening to you..."
              : "Talk naturally with your AI assistant"}
        </div>

        <div
          style={{
            ...styles.orb,
            animation:
              status === "connected"
                ? "voicePulse 2s infinite, voiceGlow 2s infinite"
                : "none",
            opacity: status === "connecting" ? 0.6 : 1
          }}
        >
          {speaking ? (
            <Volume2 size={65} color="white" />
          ) : (
            <Mic size={65} color="white" />
          )}
        </div>

        <div style={styles.status}>
          <span
            style={{
              ...styles.statusDot,
              background:
                status === "connected"
                  ? "#22c55e"
                  : status === "connecting"
                    ? "#f59e0b"
                    : "#94a3b8"
            }}
          />
          {status === "connected"
            ? "Voice connected"
            : status === "connecting"
              ? "Please wait..."
              : "Not connected"}
        </div>

        {error && (
          <div style={styles.error}>
            {error}
          </div>
        )}

        <div style={styles.controls}>
          {status === "idle" ? (
            <button
              onClick={startConversation}
              style={styles.startButton}
            >
              <Mic size={21} />
              Start talking
            </button>
          ) : (
            <button
              onClick={stopConversation}
              style={styles.endButton}
            >
              <PhoneOff size={21} />
              End conversation
            </button>
          )}
        </div>

        <div style={styles.hint}>
          {status === "connected"
            ? "Speak whenever you're ready."
            : "Allow microphone access when your browser asks."}
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    position: "fixed",
    inset: 0,
    zIndex: 99999,
    background:
      "radial-gradient(circle at center, #172b50 0%, #071426 55%, #030914 100%)",
    color: "white",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "Arial, sans-serif",
    padding: 20,
    boxSizing: "border-box"
  },

  closeButton: {
    position: "absolute",
    top: 22,
    right: 22,
    width: 44,
    height: 44,
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.2)",
    background: "rgba(255,255,255,0.08)",
    color: "white",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center"
  },

  content: {
    width: "100%",
    maxWidth: 500,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center"
  },

  heading: {
    fontSize: 27,
    fontWeight: 800,
    letterSpacing: 2,
    marginBottom: 12
  },

  subtitle: {
    color: "#b8c9e2",
    fontSize: 16,
    minHeight: 24
  },

  orb: {
    width: 190,
    height: 190,
    borderRadius: "50%",
    margin: "65px 0 35px",
    background:
      "radial-gradient(circle at 35% 30%, #83c5ff, #2878df 45%, #102d68 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: "2px solid rgba(150,205,255,0.45)"
  },

  status: {
    display: "flex",
    alignItems: "center",
    gap: 9,
    fontSize: 14,
    color: "#d4e2f5"
  },

  statusDot: {
    width: 9,
    height: 9,
    borderRadius: "50%"
  },

  controls: {
    marginTop: 45
  },

  startButton: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "16px 30px",
    borderRadius: 30,
    border: "none",
    background: "#2878df",
    color: "white",
    fontSize: 16,
    fontWeight: 700,
    cursor: "pointer"
  },

  endButton: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "16px 30px",
    borderRadius: 30,
    border: "none",
    background: "#dc3545",
    color: "white",
    fontSize: 16,
    fontWeight: 700,
    cursor: "pointer"
  },

  hint: {
    marginTop: 25,
    color: "#9eb2ce",
    fontSize: 13
  },

  error: {
    marginTop: 20,
    padding: 12,
    borderRadius: 10,
    background: "rgba(220,53,69,0.15)",
    color: "#ffb4b4",
    fontSize: 13,
    maxWidth: 400
  }
};
