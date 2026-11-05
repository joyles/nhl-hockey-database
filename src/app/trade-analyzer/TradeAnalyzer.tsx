"use client";

import { useMemo, useState, useTransition } from "react";
import { analyzeTrade, getPlayerScore } from "./actions";

interface PlayerOption {
  id: number;
  name: string;
  position: string;
  team: string | null;
}

interface ScoredPlayer extends PlayerOption {
  score: number;
}

interface TradeResult {
  sideA: { label: string; players: ScoredPlayer[]; totalScore: number };
  sideB: { label: string; players: ScoredPlayer[]; totalScore: number };
  verdict: string;
}

function PlayerPicker({
  label,
  players,
  excludeIds,
  onAdd,
}: {
  label: string;
  players: PlayerOption[];
  excludeIds: Set<number>;
  onAdd: (player: PlayerOption) => void;
}) {
  const [query, setQuery] = useState("");

  const matches = useMemo(() => {
    if (query.trim().length < 2) return [];
    const q = query.toLowerCase();
    return players
      .filter((p) => !excludeIds.has(p.id) && p.name.toLowerCase().includes(q))
      .slice(0, 8);
  }, [query, players, excludeIds]);

  return (
    <div className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={`Add a player to "${label}"...`}
        className="w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-sm text-neutral-100"
      />
      {matches.length > 0 && (
        <ul className="absolute z-10 mt-1 w-full rounded border border-neutral-700 bg-neutral-900 shadow-lg">
          {matches.map((p) => (
            <li key={p.id}>
              <button
                onClick={() => {
                  onAdd(p);
                  setQuery("");
                }}
                className="block w-full px-3 py-1.5 text-left text-sm text-neutral-200 hover:bg-neutral-800"
              >
                {p.name} <span className="text-neutral-500">{p.position} - {p.team ?? "FA"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SideColumn({
  label,
  players,
  allPlayers,
  otherSideIds,
  onChange,
}: {
  label: string;
  players: ScoredPlayer[];
  allPlayers: PlayerOption[];
  otherSideIds: Set<number>;
  onChange: (players: ScoredPlayer[]) => void;
}) {
  const [, startTransition] = useTransition();
  const ids = new Set([...players.map((p) => p.id), ...otherSideIds]);

  function addPlayer(p: PlayerOption) {
    startTransition(async () => {
      const scored = await getPlayerScore(p.id);
      onChange([...players, scored]);
    });
  }

  function removePlayer(id: number) {
    onChange(players.filter((p) => p.id !== id));
  }

  const total = players.reduce((sum, p) => sum + p.score, 0);

  return (
    <div className="flex flex-1 flex-col gap-3">
      <h2 className="text-lg font-semibold">{label}</h2>
      <PlayerPicker label={label} players={allPlayers} excludeIds={ids} onAdd={addPlayer} />
      <ul className="flex flex-col divide-y divide-neutral-800">
        {players.map((p) => (
          <li key={p.id} className="flex items-center justify-between py-2 text-sm">
            <span>
              {p.name} <span className="text-neutral-500">{p.position} - {p.team ?? "FA"}</span>
            </span>
            <span className="flex items-center gap-3">
              <span className="text-neutral-400">{p.score.toFixed(1)} pts</span>
              <button
                onClick={() => removePlayer(p.id)}
                className="text-neutral-500 hover:text-red-400"
                aria-label={`Remove ${p.name}`}
              >
                &times;
              </button>
            </span>
          </li>
        ))}
      </ul>
      {players.length > 0 && (
        <p className="text-sm font-medium text-neutral-300">Total: {total.toFixed(1)} pts</p>
      )}
    </div>
  );
}

export function TradeAnalyzer({ players }: { players: PlayerOption[] }) {
  const [sideA, setSideA] = useState<ScoredPlayer[]>([]);
  const [sideB, setSideB] = useState<ScoredPlayer[]>([]);
  const [result, setResult] = useState<TradeResult | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onAnalyze() {
    setError(null);
    startTransition(async () => {
      try {
        const res = await analyzeTrade(
          sideA.map((p) => p.id),
          sideB.map((p) => p.id)
        );
        setResult(res);
      } catch {
        setError("Couldn't analyze that trade - try again in a bit.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Trade Analyzer</h1>
      <p className="text-sm text-neutral-400">
        Pick players for each side of a fantasy trade. Scores are a points-league estimate from
        this season&apos;s stats; the verdict weighs more than just the number.
      </p>

      <div className="flex flex-col gap-6 sm:flex-row">
        <SideColumn
          label="Giving"
          players={sideA}
          allPlayers={players}
          otherSideIds={new Set(sideB.map((p) => p.id))}
          onChange={setSideA}
        />
        <SideColumn
          label="Getting"
          players={sideB}
          allPlayers={players}
          otherSideIds={new Set(sideA.map((p) => p.id))}
          onChange={setSideB}
        />
      </div>

      <button
        onClick={onAnalyze}
        disabled={sideA.length === 0 || sideB.length === 0 || isPending}
        className="self-start rounded bg-blue-600 px-4 py-2 font-medium hover:bg-blue-500 disabled:opacity-50"
      >
        {isPending ? "Analyzing..." : "Analyze Trade"}
      </button>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {result && (
        <section className="rounded border border-neutral-800 p-4">
          <h2 className="mb-2 text-lg font-semibold">Verdict</h2>
          <p className="text-sm leading-relaxed text-neutral-200">{result.verdict}</p>
          <p className="mt-3 text-xs text-neutral-500">
            Giving: {result.sideA.totalScore.toFixed(1)} pts &middot; Getting:{" "}
            {result.sideB.totalScore.toFixed(1)} pts
          </p>
        </section>
      )}
    </div>
  );
}
