import React, { useEffect, useMemo, useRef, useState } from "react";
import "./incubator.css";

// ---- Locked test catalogue ----
const TEST_LIBRARY = {
  Cholesterol: 300,
  Glucose: 420,
  Calcium: 60,
  Zinc: 60,
};

const STATUS = {
  IDLE: "idle",
  RUNNING: "running",
  DONE: "done",
  PAUSED: "paused",
};

// Format time mm:ss
const fmt = (s) => {
  const m = Math.floor(s / 60)
    .toString()
    .padStart(2, "0");
  const ss = Math.floor(s % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${ss}`;
};

const LS_KEY = "incubator-grid-v2-locked";

const Beep = () => (
  <audio id="beep-audio">
    <source
      src="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABYAZGF0YQwAAAABAQEBAQEBAQEBAQ=="
      type="audio/wav"
    />
  </audio>
);

const makeEmptySlot = (id) => ({
  id,
  testName: null,
  durationSec: 0,
  remainingSec: 0,
  status: STATUS.IDLE,
  patientId: undefined,
  startedAt: undefined,
});

const loadState = () => {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const saveState = (state) => {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {}
};

const useInterval = (cb, delay) => {
  const saved = useRef(cb);
  useEffect(() => {
    saved.current = cb;
  }, [cb]);
  useEffect(() => {
    if (delay === null) return;
    const id = setInterval(() => saved.current(), delay);
    return () => clearInterval(id);
  }, [delay]);
};

const idForIndex = (i) => `S${i}`;

export default function IncubatorGrid() {
  const loaded = useMemo(() => loadState(), []);

  const [rows, setRows] = useState(loaded?.rows ?? 3);
  const [cols, setCols] = useState(loaded?.cols ?? 3);

  const initialSlots = useMemo(() => {
    if (loaded?.slots) return loaded.slots;
    const obj = {};
    const total = (loaded?.rows ?? rows) * (loaded?.cols ?? cols);
    for (let i = 1; i <= total; i++)
      obj[idForIndex(i)] = makeEmptySlot(idForIndex(i));
    return obj;
  }, []);

  const [slots, setSlots] = useState(initialSlots);
  const [queue, setQueue] = useState([]);
  const [assignForSlot, setAssignForSlot] = useState(null);

  useEffect(() => saveState({ rows, cols, slots }), [rows, cols, slots]);

  useEffect(() => {
    setSlots((prev) => {
      const total = rows * cols;
      const next = {};
      for (let i = 1; i <= total; i++) {
        const id = idForIndex(i);
        next[id] = prev[id] ?? makeEmptySlot(id);
      }
      return next;
    });
  }, [rows, cols]);

  useInterval(() => {
    setSlots((prev) => {
      const next = { ...prev };
      let changed = false;
      Object.values(next).forEach((s) => {
        if (s.status === STATUS.RUNNING && s.remainingSec > 0) {
          s.remainingSec -= 1;
          changed = true;
          if (s.remainingSec <= 0) {
            s.status = STATUS.DONE;
            s.remainingSec = 0;
          }
        }
      });
      return changed ? { ...next } : prev;
    });
  }, 1000);

  useEffect(() => {
    const doneSlots = Object.values(slots).filter(
      (s) => s.status === STATUS.DONE && s.startedAt
    );
    if (doneSlots.length) {
      const audio = document.getElementById("beep-audio");
      audio?.play?.();
    }
  }, [slots]);

  const clearSlot = (id) =>
    setSlots((s) => ({ ...s, [id]: makeEmptySlot(id) }));
  const pauseSlot = (id) =>
    setSlots((s) => ({ ...s, [id]: { ...s[id], status: STATUS.PAUSED } }));
  const resumeSlot = (id) =>
    setSlots((s) => ({ ...s, [id]: { ...s[id], status: STATUS.RUNNING } }));

  const startAssignment = (id, a) => {
    setSlots((prev) => ({
      ...prev,
      [id]: {
        id,
        testName: a.testName,
        durationSec: a.durationSec,
        remainingSec: a.durationSec,
        status: STATUS.RUNNING,
        patientId: a.patientId,
        startedAt: Date.now(),
      },
    }));
    setAssignForSlot(null);
  };

  const addToQueue = (a) => setQueue((q) => [...q, a]);
  const popQueue = () => setQueue((q) => q.slice(1));

  const nextFreeSlotId = () => {
    const total = rows * cols;
    for (let i = 1; i <= total; i++) {
      const id = idForIndex(i);
      if (!slots[id] || slots[id].status === STATUS.IDLE) return id;
    }
    return null;
  };

  const suggestion = useMemo(() => {
    if (!queue.length) return null;
    const nextSlot = nextFreeSlotId();
    if (!nextSlot) return null;
    return { slotId: nextSlot, assignment: queue[0] };
  }, [queue, slots, rows, cols]);

  const statusStyle = (s) => {
    if (s.status === STATUS.DONE)
      return "bg-green-200 border-green-500 animate-pulse";
    if (s.status === STATUS.RUNNING) {
      const low = s.durationSec > 0 && s.remainingSec / s.durationSec <= 0.2;
      return low
        ? "bg-amber-100 border-amber-400"
        : "bg-blue-50 border-blue-300";
    }
    if (s.status === STATUS.PAUSED) return "bg-slate-100 border-slate-400";
    return "bg-white border-slate-200";
  };

  const handleQuickAssign = (slotId, testName) => {
    const durationSec = TEST_LIBRARY[testName];
    startAssignment(slotId, { testName, durationSec });
  };

  const totalSlots = rows * cols;
  const slotIdsInOrder = Array.from({ length: totalSlots }, (_, idx) =>
    idForIndex(idx + 1)
  );

  return (
    <div className="min-h-screen w-full bg-slate-50 p-4 md:p-8">
      <Beep />
      <header className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Incubator Grid Timers</h1>
          <p className="text-slate-600">
            Dynamic Slots • Row-major numbering • Locked Test Catalogue
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-2xl border bg-white px-3 py-2 text-sm">
            <span>Rows</span>
            <input
              type="number"
              className="w-16 rounded-lg border px-2 py-1"
              min={1}
              max={10}
              value={rows}
              onChange={(e) =>
                setRows(
                  Math.max(1, Math.min(10, parseInt(e.target.value || "1", 10)))
                )
              }
            />
            <span>Cols</span>
            <input
              type="number"
              className="w-16 rounded-lg border px-2 py-1"
              min={1}
              max={10}
              value={cols}
              onChange={(e) =>
                setCols(
                  Math.max(1, Math.min(10, parseInt(e.target.value || "1", 10)))
                )
              }
            />
          </div>
          <button
            className="rounded-2xl border px-3 py-2 text-sm hover:bg-white"
            onClick={() => {
              if (
                !window.confirm(
                  "Reset all slots? This will clear running timers."
                )
              )
                return;

              const cleared = {};
              for (let i = 1; i <= rows * cols; i++)
                cleared[idForIndex(i)] = makeEmptySlot(idForIndex(i));
              setSlots(cleared);
              setQueue([]);
            }}>
            Reset All
          </button>
          <button
            className="rounded-2xl border px-3 py-2 text-sm hover:bg-white"
            onClick={() => {
              setQueue([
                {
                  testName: "Cholesterol",
                  durationSec: TEST_LIBRARY["Cholesterol"],
                  patientId: "P-001",
                },
                {
                  testName: "Glucose",
                  durationSec: TEST_LIBRARY["Glucose"],
                  patientId: "P-002",
                },
                {
                  testName: "Calcium",
                  durationSec: TEST_LIBRARY["Calcium"],
                  patientId: "P-003",
                },
                {
                  testName: "Zinc",
                  durationSec: TEST_LIBRARY["Zinc"],
                  patientId: "P-004",
                },
              ]);
            }}>
            Load Demo Queue
          </button>
        </div>
      </header>

      {/* Queue + Catalogue */}
      <section className="mb-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border bg-white p-4">
          <h2 className="mb-2 text-lg font-semibold">Next Action</h2>
          {suggestion ? (
            <div className="rounded-xl border p-3">
              <p className="text-sm text-slate-700">
                Place{" "}
                <span className="font-semibold">
                  {suggestion.assignment.testName}
                </span>
                {suggestion.assignment.patientId ? (
                  <>
                    {" "}
                    for{" "}
                    <span className="font-mono">
                      {suggestion.assignment.patientId}
                    </span>
                  </>
                ) : null}{" "}
                in <span className="font-semibold">{suggestion.slotId}</span>{" "}
                and incubate for {fmt(suggestion.assignment.durationSec)}.
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  className="rounded-xl border px-3 py-1 text-sm"
                  onClick={() => {
                    startAssignment(suggestion.slotId, suggestion.assignment);
                    popQueue();
                  }}>
                  Assign & Start
                </button>
                <button
                  className="rounded-xl border px-3 py-1 text-sm"
                  onClick={popQueue}>
                  Skip in Queue
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-600">
              No pending queue or no free slot right now.
            </p>
          )}
        </div>

        <div className="rounded-2xl border bg-white p-4">
          <h2 className="mb-2 text-lg font-semibold">Add to Queue</h2>
          <QueueForm onAdd={addToQueue} />
        </div>

        <div className="rounded-2xl border bg-white p-4">
          <h2 className="mb-2 text-lg font-semibold">Locked Test Catalogue</h2>
          <ul className="text-sm text-slate-700 list-disc pl-5 space-y-1">
            <li>Cholesterol — {fmt(TEST_LIBRARY["Cholesterol"])}</li>
            <li>Glucose — {fmt(TEST_LIBRARY["Glucose"])}</li>
            <li>Calcium — {fmt(TEST_LIBRARY["Calcium"])}</li>
            <li>Zinc — {fmt(TEST_LIBRARY["Zinc"])}</li>
          </ul>
        </div>
      </section>

      {/* Grid */}
      <section
        className="grid gap-4"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {slotIdsInOrder.map((id, idx) => {
          const s = slots[id] ?? makeEmptySlot(id);
          const slotNumber = idx + 1;
          return (
            <div
              key={id}
              className={`rounded-2xl border p-4 shadow-sm transition ${statusStyle(
                s
              )}`}>
              <div className="mb-2 flex items-center justify-between">
                <div className="text-xs font-semibold tracking-wide text-slate-600">
                  Slot {slotNumber}
                </div>
                {s.status === STATUS.DONE && (
                  <span className="rounded-lg border border-green-600 px-2 py-0.5 text-xs font-semibold text-green-700">
                    DONE
                  </span>
                )}
                {s.status === STATUS.RUNNING && (
                  <span className="rounded-lg border border-blue-600 px-2 py-0.5 text-xs font-semibold text-blue-700">
                    RUNNING
                  </span>
                )}
                {s.status === STATUS.PAUSED && (
                  <span className="rounded-lg border border-slate-600 px-2 py-0.5 text-xs font-semibold text-slate-700">
                    PAUSED
                  </span>
                )}
              </div>
              <div className="mb-3">
                <div className="text-lg font-bold leading-tight">
                  {s.testName ?? (
                    <span className="text-slate-400">Unassigned</span>
                  )}
                </div>
                {s.patientId && (
                  <div className="text-xs text-slate-500">
                    Patient: <span className="font-mono">{s.patientId}</span>
                  </div>
                )}
                <div className="text-sm text-slate-600">
                  {s.status === STATUS.IDLE && <>—</>}
                  {s.status !== STATUS.IDLE && (
                    <>
                      Remaining:{" "}
                      <span className="font-mono">{fmt(s.remainingSec)}</span>
                      <span className="mx-2 text-slate-400">|</span>
                      Total:{" "}
                      <span className="font-mono">{fmt(s.durationSec)}</span>
                    </>
                  )}
                </div>
              </div>
              {s.status === STATUS.IDLE ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    {Object.keys(TEST_LIBRARY).map((name) => (
                      <button
                        key={name}
                        className="rounded-xl border px-3 py-2 text-sm hover:bg-white"
                        onClick={() => handleQuickAssign(id, name)}>
                        Quick: {name}
                      </button>
                    ))}
                  </div>
                  <button
                    className="w-full rounded-xl border px-3 py-2 text-sm"
                    onClick={() => setAssignForSlot(id)}>
                    Assign Custom/Test + Patient
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {s.status === STATUS.RUNNING ? (
                    <button
                      className="rounded-xl border px-3 py-2 text-sm"
                      onClick={() => pauseSlot(id)}>
                      Pause
                    </button>
                  ) : (
                    <button
                      className="rounded-xl border px-3 py-2 text-sm"
                      onClick={() => resumeSlot(id)}>
                      Resume
                    </button>
                  )}
                  <button
                    className="rounded-xl border px-3 py-2 text-sm"
                    onClick={() => clearSlot(id)}>
                    Clear
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {assignForSlot && (
        <AssignModal
          slotId={assignForSlot}
          onClose={() => setAssignForSlot(null)}
          onSubmit={(a) => startAssignment(assignForSlot, a)}
        />
      )}
    </div>
  );
}

function QueueForm({ onAdd }) {
  const [name, setName] = useState(Object.keys(TEST_LIBRARY)[0] ?? "");
  const [min, setMin] = useState(0);
  const [sec, setSec] = useState(0);
  const [pid, setPid] = useState("");

  const useCustom = !(name in TEST_LIBRARY);
  const duration = useCustom ? min * 60 + sec : TEST_LIBRARY[name];

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <select
          className="rounded-lg border px-2 py-1 text-sm"
          value={name}
          onChange={(e) => setName(e.target.value)}>
          {Object.keys(TEST_LIBRARY).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
          <option value="__custom">Custom…</option>
        </select>
        <input
          className="rounded-lg border px-2 py-1 text-sm"
          placeholder="Patient ID (optional)"
          value={pid}
          onChange={(e) => setPid(e.target.value)}
        />
      </div>
      {name === "__custom" && (
        <div className="grid grid-cols-2 gap-2">
          <input
            className="rounded-lg border px-2 py-1 text-sm"
            placeholder="Custom name"
            onChange={(e) => setName(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              className="rounded-lg border px-2 py-1 text-sm"
              type="number"
              min={0}
              placeholder="min"
              value={min}
              onChange={(e) => setMin(parseInt(e.target.value || "0", 10))}
            />
            <input
              className="rounded-lg border px-2 py-1 text-sm"
              type="number"
              min={0}
              placeholder="sec"
              value={sec}
              onChange={(e) => setSec(parseInt(e.target.value || "0", 10))}
            />
          </div>
        </div>
      )}
      <button
        className="w-full rounded-xl border px-3 py-2 text-sm"
        onClick={() => {
          if (!name) return alert("Pick or enter a test name");
          if (duration <= 0) return alert("Duration must be > 0");
          onAdd({
            testName: name,
            durationSec: duration,
            patientId: pid || undefined,
          });
          setPid("");
          setName(Object.keys(TEST_LIBRARY)[0] ?? "");
          setMin(0);
          setSec(0);
        }}>
        Add to Queue ({fmt(duration)})
      </button>
    </div>
  );
}

function AssignModal({ slotId, onClose, onSubmit }) {
  const [name, setName] = useState(Object.keys(TEST_LIBRARY)[0] ?? "");
  const [min, setMin] = useState(0);
  const [sec, setSec] = useState(0);
  const [pid, setPid] = useState("");

  const useCustom = !(name in TEST_LIBRARY);
  const duration = useCustom ? min * 60 + sec : TEST_LIBRARY[name];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h3 className="mb-4 text-lg font-semibold">Assign Slot {slotId}</h3>
        <div className="space-y-3">
          <select
            className="w-full rounded-lg border px-2 py-1 text-sm"
            value={name}
            onChange={(e) => setName(e.target.value)}>
            {Object.keys(TEST_LIBRARY).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
            <option value="__custom">Custom…</option>
          </select>
          {name === "__custom" && (
            <div className="grid grid-cols-2 gap-2">
              <input
                className="rounded-lg border px-2 py-1 text-sm"
                placeholder="Custom name"
                onChange={(e) => setName(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  className="rounded-lg border px-2 py-1 text-sm"
                  type="number"
                  min={0}
                  placeholder="min"
                  value={min}
                  onChange={(e) => setMin(parseInt(e.target.value || "0", 10))}
                />
                <input
                  className="rounded-lg border px-2 py-1 text-sm"
                  type="number"
                  min={0}
                  placeholder="sec"
                  value={sec}
                  onChange={(e) => setSec(parseInt(e.target.value || "0", 10))}
                />
              </div>
            </div>
          )}
          <input
            className="w-full rounded-lg border px-2 py-1 text-sm"
            placeholder="Patient ID (optional)"
            value={pid}
            onChange={(e) => setPid(e.target.value)}
          />
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button
            className="rounded-xl border px-3 py-2 text-sm"
            onClick={onClose}>
            Cancel
          </button>
          <button
            className="rounded-xl border px-3 py-2 text-sm"
            onClick={() => {
              if (!name) return alert("Pick or enter a test name");
              if (duration <= 0) return alert("Duration must be > 0");
              onSubmit({
                testName: name,
                durationSec: duration,
                patientId: pid || undefined,
              });
            }}>
            Start
          </button>
        </div>
      </div>
    </div>
  );
}
