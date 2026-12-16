import React, { useState, useSyncExternalStore } from "react";

// Only example files are included, as text in both dev and production builds.
const files = import.meta.glob(
  ["./main.jsx", "./room.mjs", "./authority.mjs", "./Inspector.jsx", "./style.css", "../test/room.test.mjs"],
  { query: "?raw", import: "default", eager: true },
);

function ExampleSource() {
  const [file, select] = useState("./authority.mjs");
  return <section id="source">
    <h2>Example source</h2>
    <label>File <select value={file} onChange={event => select(event.target.value)}>
      {Object.keys(files).map(path =>
        <option key={path} value={path}>{path.replace(/^\.\//, "src/").replace(/^\.\.\//, "")}</option>)}
    </select></label>
    <pre tabIndex={0} aria-label="Selected source file"><code>{files[file]}</code></pre>
  </section>;
}

export function Inspector({ room }) {
  const records = useSyncExternalStore(room.subscribeAudit, room.getAudit);
  return <>
    <section id="audit"><h2>Authority audit log</h2>
      <p>Newest first · last 50 hook records in this tab. Refresh clears them.
        Records describe decisions and storage outcomes, not submitted values.</p>
      {!records.length ? <p>No writes yet. Select a palette or try an invalid edit.</p> :
        <div className="audit-scroll"><table>
          <caption>Weaver mutation audit records</caption>
          <thead><tr>{["Phase", "Principal", "Mutation", "Path"].map(title => <th key={title}>{title}</th>)}</tr></thead>
          <tbody>{records.slice().reverse().map(({ phase, principalId, request }, index) =>
            <tr key={index}><td>{phase}</td><td>{principalId}</td><td>{request.mutation}</td>
              <td><code>{request.path}</code></td></tr>)}</tbody>
        </table></div>}
    </section>
    <section id="schema"><h2>Registered config schema</h2>
      <p>Read from Weaver’s registry for <code>/reader</code> in <code>demo</code>.
        The enum supplies the buttons above and Weaver rejects edits outside it.</p>
      <pre tabIndex={0} aria-label="Registered JSON Schema">{JSON.stringify(room.schema, null, 2)}</pre>
    </section>
    <ExampleSource />
  </>;
}
