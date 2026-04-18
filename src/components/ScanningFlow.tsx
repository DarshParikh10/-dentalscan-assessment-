"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Quality = "poor" | "fair" | "good";
type Status = "idle" | "capturing" | "uploading" | "completed";

const STEPS = [
  {
    id: "front",
    label: "Front",
    instruction: "Look straight at the camera and center your mouth inside the guide.",
  },
  {
    id: "left",
    label: "Left",
    instruction: "Turn slightly left and keep your teeth visible.",
  },
  {
    id: "right",
    label: "Right",
    instruction: "Turn slightly right and keep your teeth visible.",
  },
  {
    id: "upper",
    label: "Upper",
    instruction: "Tilt up and show your upper teeth.",
  },
  {
    id: "lower",
    label: "Lower",
    instruction: "Tilt down and show your lower teeth.",
  },
];

export default function ScanningFlow() {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [status, setStatus] = useState<Status>("idle");
  const [quality, setQuality] = useState<Quality>("poor");
  const [step, setStep] = useState(0);
  const [captures, setCaptures] = useState<string[]>([]);
  const [messages, setMessages] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [cameraError, setCameraError] = useState("");

  useEffect(() => {
    let stream: MediaStream | null = null;

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setCameraError("");
      } catch (error) {
        console.error("Camera access error:", error);
        setCameraError("Could not access camera. Please allow camera permission.");
      }
    }

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (status !== "capturing") return;

    const interval = setInterval(() => {
      const levels: Quality[] = ["poor", "fair", "good"];
      setQuality(levels[Math.floor(Math.random() * levels.length)]);
    }, 1000);

    return () => clearInterval(interval);
  }, [status]);

  const ringColor =
    quality === "poor"
      ? "border-red-500"
      : quality === "fair"
        ? "border-yellow-400"
        : "border-green-500";

  const qualityText = useMemo(() => {
    if (quality === "good") return "Good position";
    if (quality === "fair") return "Almost there";
    return "Adjust position";
  }, [quality]);

  const startScan = () => {
    setStatus("capturing");
    setStep(0);
    setCaptures([]);
  };

  const resetScan = () => {
    setStatus("idle");
    setStep(0);
    setCaptures([]);
    setQuality("poor");
  };

  const captureAndUploadStep = async () => {
    if (!videoRef.current) return;
    if (status !== "capturing") return;

    const currentStep = STEPS[step];
    const video = videoRef.current;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    console.log(`Capturing ${currentStep.label}...`);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const previewDataUrl = canvas.toDataURL("image/jpeg", 0.9);
    const nextCaptures = [...captures, previewDataUrl];
    setCaptures(nextCaptures);

    setStatus("uploading");

    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          setStatus("capturing");
          return;
        }

        const formData = new FormData();
        formData.append("image", blob, `${currentStep.id}.jpg`);
        formData.append("step", currentStep.id);

        try {
          console.log(`Uploading ${currentStep.label}...`);

          const res = await fetch("/api/upload", {
            method: "POST",
            body: formData,
          });

          const data = await res.json();
          console.log("Upload response:", data);

          if (!res.ok) {
            throw new Error(data.error || "Upload failed");
          }

          console.log(`${currentStep.label} uploaded successfully`);

          if (step === STEPS.length - 1) {
            try {
              await fetch("/api/notify", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  status: "completed",
                  imageCount: nextCaptures.length,
                  scanId: `scan-${Date.now()}`,
                }),
              });
            } catch (notifyError) {
              console.error("Notification error:", notifyError);
            }

            setStatus("completed");
          } else {
            setStep((prev) => prev + 1);
            setStatus("capturing");
          }
        } catch (error) {
          console.error(`Upload failed for ${currentStep.label}:`, error);
          setStatus("capturing");
        }
      },
      "image/jpeg",
      0.9
    );
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text) return;

    try {
      const res = await fetch("/api/messaging", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: text,
          sender: "patient",
          threadId: "demo-thread",
        }),
      });

      const data = await res.json();
      const content = data?.message?.content ?? text;

      setMessages((prev) => [...prev, content]);
      setInput("");
    } catch (error) {
      console.error("Message error:", error);
      setMessages((prev) => [...prev, text]);
      setInput("");
    }
  };

  return (
    <div className="flex h-screen bg-black text-white">
      <div className="relative flex-1 overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full object-cover"
        />

        <div className="absolute inset-0 bg-black/20" />

        <div className="absolute top-0 w-full bg-gradient-to-b from-black/80 to-transparent p-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">5-Step Guided Scan</h1>
            <div className="rounded-full bg-black/50 px-4 py-2 text-sm">
              {captures.length}/5 captured
            </div>
          </div>

          <div className="mt-3 h-2 rounded bg-gray-700">
            <div
              className="h-2 rounded bg-cyan-400 transition-all duration-300"
              style={{ width: `${(captures.length / 5) * 100}%` }}
            />
          </div>
        </div>

        {cameraError && (
          <div className="absolute left-1/2 top-24 z-30 -translate-x-1/2 rounded-lg bg-red-600/85 px-4 py-2 text-sm font-medium shadow-lg">
            {cameraError}
          </div>
        )}

        {/* Mouth guide */}
        {status !== "completed" && (
          <div className="absolute left-1/2 top-[63%] z-10 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
            <div className={`h-[180px] w-[250px] rounded-full border-4 ${ringColor}`} />
          </div>
        )}

        {/* Step card on left */}
        <div className="absolute left-6 top-[58%] z-20 -translate-y-1/2">
          <div className="w-[320px] space-y-3 rounded-xl bg-black/70 px-6 py-5 text-left text-white backdrop-blur-md">
            <p className="text-sm opacity-70">
              Step {Math.min(step + 1, 5)} of 5
            </p>

            <h2 className="text-lg font-semibold">
              {status === "completed" ? "Scan Complete" : STEPS[step].label}
            </h2>

            <p className="text-sm">
              {status === "completed"
                ? "All scan angles have been captured and uploaded."
                : STEPS[step].instruction}
            </p>

            <p
              className={`text-sm ${
                quality === "good"
                  ? "text-green-400"
                  : quality === "fair"
                    ? "text-yellow-400"
                    : "text-red-400"
              }`}
            >
              Quality: {quality} — {qualityText}
            </p>

            {status === "idle" && (
              <button
                onClick={startScan}
                className="mt-2 w-full rounded-lg bg-blue-600 py-2 font-medium hover:bg-blue-700"
              >
                Start 5-Step Scan
              </button>
            )}

            {status === "capturing" && (
              <div className="flex gap-3">
                <button
                  onClick={captureAndUploadStep}
                  className="mt-2 w-full rounded-lg bg-green-600 py-2 font-medium hover:bg-green-700"
                >
                  Capture {STEPS[step].label}
                </button>
                <button
                  onClick={resetScan}
                  className="mt-2 w-full rounded-lg bg-gray-700 py-2 font-medium hover:bg-gray-600"
                >
                  Reset
                </button>
              </div>
            )}

            {status === "uploading" && (
              <div className="mt-2 w-full rounded-lg bg-black/70 py-2 text-center font-medium">
                Uploading {STEPS[step].label}...
              </div>
            )}

            {status === "completed" && (
              <button
                onClick={resetScan}
                className="mt-2 w-full rounded-lg bg-gray-700 py-2 font-medium hover:bg-gray-600"
              >
                Start Again
              </button>
            )}
          </div>
        </div>

        {/* Bottom centered step thumbnails */}
        <div className="absolute bottom-6 left-1/2 z-20 -translate-x-1/2">
          <div className="flex items-center justify-center gap-4">
            {STEPS.map((item, index) => {
              const image = captures[index];
              const active = index === step && status !== "completed";

              return (
                <div
                  key={item.id}
                  className={`h-[110px] w-[90px] rounded-xl p-2 shadow-lg ${
                    active
                      ? "border border-cyan-400 bg-cyan-400/10"
                      : "border border-white/20 bg-slate-800/80 backdrop-blur-md"
                  }`}
                >
                  <div className="mb-2 flex aspect-[3/4] items-center justify-center overflow-hidden rounded bg-gray-800 text-xs">
                    {image ? (
                      <img
                        src={image}
                        alt={item.label}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>{item.label}</span>
                    )}
                  </div>
                  <p className="text-center text-xs font-medium text-white">
                    {item.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Chat */}
      <div className="flex w-80 flex-col bg-slate-900 p-4">
        <h2 className="mb-4 text-xl font-bold">Chat</h2>

        <div className="mb-4 flex-1 overflow-y-auto rounded bg-slate-800/60 p-3">
          {messages.length === 0 ? (
            <div className="rounded bg-slate-700/70 p-3 text-sm text-gray-200">
              No messages yet.
            </div>
          ) : (
            messages.map((message, index) => (
              <div key={index} className="mb-2 rounded bg-slate-700 p-2 text-sm">
                {message}
              </div>
            ))
          )}
        </div>

        <div className="flex gap-2">
          <input
            className="flex-1 rounded p-2 text-black"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type message..."
          />
          <button
            onClick={sendMessage}
            className="rounded bg-blue-500 px-4 hover:bg-blue-400"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}