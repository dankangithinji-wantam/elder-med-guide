"use client";

import { useState } from "react";

type Med = {
  id: number;
  name: string;
  dose: string;
  time: string;
  status: "taken" | "due" | "upcoming";
  note: string;
  pillsLeft: number;
};

const INITIAL_MEDS: Med[] = [
  { id: 1, name: "Metformin", dose: "500mg", time: "8:00 AM", status: "taken", note: "Taken at 8:02 AM", pillsLeft: 62 },
  { id: 2, name: "Lisinopril", dose: "10mg", time: "1:00 PM", status: "due", note: "Due at 1:00 PM · tap to act", pillsLeft: 4 },
  { id: 3, name: "Atorvastatin", dose: "20mg", time: "8:00 AM", status: "taken", note: "Taken at 8:05 AM", pillsLeft: 28 },
  { id: 4, name: "Aspirin", dose: "81mg", time: "8:00 PM", status: "upcoming", note: "Due at 8:00 PM", pillsLeft: 90 },
];

export default function Home() {
  const [meds, setMeds] = useState<Med[]>(INITIAL_MEDS);
  const [alertMed, setAlertMed] = useState<Med | null>(null);
  const [activeTab, setActiveTab] = useState<"home" | "ava" | "calls" | "history">("home");
  const [portalTab, setPortalTab] = useState<"overview" | "alerts">("overview");

  const takenCount = meds.filter((m) => m.status === "taken").length;
  const dueCount = meds.filter((m) => m.status === "due").length;
  const lowSupplyCount = meds.filter((m) => m.pillsLeft <= 7).length;

  function markTaken(id: number) {
    setMeds((prev) =>
      prev.map((m) =>
        m.id === id
          ? { ...m, status: "taken", note: "Taken just now", pillsLeft: Math.max(0, m.pillsLeft - 1) }
          : m
      )
    );
    setAlertMed(null);
  }

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-8 flex items-start justify-center">
      <div className="w-full max-w-5xl flex flex-col lg:flex-row gap-6 items-start justify-center">
        {/* LEFT: ELDER PHONE APP */}
        <div className="w-full max-w-[360px] mx-auto lg:mx-0">
          <div className="min-h-[680px] bg-white rounded-[36px] border border-slate-200 shadow-xl overflow-hidden flex flex-col relative">
            {/* Status bar */}
            <div className="bg-slate-50 px-5 py-2 flex justify-between text-xs text-slate-500">
              <span>9:41</span>
              <span>Elder App</span>
            </div>

            <div className="flex-1 overflow-y-auto pb-20">
              {activeTab === "home" && (
                <>
                  <div className="px-5 pt-4 pb-3 border-b border-slate-100">
                    <p className="text-xs text-slate-500">Good afternoon,</p>
                    <h1 className="text-2xl font-semibold text-slate-900">Margaret</h1>
                    <p className="text-xs text-slate-500 mt-1">
                      Tuesday, June 10 · {takenCount} of {meds.length} doses taken
                    </p>
                  </div>

                  {/* Stat row */}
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

                  {/* Refill warning */}
                  {dueCount > 0 && (
                    <button
                      onClick={() => setAlertMed(meds.find((m) => m.status === "due") || null)}
                      className="mx-4 mb-3 w-[calc(100%-2rem)] text-left bg-amber-50 border border-amber-300 rounded-xl px-3 py-2.5 text-xs text-amber-900 flex items-center justify-between hover:bg-amber-100 transition"
                    >
                      <span>
                        <strong>Lisinopril</strong> — 4 days supply left. Tap to take dose.
                      </span>
                      <span className="font-bold">›</span>
                    </button>
                  )}

                  {/* Medications list */}
                  <p className="px-4 pt-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Today&apos;s medications
                  </p>
                  <div className="px-4 space-y-2">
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
                <div className="p-5">
                  <h2 className="text-xl font-semibold text-slate-900">Ava</h2>
                  <p className="text-xs text-slate-500 mb-4">Your AI companion</p>
                  <div className="bg-slate-100 rounded-2xl p-3.5 text-sm text-slate-700">
                    Hello Margaret! We&apos;ll connect Ava to real AI chat in a future step.
                  </div>
                </div>
              )}

              {activeTab === "calls" && (
                <div className="p-5">
                  <h2 className="text-xl font-semibold text-slate-900">Call Someone</h2>
                  <p className="text-xs text-slate-500 mb-4">Tap a contact to connect</p>
                  <div className="border border-slate-200 rounded-xl p-3 flex justify-between items-center">
                    <div>
                      <div className="text-sm font-medium text-slate-900">Sarah (daughter)</div>
                      <div className="text-xs text-slate-500">Primary caregiver</div>
                    </div>
                    <span className="text-xs bg-green-100 text-green-700 px-3 py-1.5 rounded-full font-medium">
                      Call
                    </span>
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
                        <span>{m.name} {m.dose}</span>
                        <span className="text-xs text-slate-500 capitalize">{m.status}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Bottom Navigation */}
            <nav className="absolute bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around py-2.5 text-xs">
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

            {/* Dose Alert Modal */}
            {alertMed && (
              <div className="absolute inset-0 bg-black/60 flex items-end z-50">
                <div className="w-full bg-white rounded-t-3xl overflow-hidden">
                  <div className="bg-red-700 text-white p-5 text-center">
                    <p className="text-[10px] uppercase tracking-widest opacity-80">Time to take your medicine</p>
                    <h2 className="text-2xl font-semibold mt-1">{alertMed.name}</h2>
                    <p className="text-xs opacity-80 mt-0.5">{alertMed.dose} tablet · Due at {alertMed.time}</p>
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
          <p className="text-center text-xs text-slate-500 mt-2">Elder App · tap Lisinopril to test live sync</p>
        </div>

        {/* RIGHT: CAREGIVER PORTAL */}
        <div className="flex-1 w-full bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-[500px] flex flex-col">
          <div className="flex border-b border-slate-200 bg-slate-50">
            <button
              onClick={() => setPortalTab("overview")}
              className={`px-5 py-3 text-sm font-medium border-b-2 transition ${
                portalTab === "overview"
                  ? "border-blue-600 text-blue-600 bg-white"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              Caregiver Overview
            </button>
            <button
              onClick={() => setPortalTab("alerts")}
              className={`px-5 py-3 text-sm font-medium border-b-2 transition flex items-center gap-2 ${
                portalTab === "alerts"
                  ? "border-blue-600 text-blue-600 bg-white"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              Alerts
              <span className="bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full">
                {dueCount + lowSupplyCount}
              </span>
            </button>
          </div>

          <div className="p-6 flex-1">
            {portalTab === "overview" && (
              <>
                <h2 className="text-lg font-semibold text-slate-900">Today&apos;s overview</h2>
                <p className="text-xs text-slate-500 mb-5">Margaret Wilson · Synced live with Elder App</p>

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
                        med.status === "due" ? "bg-amber-50 border-amber-300" : "bg-white border-slate-200"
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
            )}

            {portalTab === "alerts" && (
              <div className="space-y-3">
                <h2 className="text-lg font-semibold text-slate-900">Active alerts</h2>
                <p className="text-xs text-slate-500 mb-3">Updates automatically as doses are taken</p>

                {dueCount > 0 && (
                  <div className="p-4 rounded-xl border border-red-200 bg-red-50">
                    <div className="text-sm font-semibold text-red-800">Due dose — Lisinopril 10mg</div>
                    <p className="text-xs text-red-700 mt-1">
                      Margaret has not yet confirmed her 1:00 PM dose.
                    </p>
                  </div>
                )}

                {lowSupplyCount > 0 && (
                  <div className="p-4 rounded-xl border border-amber-200 bg-amber-50">
                    <div className="text-sm font-semibold text-amber-900">Refill needed — Lisinopril</div>
                    <p className="text-xs text-amber-800 mt-1">
                      Low pill supply remaining. Please arrange a refill soon.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
