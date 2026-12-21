import { useState, useEffect, useRef, useCallback, memo } from "react";
const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

// Memoized child button: ONLY re-renders when its props (onSubmit, isSubmitting) change
const SubmitNoteButton = memo(function SubmitNoteButton({ onSubmit, isSubmitting }) {
  const buttonRenderCount = useRef(0);
  buttonRenderCount.current += 1;

  console.log(`%c[Child Button] Rendered #${buttonRenderCount.current}`, "color: #16a34a; font-weight: bold;");

  return (
    <button onClick={onSubmit} style={{ marginLeft: "8px", padding: "6px 12px" }}>
      {isSubmitting ? "Syncing Services..." : `Save & Log Audit (Button Renders: ${buttonRenderCount.current})`}
    </button>
  );
});

const fetchWithRetry = async (url, options = {}, retries = 10, delay = 5000) => {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, options);
      // Retry on Render cold start / gateway errors (502, 503, 504)
      if (!response.ok) {
        if ([502, 503, 504].includes(response.status) && i < retries - 1) {
          throw new Error(`Server waking up (${response.status})`);
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (err) {
      if (i === retries - 1) throw err;
      await new Promise((res) => setTimeout(res, delay));
    }
  }
};
export default function App() {
  const [notes, setNotes] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const parentRenderCount = useRef(0);
  parentRenderCount.current += 1;
  const inputRef = useRef(null);
  const abortControllerRef = useRef(null);
  const latestRequestIdRef = useRef(0);

// Load initial data from both microservices via the API Gateway
useEffect(() => {
   Promise.all([
    fetchWithRetry(`${API_BASE}/api/notes`),
    fetchWithRetry(`${API_BASE}/api/audit`),
  ])
    .then(async ([notesRes, auditRes]) => {
      if (!notesRes.ok) throw new Error(`Notes API error: ${notesRes.status}`);
      if (!auditRes.ok) throw new Error(`Audit API error: ${auditRes.status}`);

      const [notesData, auditData] = await Promise.all([
        notesRes.json(),
        auditRes.json(),
      ]);

      setNotes(notesData);
      setAuditLogs(auditData);
    })
    .catch((err) => console.error("Initial microservice fetch failed:", err));
}, []);



  // 2. useCallback keeps a stable handler across re-renders
  const handleCreateNote = useCallback(async () => {
    const text = inputRef.current?.value.trim();
    if (!text) {
      inputRef.current?.focus();
      return;
    }
// Cancel any in-flight microservice batch before starting a new one
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    // Increment request ID to ignore stale responses
    const requestId = ++latestRequestIdRef.current;
    console.log(`%c[useRef] Starting Request #${requestId} for "${text}"`, "color: #2563eb;");

    setIsSubmitting(true);
     try {
      // Call NotesService and AuditService in parallel through ApiGateway
      const [notesRes, auditRes] = await Promise.all([
        fetch(`${API_BASE}/api/notes`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(text),
          signal: controller.signal,
        }),
        fetch(`${API_BASE}/api/audit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(`Created note: "${text}"`),
          signal: controller.signal,
        }),
      ]);

      // Only apply state updates if this is still the latest request
      if (requestId === latestRequestIdRef.current && notesRes.ok && auditRes.ok) {
        const [updatedNotes, updatedLogs] = await Promise.all([
          notesRes.json(),
          auditRes.json(),
        ]);

        setNotes(updatedNotes);
        setAuditLogs(updatedLogs);
        inputRef.current.value = "";
        inputRef.current.focus();
      }
    } catch (err) {
      if (err.name === "AbortError") {
        console.warn(`[useRef AbortController] Canceled stale Request #${requestId}`);
      } else {
        console.error("Microservice error:", err);
      }
    } finally {
      if (requestId === latestRequestIdRef.current) {
        setIsSubmitting(false);
      }
    }
  }, []);

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif" }}>
      <h2>.NET Microservices + React Hooks Demo</h2>
      <p style={{ color: "#14e230" }}>
        <strong>Parent App Renders:</strong> {parentRenderCount.current} |{" "}
        <strong>Total Requests Sent (useRef):</strong> {latestRequestIdRef.current}
      </p>

      <div>
        <input ref={inputRef} placeholder="Type a note..." style={{ padding: "6px", width: "220px" }} />
        <SubmitNoteButton onSubmit={handleCreateNote} isSubmitting={isSubmitting} />
      </div>

      <div style={{ display: "flex", gap: "3rem", marginTop: "1.5rem" }}>
        <div>
          <h3>Notes Service (Port 5001)</h3>
          <ul>
            {notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>

        <div>
          <h3>Audit Service (Port 5002)</h3>
          <ul>
            {auditLogs.map((log, i) => (
              <li key={i}>{log}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}