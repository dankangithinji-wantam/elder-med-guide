"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import Tesseract from "tesseract.js";

type Med = {
  id: number;
  name: string;
  dose: string;
  time: string;
  status: "taken" | "due" | "upcoming";
  note: string;
  pillsLeft: number;
  adherence: number;
};

type ChatMessage = {
  sender: "ava" | "user";
  text: string;
};

const HEATMAP_DATA = [
  1, 1, 1, 0.9, 1, 1, 0,
  1, 1, 0.8, 1, 1, 1, 0,
  1, 1, 1, 1, 0.9, 1, 0,
  0.7, 1, 1, 1, 1, 0.5, 0,
];

export default function Home() {
  const [meds, setMeds] = useState<Med[]>([]);
  const [loading, setLoading] = useState(true);
  const [alertMed, setAlertMed] = useState<Med | null>(null);
  const [mobileView, setMobileView] = useState<"elder" | "portals">("elder");
  const [activeTab, setActiveTab] = useState<"home" | "ava" | "calls" | "history">("home");
  const [portalView, setPortalView] = useState<"caregiver" | "doctor">("caregiver");
  const [cgTab, setCgTab] = useState<"overview" | "alerts">("overview");
  const [drTab, setDrTab] = useState<"medications" | "prescribe" | "scan" | "insights">("medications");

  // New Rx form state
  const [rxName, setRxName] = useState("");
  const [rxDose, setRxDose] = useState("");
  const [rxTime, setRxTime] = useState("9:00 AM");
  const [rxPills, setRxPills] = useState("30");

  // OCR Scan Rx state
  const [scanning, setScanning] = useState(false);
  const [scanText, setScanText] = useState("");

  // Ava chat state
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: "ava",
      text: "Hello Margaret! I'm Ava. You can ask me which medicines are due, how many pills you have left, or just say hello.",
    },
  ]);

  // Load medications from Supabase on mount
  useEffect(() => {
    async function loadMeds() {
      const { data, error } = await supabase
        .from("medications")
        .select("*")
        .order("id", { ascending: true });

      if (!error && data) {
        setMeds(
          data.map((row) => ({
            id: row.id,
            name: row.name,
            dose: row.dose,
            time: row.time,
            status: row.status as Med["status"],
            note: row.note,
            pillsLeft: row.pills_left,
            adherence: row.adherence,
          }))
        );
      }
      setLoading(false);
    }

    loadMeds();
  }, []);

  const takenCount = meds.filter((m) => m.status === "taken").length;
  const dueCount = meds.filter((m) => m.status === "due").length;
  const lowSupplyCount = meds.filter((m) => m.pillsLeft <= 7).length;

  async function markTaken(id: number) {
    const target = meds.find((m) => m.id === id);
    if (!target) return;

    const updatedPills = Math.max(0, target.pillsLeft - 1);
    const updatedNote = "Taken just now";

    setMeds((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, status: "taken", note: updatedNote, pillsLeft: updatedPills } : m
      )
    );
    setAlertMed(null);

    await supabase
      .from("medications")
      .update({
        status: "taken",
        note: updatedNote,
        pills_left: updatedPills,
      })
      .eq("id", id);
  }

  async function handlePrescribe(e: React.FormEvent) {
    e.preventDefault();
    if (!rxName.trim() || !rxDose.trim()) return;

    const newRow = {
      name: rxName.trim(),
      dose: rxDose.trim(),
      time: rxTime,
      status: "upcoming",
      note: `Due at ${rxTime} · newly prescribed`,
      pills_left: Number(rxPills) || 30,
      adherence: 100,
    };

    const { data, error } = await supabase
      .from("medications")
      .insert([newRow])
      .select()
      .single();

    if (!error && data) {
      setMeds((prev) => [
        ...prev,
        {
          id: data.id,
          name: data.name,
          dose: data.dose,
          time: data.time,
          status: data.status as Med["status"],
          note: data.note,
          pillsLeft: data.pills_left,
          adherence: data.adherence,
        },
      ]);
    }

    setRxName("");
    setRxDose("");
    setDrTab("medications");
  }

  async function handleScanImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanning(true);
    setScanText("Scanning prescription label...");

    try {
      const {
        data: { text },
      } = await Tesseract.recognize(file, "eng");
      setScanText(text.trim() || "No readable text found. Try a clearer photo.");

      // Extract dose (e.g. 500mg, 10 mg, 81mg)
      const doseMatch = text.match(/\b(\d+\s?(?:mg|mcg|g|ml))\b/i);
      if (doseMatch) setRxDose(doseMatch[1].replace(/\s+/g, "").toLowerCase());

      // Extract first likely drug name word
      const lines = text
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.length > 3);
      if (lines.length > 0) {
        const cleaned = lines[0].replace(/[^a-zA-Z\s-]/g, "").trim().split(/\s+/)[0];
        if (cleaned && cleaned.length >= 4) setRxName(cleaned);
      }

      setDrTab("prescribe");
    } catch {
      setScanText("Could not scan image. Please enter details manually in New Rx.");
    } finally {
      setScanning(false);
    }
  }

  function getAvaReply(text: string): string {
    const q = text.toLowerCase();
    const dueMeds = meds.filter((m) => m.status === "due");
    const lowMeds = meds.filter((m) => m.pillsLeft <= 7);

    if (/due|next|take|dose|pill|medicine|med/i.test(q)) {
      if (dueMeds.length > 0) {
        const list = dueMeds.map((m) => `${m.name} ${m.dose} (${m.time})`).join(", ");
        return `You currently have ${dueMeds.length} dose due: ${list}. Tap it on your Home screen when you've taken it.`;
      }
      return `Great job! You have no doses due right now. You've taken ${takenCount} of ${meds.length} doses today.`;
    }

    if (/refill|supply|left|run out|low/i.test(q)) {
      if (lowMeds.length > 0) {
        const list = lowMeds.map((m) => `${m.name} (${m.pillsLeft} pills left)`).join(", ");
        return `Low supply alert: ${list}. Let Sarah know so she can arrange a refill soon.`;
      }
      return "All of your medications have plenty of supply left right now.";
    }

    if (/call|sarah|doctor|chen|phone|help|emergency/i.test(q)) {
      return "I can help you reach Sarah, Dr. Chen, or Emergency Services. Tap the Calls tab at the bottom of your screen.";
    }

    if (/hello|hi|hey|morning|afternoon|evening|how are/i.test(q)) {
      return `Good afternoon, Margaret! You've taken ${takenCount} of ${meds.length} medications today. How are you feeling?`;
    }

    return "I'm here for you, Margaret. Try asking 'what dose is due?' or 'do I need a refill?'";
  }

  function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;

    const reply = getAvaReply(trimmed);
    setMessages((prev) => [
      ...prev,
      { sender: "user", text: trimmed },
      { sender: "ava", text: reply },
    ]);
    setChatInput("");
  }

  return (
    <main className="min-h-screen bg-white lg:bg-slate-100 lg:p-8 flex flex-col items-center">
      {/* MOBILE-ONLY VIEW SWITCHER (Hidden on Laptop) */}
      <div className="w-full lg:hidden bg-slate-50 border-b border-slate-200 px-3 py-2 flex gap-2 sticky top-0 z-40">
        <button
          onClick={() => setMobileView("elder")}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold transition ${
            mobileView === "elder"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-white text-slate-600 border border-slate-200"
          }`}
        >
          Elder App
        </button>
        <button
          onClick={() => {
            setMobileView("portals");
            setPortalView("caregiver");
          }}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold transition ${
            mobileView === "portals" && portalView === "caregiver"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-white text-slate-600 border border-slate-200"
          }`}
        >
          Caregiver
        </button>
        <button
          onClick={() => {
            setMobileView("portals");
            setPortalView("doctor");
          }}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold transition ${
            mobileView === "portals" && portalView === "doctor"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-white text-slate-600 border border-slate-200"
          }`}
        >
          Doctor
        </button>
      </div>

      <div className="w-full max-w-6xl flex flex-col lg:flex-row gap-6 items-start justify-center flex-1">
        {/* LEFT: ELDER APP (Full screen on mobile, phone frame on laptop) */}
        <div
          className={`w-full lg:max-w-[360px] ${
            mobileView === "elder" ? "block" : "hidden lg:block"
          }`}
        >
          <div className="min-h-[calc(100vh-52px)] lg:min-h-0 lg:h-[680px] bg-white lg:rounded-[36px] lg:border lg:border-slate-200 lg:shadow-xl overflow-hidden flex flex-col relative">
            {/* Fake status bar shown on laptop only */}
            <div className="hidden lg:flex bg-slate-50 px-5 py-2 justify-between text-xs text-slate-500">
              <span>9:41</span>
              <span>Elder App</span>
            </div>

            <div className="flex-1 overflow-y-auto pb-20 lg:pb-16 flex flex-col">
              {activeTab === "home" && (
                <>
                  <div className="px-5 pt-4 pb-3 border-b border-slate-100">
                    <p className="text-xs text-slate-500">Good afternoon,</p>
                    <h1 className="text-2xl font-semibold text-slate-900">Margaret</h1>
                    <p className="text-xs text-slate-500 mt-1">
                      {loading
                        ? "Syncing with cloud..."
                        : `Tuesday, June 10 · ${takenCount} of ${meds.length} doses taken`}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 px-4 py-3">
                    <div className="bg-green-50 rounded-xl p-3 text-center">
                      <div className="text-xl font-semibold text-green-700">{takenCount}</div>
                      <div className="text-[11px] text-slate-600">Taken</div>
                    </div>
                    <div className="bg-amber-50 rounded-xl p-3 text-center">
                      <div className="text-xl font-semibold text-amber-700">{dueCount}</div>
                      <div className="text-[11px] text-slate-600">Due now</div>
                    </div>
                    <div className="bg-red-50 rounded-xl p-3 text-center">
                      <div className="text-xl font-semibold text-red-700">0</div>
                      <div className="text-[11px] text-slate-600">Missed</div>
                    </div>
                  </div>

                  {dueCount > 0 && (
                    <button
                      onClick={() => setAlertMed(meds.find((m) => m.status === "due") || null)}
                      className="mx-4 mb-3 w-[calc(100%-2rem)] text-left bg-amber-50 border border-amber-300 rounded-xl px-3 py-2.5 text-xs text-amber-900 flex items-center justify-between hover:bg-amber-100 transition"
                    >
                      <span>
                        <strong>{meds.find((m) => m.status === "due")?.name}</strong> — Tap to take dose.
                      </span>
                      <span className="font-bold">›</span>
                    </button>
                  )}

                  <p className="px-4 pt-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Today&apos;s medications
                  </p>
                  <div className="px-4 space-y-2 pb-4">
                    {meds.map((med) => (
                      <button
                        key={med.id}
                        onClick={() => med.status === "due" && setAlertMed(med)}
                        className={`w-full text-left rounded-xl border p-3 flex items-center gap-3 transition ${
                          med.status === "due"
                            ? "border-amber-400 bg-amber-50 hover:bg-amber-100"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            med.status === "taken"
                              ? "bg-green-500"
                              : med.status === "due"
                              ? "bg-amber-500"
                              : "bg-slate-300"
                          }`}
                        />
                        <div className="flex-1">
                          <div className="text-sm font-medium text-slate-900">
                            {med.name} {med.dose}
                          </div>
                          <div className="text-[11px] text-slate-500">{med.note}</div>
                        </div>
                        <span
                          className={`text-[11px] font-medium px-2.5 py-1 rounded-full ${
                            med.status === "taken"
                              ? "bg-green-100 text-green-700"
                              : med.status === "due"
                              ? "bg-amber-200 text-amber-900"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {med.status === "taken" ? "Taken" : med.status === "due" ? "Due now" : med.time}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {activeTab === "ava" && (
                <div className="flex flex-col flex-1 h-full">
                  <div className="px-5 pt-4 pb-3 border-b border-slate-100">
                    <h2 className="text-xl font-semibold text-slate-900">Ava</h2>
                    <p className="text-xs text-slate-500">Your AI medication companion</p>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                    {messages.map((msg, i) => (
                      <div
                        key={i}
                        className={`w-fit max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                          msg.sender === "user"
                            ? "ml-auto bg-blue-600 text-white"
                            : "bg-slate-100 text-slate-800"
                        }`}
                      >
                        {msg.sender === "ava" && (
                          <div className="text-[9px] uppercase tracking-wider font-semibold text-slate-500 mb-0.5">
                            Ava
                          </div>
                        )}
                        {msg.text}
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-100 flex gap-2 bg-white">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Ask Ava about your meds..."
                      className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-full focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-blue-600 text-white text-xs font-medium rounded-full hover:bg-blue-700 transition"
                    >
                      Send
                    </button>
                  </form>
                </div>
              )}

              {activeTab === "calls" && (
                <div className="p-5 flex flex-col gap-3">
                  <div>
                    <h2 className="text-xl font-semibold text-slate-900">Call Someone</h2>
                    <p className="text-xs text-slate-500">One-tap calling to your care team</p>
                  </div>

                  <a
                    href="tel:+254793766148"
                    className="border border-slate-200 rounded-xl p-3.5 flex justify-between items-center hover:bg-slate-50 transition"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-900">Sarah (daughter)</div>
                      <div className="text-xs text-slate-500">Primary caregiver</div>
                    </div>
                    <span className="text-xs bg-green-600 text-white px-3.5 py-1.5 rounded-full font-medium">
                      Call
                    </span>
                  </a>

                  <a
                    href="tel:+254700000000"
                    className="border border-slate-200 rounded-xl p-3.5 flex justify-between items-center hover:bg-slate-50 transition"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-900">Dr. Chen</div>
                      <div className="text-xs text-slate-500">Primary physician</div>
                    </div>
                    <span className="text-xs bg-blue-600 text-white px-3.5 py-1.5 rounded-full font-medium">
                      Call
                    </span>
                  </a>

                  <div className="pt-4 mt-2 border-t border-slate-100">
                    <a
                      href="tel:999"
                      className="w-full py-3.5 bg-red-600 hover:bg-red-700 text-white rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition"
                    >
                      <span>Emergency Call (999)</span>
                    </a>
                    <p className="text-[11px] text-center text-slate-400 mt-2">
                      Opens your phone dialer immediately
                    </p>
                  </div>
                </div>
              )}

              {activeTab === "history" && (
                <div className="p-5">
                  <h2 className="text-xl font-semibold text-slate-900">Dose History</h2>
                  <p className="text-xs text-slate-500 mb-4">Recent records</p>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {meds.map((m) => (
                      <li key={m.id} className="flex justify-between border-b border-slate-100 pb-2">
                        <span>
                          {m.name} {m.dose}
                        </span>
                        <span className="text-xs text-slate-500 capitalize">{m.status}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Bottom Navigation (Fixed to screen bottom on mobile, phone bottom on laptop) */}
            <nav className="fixed lg:absolute bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around py-3 lg:py-2.5 text-xs z-30">
              {(["home", "ava", "calls", "history"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`capitalize px-3 py-1 rounded-lg font-medium ${
                    activeTab === tab ? "text-blue-600 bg-blue-50" : "text-slate-500"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </nav>

            {alertMed && (
              <div className="fixed lg:absolute inset-0 bg-black/60 flex items-end z-50">
                <div className="w-full bg-white rounded-t-3xl overflow-hidden">
                  <div className="bg-red-700 text-white p-5 text-center">
                    <p className="text-[10px] uppercase tracking-widest opacity-80">
                      Time to take your medicine
                    </p>
                    <h2 className="text-2xl font-semibold mt-1">{alertMed.name}</h2>
                    <p className="text-xs opacity-80 mt-0.5">
                      {alertMed.dose} tablet · Due at {alertMed.time}
                    </p>
                  </div>
                  <div className="p-4 space-y-2">
                    <button
                      onClick={() => markTaken(alertMed.id)}
                      className="w-full py-3 rounded-xl bg-green-600 text-white font-medium text-sm hover:bg-green-700 transition"
                    >
                      I took it
                    </button>
                    <button
                      onClick={() => setAlertMed(null)}
                      className="w-full py-3 rounded-xl bg-slate-100 text-slate-800 font-medium text-sm hover:bg-slate-200 transition"
                    >
                      Remind me in 10 min
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
          <p className="hidden lg:block text-center text-xs text-slate-500 mt-2">
            Elder App · Synced with Supabase cloud
          </p>
        </div>

        {/* RIGHT: PORTALS (CAREGIVER / DOCTOR) */}
        <div
          className={`flex-1 w-full p-4 lg:p-0 ${
            mobileView === "portals" ? "block" : "hidden lg:block"
          }`}
        >
          {/* Laptop-only portal switcher */}
          <div className="hidden lg:flex gap-2 mb-3">
            <button
              onClick={() => setPortalView("caregiver")}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition ${
                portalView === "caregiver"
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              Caregiver Portal
            </button>
            <button
              onClick={() => setPortalView("doctor")}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition ${
                portalView === "doctor"
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              Doctor Portal
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-[540px] flex flex-col">
            {portalView === "caregiver" ? (
              <>
                <div className="flex border-b border-slate-200 bg-slate-50">
                  <button
                    onClick={() => setCgTab("overview")}
                    className={`px-5 py-3 text-sm font-medium border-b-2 transition ${
                      cgTab === "overview"
                        ? "border-blue-600 text-blue-600 bg-white"
                        : "border-transparent text-slate-500"
                    }`}
                  >
                    Overview
                  </button>
                  <button
                    onClick={() => setCgTab("alerts")}
                    className={`px-5 py-3 text-sm font-medium border-b-2 transition flex items-center gap-2 ${
                      cgTab === "alerts"
                        ? "border-blue-600 text-blue-600 bg-white"
                        : "border-transparent text-slate-500"
                    }`}
                  >
                    Alerts
                    <span className="bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full">
                      {dueCount + lowSupplyCount}
                    </span>
                  </button>
                </div>

                <div className="p-4 lg:p-6 flex-1">
                  {cgTab === "overview" ? (
                    <>
                      <h2 className="text-lg font-semibold text-slate-900">Today&apos;s overview</h2>
                      <p className="text-xs text-slate-500 mb-5">Margaret Wilson · Persisted in Supabase</p>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                        <div className="bg-slate-50 rounded-xl p-3">
                          <div className="text-2xl font-semibold text-green-700">{takenCount}</div>
                          <div className="text-xs text-slate-500">Taken</div>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-3">
                          <div className="text-2xl font-semibold text-amber-700">{dueCount}</div>
                          <div className="text-xs text-slate-500">Due now</div>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-3">
                          <div className="text-2xl font-semibold text-slate-800">0</div>
                          <div className="text-xs text-slate-500">Missed</div>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-3">
                          <div className="text-2xl font-semibold text-red-700">{lowSupplyCount}</div>
                          <div className="text-xs text-slate-500">Low supply</div>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        {meds.map((med) => (
                          <div
                            key={med.id}
                            className={`flex items-center justify-between p-3.5 rounded-xl border ${
                              med.status === "due"
                                ? "bg-amber-50 border-amber-300"
                                : "bg-white border-slate-200"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className={`w-2.5 h-2.5 rounded-full ${
                                  med.status === "taken"
                                    ? "bg-green-500"
                                    : med.status === "due"
                                    ? "bg-amber-500"
                                    : "bg-slate-300"
                                }`}
                              />
                              <div>
                                <div className="text-sm font-medium text-slate-900">
                                  {med.name} {med.dose}
                                </div>
                                <div className="text-xs text-slate-500">{med.note}</div>
                              </div>
                            </div>
                            <span
                              className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                                med.pillsLeft <= 7
                                  ? "bg-amber-100 text-amber-800 border border-amber-300"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {med.pillsLeft} pills
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="space-y-3">
                      <h2 className="text-lg font-semibold text-slate-900">Active alerts</h2>
                      <p className="text-xs text-slate-500 mb-3">Updates automatically as doses are taken</p>
                      {dueCount > 0 && (
                        <div className="p-4 rounded-xl border border-red-200 bg-red-50">
                          <div className="text-sm font-semibold text-red-800">Due dose</div>
                          <p className="text-xs text-red-700 mt-1">
                            Margaret has not yet confirmed her scheduled dose.
                          </p>
                        </div>
                      )}
                      {lowSupplyCount > 0 && (
                        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50">
                          <div className="text-sm font-semibold text-amber-900">Refill needed</div>
                          <p className="text-xs text-amber-800 mt-1">
                            One or more medications have low pill supply remaining.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="flex border-b border-slate-200 bg-slate-50 overflow-x-auto">
                  {(["medications", "prescribe", "scan", "insights"] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setDrTab(tab)}
                      className={`px-4 lg:px-5 py-3 text-sm font-medium capitalize border-b-2 transition whitespace-nowrap ${
                        drTab === tab
                          ? "border-blue-600 text-blue-600 bg-white"
                          : "border-transparent text-slate-500"
                      }`}
                    >
                      {tab === "prescribe" ? "New Rx" : tab === "scan" ? "Scan Rx" : tab}
                    </button>
                  ))}
                </div>

                <div className="p-4 lg:p-6 flex-1">
                  {drTab === "medications" && (
                    <>
                      <h2 className="text-lg font-semibold text-slate-900">Margaret Wilson · Active Rx</h2>
                      <p className="text-xs text-slate-500 mb-4">
                        DOB: March 14, 1948 · {meds.length} active medications
                      </p>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                          <thead>
                            <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                              <th className="py-2 pr-3">Medication</th>
                              <th className="py-2 pr-3">Dose</th>
                              <th className="py-2 pr-3">Time</th>
                              <th className="py-2 pr-3">Adherence</th>
                              <th className="py-2">Supply</th>
                            </tr>
                          </thead>
                          <tbody>
                            {meds.map((m) => (
                              <tr key={m.id} className="border-b border-slate-100 text-slate-800">
                                <td className="py-2.5 pr-3 font-medium">{m.name}</td>
                                <td className="py-2.5 pr-3">{m.dose}</td>
                                <td className="py-2.5 pr-3">{m.time}</td>
                                <td className="py-2.5 pr-3">
                                  <span
                                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                      m.adherence >= 90
                                        ? "bg-green-100 text-green-700"
                                        : "bg-amber-100 text-amber-800"
                                    }`}
                                  >
                                    {m.adherence}%
                                  </span>
                                </td>
                                <td
                                  className={`py-2.5 text-xs ${
                                    m.pillsLeft <= 7 ? "text-amber-700 font-semibold" : "text-slate-600"
                                  }`}
                                >
                                  {m.pillsLeft} pills
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}

                  {drTab === "prescribe" && (
                    <form onSubmit={handlePrescribe} className="space-y-4 max-w-md">
                      <div>
                        <h2 className="text-lg font-semibold text-slate-900">Issue new prescription</h2>
                        <p className="text-xs text-slate-500">Saves to Supabase and syncs across portals</p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-slate-600 mb-1">Drug name</label>
                          <input
                            type="text"
                            required
                            value={rxName}
                            onChange={(e) => setRxName(e.target.value)}
                            placeholder="e.g. Amlodipine"
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-600 mb-1">Dosage</label>
                          <input
                            type="text"
                            required
                            value={rxDose}
                            onChange={(e) => setRxDose(e.target.value)}
                            placeholder="e.g. 5mg"
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-slate-600 mb-1">Scheduled time</label>
                          <input
                            type="text"
                            value={rxTime}
                            onChange={(e) => setRxTime(e.target.value)}
                            placeholder="9:00 AM"
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-600 mb-1">Pill count</label>
                          <input
                            type="number"
                            min={1}
                            value={rxPills}
                            onChange={(e) => setRxPills(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition"
                      >
                        Send to patient
                      </button>
                    </form>
                  )}

                  {drTab === "scan" && (
                    <div className="space-y-4 max-w-md">
                      <div>
                        <h2 className="text-lg font-semibold text-slate-900">Scan Rx Label (OCR)</h2>
                        <p className="text-xs text-slate-500">
                          Upload a clear photo of a pill bottle label to auto-fill the prescription form
                        </p>
                      </div>
                      <label className="block border-2 border-dashed border-slate-300 rounded-xl p-6 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50/30 transition">
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={handleScanImage}
                          className="hidden"
                        />
                        <div className="text-sm font-medium text-slate-700">
                          {scanning ? "Reading label..." : "Tap to upload or take photo"}
                        </div>
                        <div className="text-xs text-slate-400 mt-1">
                          Runs locally in your browser with Tesseract.js
                        </div>
                      </label>
                      {scanText && (
                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 whitespace-pre-wrap">
                          <div className="font-semibold text-slate-500 mb-1">Extracted text:</div>
                          {scanText}
                        </div>
                      )}
                    </div>
                  )}

                  {drTab === "insights" && (
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900">28-Day Dose Heatmap</h2>
                      <p className="text-xs text-slate-500 mb-4">Daily medication adherence consistency</p>
                      <div className="grid grid-cols-7 gap-1.5 max-w-xs mb-6">
                        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                          <div key={i} className="text-center text-[10px] text-slate-400 font-medium">
                            {d}
                          </div>
                        ))}
                        {HEATMAP_DATA.map((val, i) => (
                          <div
                            key={i}
                            title={val === 0 ? "No doses due" : `${Math.round(val * 100)}% taken`}
                            className={`aspect-square rounded ${
                              val >= 1
                                ? "bg-green-500"
                                : val >= 0.8
                                ? "bg-lime-400"
                                : val >= 0.5
                                ? "bg-amber-400"
                                : val > 0
                                ? "bg-red-400"
                                : "bg-slate-200"
                            }`}
                          />
                        ))}
                      </div>
                      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                        <strong>Clinical observation:</strong> Afternoon Lisinopril doses are the lowest
                        adherence (76%). Consider moving the reminder 30 minutes earlier.
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
