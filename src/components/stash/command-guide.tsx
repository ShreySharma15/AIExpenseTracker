"use client";
import { useState } from "react";
import { telegramCommands, telegramExamples } from "@/domain/command-guide";
export function CommandGuide() {
  const [query, setQuery] = useState("");
  const q = query.toLocaleLowerCase("en-IN");
  return (
    <div className="stack">
      <label>
        Search commands and examples
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. split, note, repayment"
        />
      </label>
      <div className="command-list">
        {telegramCommands
          .filter((c) =>
            (c.command + " " + c.purpose + " " + c.example)
              .toLowerCase()
              .includes(q),
          )
          .map((c) => (
            <article key={c.command}>
              <h3>
                <code>{c.command}</code>
              </h3>
              <p>{c.purpose}</p>
              <code>{c.example}</code>
            </article>
          ))}
      </div>
      {telegramExamples.map((section) => {
        const lines = section.lines.filter((l) =>
          (section.title + " " + l).toLocaleLowerCase("en-IN").includes(q),
        );
        return lines.length ? (
          <section key={section.title}>
            <h3>{section.title}</h3>
            <ul className="example-list">
              {lines.map((line) => (
                <li key={line}>
                  <code>{line}</code>
                </li>
              ))}
            </ul>
          </section>
        ) : null;
      })}
    </div>
  );
}
