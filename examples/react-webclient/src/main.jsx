import React, { useEffect, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { openRoom } from "./room.mjs";
import { Inspector } from "./Inspector.jsx";
import "./style.css";

function ReadingRoom({ room }) {
  const palette = useSyncExternalStore(room.subscribe, room.getPalette);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Ready · tab-local settings");
  async function edit(value) {
    setBusy(true);
    try {
      if (value) await room.select(value);
      else await room.reset();
      setMessage(value ? `Committed: ${value}` : `Override removed · using ${room.getPalette()}`);
    } catch (error) {
      setMessage(`Edit failed: ${error.message}`);
    } finally {
      setBusy(false);
    }
  }
  return <main>
    <header><span>WEAVER / WEB EXAMPLE</span><h1>Reading room</h1>
      <p>Change one client setting. Watch the page respond.</p></header>
    <nav aria-label="Explore the example">
      <a href="#preview">Preview</a><a href="#audit">Audit log</a>
      <a href="#schema">Config schema</a><a href="#source">Example code</a>
    </nav>
    <article id="preview" data-palette={palette} aria-label="Live reading preview">
      <span>FIELD NOTES &nbsp; / &nbsp; 01</span><h2>The quiet hour</h2>
      <p>By the time the first ferry reached the pier, the bookshop lights were on.
        There was a chair by the window, and no reason to hurry.</p>
    </article>
    <fieldset disabled={busy}><legend>Reading palette</legend>
      {room.schema.properties.palette.enum.map(value =>
        <button key={value} aria-pressed={palette === value} onClick={() => edit(value)}>{value}</button>)}
      <button onClick={() => edit(null)}>Reset to default</button>
      <button onClick={() => edit("ultraviolet")}>Try invalid palette</button>
    </fieldset>
    <p><code>reader.palette</code> → <strong>{palette}</strong></p>
    <p role="status">{message}</p>
    <Inspector room={room} />
    <footer>Browser SDK · governed tab-local storage · refresh to start over</footer>
  </main>;
}

function App() {
  const [room, setRoom] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    let active = true;
    const opening = openRoom();
    opening.then(value => { if (active) setRoom(value); },
      reason => { if (active) setError(reason.message); });
    return () => { active = false; void opening.then(value => value.close(), () => {}); };
  }, []);
  if (error) return <p role="alert">Could not start Weaver: {error}</p>;
  return room ? <ReadingRoom room={room} /> : <p role="status">Opening reading room…</p>;
}

const root = createRoot(document.getElementById("root"));
root.render(<App />);
if (import.meta.hot) import.meta.hot.dispose(() => root.unmount());
