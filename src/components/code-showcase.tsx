"use client";

import { useState } from "react";
import { DICT, type Locale } from "@/lib/i18n";

type TabId = "sql" | "config" | "routes";

export function CodeShowcase({ locale }: { locale: Locale }) {
  const [tab, setTab] = useState<TabId>("sql");
  const tabs = DICT[locale].code.tabs;

  return (
    <div className="code-shell" id="code-panel">
      <div className="code-tabs" role="tablist">
        {(["sql", "config", "routes"] as TabId[]).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`code-tab${tab === id ? " on" : ""}`}
            data-tab={id}
            onClick={() => setTab(id)}
          >
            {tabs[id]}
          </button>
        ))}
      </div>

      {tab === "sql" && (
        <pre className="code">
          <span className="c">-- db/migrations/0001_init.sql (auto-run by CI on deploy)</span>
          {"\n"}
          <span className="k">create table if not exists</span> public.users ({"\n"}
          {"  "}id uuid <span className="k">primary key default</span> gen_random_uuid(),{"\n"}
          {"  "}email text <span className="k">unique not null</span>,{"\n"}
          {"  "}display_name text,{"\n"}
          {"  "}created_at timestamptz <span className="k">not null default</span> now(){"\n"}
          );{"\n\n"}
          <span className="k">alter table</span> public.users{" "}
          <span className="k">enable row level security</span>;{"\n"}
          <span className="k">alter table</span> public.credentials{" "}
          <span className="k">enable row level security</span>;{"\n"}
          <span className="k">alter table</span> public.messages{" "}
          <span className="k">enable row level security</span>;{"\n\n"}
          <span className="c">-- Retained messages policy: authors can only edit their own</span>
          {"\n"}
          <span className="k">drop policy if exists</span> messages_update{" "}
          <span className="k">on</span> public.messages;{"\n"}
          <span className="k">create policy</span> messages_update <span className="k">on</span>{" "}
          public.messages{"\n"}
          <span className="k">for update to</span> <span className="s">&quot;authenticated&quot;</span>
          {"\n"}
          <span className="k">using</span> (author_id = <span className="d">auth.uid()</span>)
          {"\n"}
          <span className="k">with check</span> (author_id = <span className="d">auth.uid()</span>
          );
        </pre>
      )}

      {tab === "config" && (
        <pre className="code">
          <span className="c">{"// edgeone.json - Declare PostgreSQL migrations directory"}</span>
          {"\n"}
          {"{"}
          {"\n"}
          {"  "}
          <span className="k">&quot;integrations&quot;</span>: {"{"}
          {"\n"}
          {"    "}
          <span className="k">&quot;postgres&quot;</span>: {"{"}
          {"\n"}
          {"      "}
          <span className="k">&quot;migrations&quot;</span>:{" "}
          <span className="s">&quot;db/migrations&quot;</span>
          {"\n"}
          {"    "}
          {"}"}
          {"\n"}
          {"  "}
          {"}"}
          {"\n"}
          {"}"}
          {"\n\n"}
          <span className="c">
            {"// After build, CI runs db/migrations/*.sql in ascending order:\n// 1. Creates users / credentials / messages tables\n// 2. Enables RLS with authenticated grants & policies\n// 3. Strictly idempotent across repeated deployments"}
          </span>
        </pre>
      )}

      {tab === "routes" && (
        <pre className="code">
          <span className="c">{"// src/app/api/ - Next.js App Router API routes"}</span>
          {"\n\n"}
          <span className="d">POST</span> /api/auth{"      "}
          <span className="c"># Auto sign-up or sign-in</span>
          {"\n"}
          <span className="d">GET</span>
          {"  "}/api/auth{"      "}
          <span className="c"># Verify JWT session (pk_ + RLS)</span>
          {"\n\n"}
          <span className="c">{"// Retained endpoints"}</span>
          {"\n"}
          <span className="k">POST</span> /api/register{"  "}
          <span className="c"># Standalone register</span>
          {"\n"}
          <span className="k">POST</span> /api/login{"     "}
          <span className="c"># Standalone login</span>
          {"\n"}
          <span className="k">GET / POST / PATCH / DELETE</span> /api/messages{"\n"}
          {"                    "}
          <span className="c"># RLS-protected guestbook CRUD API</span>
        </pre>
      )}
    </div>
  );
}
