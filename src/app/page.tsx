import { getLiveMatchesWithDetails } from "@/lib/api";

type Pair = {
  home: number;
  away: number;
};

function toNumber(value: unknown): number {
  if (value === null || value === undefined) return 0;

  if (typeof value === "string") {
    return Number(value.replace("%", "").trim()) || 0;
  }

  return Number(value) || 0;
}

function getStat(stats: any[], type: string): Pair {
  const home =
    stats?.[0]?.statistics?.find((item: any) => item.type === type)?.value ?? 0;

  const away =
    stats?.[1]?.statistics?.find((item: any) => item.type === type)?.value ?? 0;

  return {
    home: toNumber(home),
    away: toNumber(away),
  };
}

function total(pair: Pair): number {
  return pair.home + pair.away;
}

function clamp(value: number, min = 0, max = 95): number {
  return Math.min(max, Math.max(min, value));
}

function calculateAnalysis(match: any) {
  const minute = toNumber(match.fixture?.status?.elapsed);
  const homeGoals = toNumber(match.goals?.home);
  const awayGoals = toNumber(match.goals?.away);
  const totalGoals = homeGoals + awayGoals;
  const goalDifference = Math.abs(homeGoals - awayGoals);

  const shots = getStat(match.liveStats, "Total Shots");
  const shotsOnGoal = getStat(match.liveStats, "Shots on Goal");
  const corners = getStat(match.liveStats, "Corner Kicks");
  const yellowCards = getStat(match.liveStats, "Yellow Cards");
  const redCards = getStat(match.liveStats, "Red Cards");
  const possession = getStat(match.liveStats, "Ball Possession");
  const dangerousAttacks = getStat(match.liveStats, "Dangerous Attacks");
  const attacks = getStat(match.liveStats, "Attacks");
  const blockedShots = getStat(match.liveStats, "Blocked Shots");

  const events = Array.isArray(match.events) ? match.events : [];

  const recentEvents = events.filter((event: any) => {
    const eventMinute = toNumber(event.time?.elapsed);
    return eventMinute >= Math.max(0, minute - 10);
  });

  const recentGoals = recentEvents.filter(
    (event: any) => event.type === "Goal"
  ).length;

  const recentCards = recentEvents.filter(
    (event: any) => event.type === "Card"
  ).length;

  const recentSubstitutions = recentEvents.filter(
    (event: any) => event.type === "subst"
  ).length;

  const shotPressure =
    total(shots) * 1.6 +
    total(shotsOnGoal) * 4.5 +
    total(blockedShots) * 1.2;

  const attackPressure =
    total(dangerousAttacks) * 0.55 + total(attacks) * 0.12;

  const closeGameBonus = goalDifference <= 1 ? 8 : 1;
  const lateGameBonus = minute >= 65 ? 9 : minute >= 45 ? 5 : 0;
  const possessionBalance =
    Math.abs(possession.home - possession.away) <= 15 ? 3 : 0;

  const goalChance = clamp(
    18 +
      minute * 0.27 +
      totalGoals * 6 +
      shotPressure +
      attackPressure +
      recentGoals * 4 +
      closeGameBonus +
      lateGameBonus +
      possessionBalance,
    15,
    95
  );

  const cornerChance = clamp(
    18 +
      minute * 0.24 +
      total(corners) * 6.5 +
      total(shots) * 1.2 +
      total(blockedShots) * 2 +
      total(dangerousAttacks) * 0.35,
    15,
    95
  );

  const cardChance = clamp(
    15 +
      minute * 0.22 +
      total(yellowCards) * 11 +
      total(redCards) * 15 +
      recentCards * 10 +
      recentSubstitutions * 1.5 +
      closeGameBonus,
    10,
    95
  );

  const dataPoints =
    total(shots) +
    total(shotsOnGoal) +
    total(corners) +
    total(yellowCards) +
    total(dangerousAttacks);

  const dataQuality =
    dataPoints > 25 ? 100 : dataPoints > 12 ? 80 : dataPoints > 0 ? 60 : 35;

  const score = Math.round(
    goalChance * 0.5 + cornerChance * 0.3 + cardChance * 0.2
  );

  const confidence = Math.round(
    clamp(score * 0.65 + dataQuality * 0.35, 20, 96)
  );

  let status = "BEKLE";
  let statusClass = "bg-slate-700 text-slate-200";
  let recommendation = "Şimdilik maçı takip et.";

  if (goalChance >= 85) {
    status = "GOL ÇOK YAKIN";
    statusClass = "bg-red-600 text-white animate-pulse";
    recommendation = "Gol baskısı yüksek. Canlı verileri dikkatle takip et.";
  } else if (score >= 72) {
    status = "TAKİP ET";
    statusClass = "bg-orange-500 text-white";
    recommendation = "Maç hareketli. Yeni şut ve kornerleri takip et.";
  } else if (score >= 58) {
    status = "ORTA SEVİYE";
    statusClass = "bg-yellow-500 text-black";
    recommendation = "Henüz güçlü bir sinyal yok.";
  }

  return {
    score,
    confidence,
    goalChance: Math.round(goalChance),
    cornerChance: Math.round(cornerChance),
    cardChance: Math.round(cardChance),
    dataQuality,
    status,
    statusClass,
    recommendation,
    shots,
    shotsOnGoal,
    corners,
    yellowCards,
    redCards,
    possession,
    dangerousAttacks,
  };
}

function RadarBar({
  title,
  value,
  className,
}: {
  title: string;
  value: number;
  className: string;
}) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span>{title}</span>
        <b>%{value}</b>
      </div>

      <div className="h-3 overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full ${className}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function StatBox({
  title,
  data,
  suffix = "",
}: {
  title: string;
  data: Pair;
  suffix?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-center">
      <p className="text-xs text-slate-400">{title}</p>
      <b>
        {data.home}
        {suffix} - {data.away}
        {suffix}
      </b>
    </div>
  );
}

export default async function Home() {
  const matches = await getLiveMatchesWithDetails();

  const analysedMatches = matches
    .map((match: any) => ({
      ...match,
      analysis: calculateAnalysis(match),
    }))
    .sort(
      (first: any, second: any) =>
        second.analysis.score - first.analysis.score
    );

  const hotMatches = analysedMatches.filter(
    (match: any) => match.analysis.goalChance >= 80
  );

  return (
    <main className="min-h-screen bg-[#050814] p-4 text-white md:p-8">
      <header className="mb-6">
        <h1 className="text-4xl font-black md:text-5xl">
          ⚽ LiveMatch <span className="text-blue-400">AI PRO</span>
        </h1>

        <p className="mt-2 text-slate-400">
          Canlı istatistiklere dayalı maç analiz paneli
        </p>
      </header>

      <section className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs text-green-400">CANLI MAÇ</p>
          <b className="text-3xl">{analysedMatches.length}</b>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs text-red-400">GOL ALARMI</p>
          <b className="text-3xl">{hotMatches.length}</b>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs text-orange-400">KORNER TAKİP</p>
          <b className="text-3xl">
            {
              analysedMatches.filter(
                (match: any) => match.analysis.cornerChance >= 70
              ).length
            }
          </b>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs text-yellow-400">KART TAKİP</p>
          <b className="text-3xl">
            {
              analysedMatches.filter(
                (match: any) => match.analysis.cardChance >= 70
              ).length
            }
          </b>
        </div>
      </section>

      {analysedMatches.length > 0 && (
        <section className="mb-6 rounded-3xl border border-orange-500/40 bg-orange-950/20 p-5">
          <h2 className="mb-4 text-xl font-bold">
            🔥 En Sıcak Maçlar
          </h2>

          <div className="grid gap-3 md:grid-cols-3">
            {analysedMatches.slice(0, 3).map((match: any, index: number) => (
              <div
                key={match.fixture.id}
                className="rounded-2xl border border-slate-700 bg-slate-950 p-4"
              >
                <p className="text-xs text-slate-400">#{index + 1}</p>
                <b className="block">
                  {match.teams.home.name} - {match.teams.away.name}
                </b>
                <p className="mt-2 text-red-400">
                  Gol %{match.analysis.goalChance}
                </p>
                <p className="text-green-400">
                  AI Score {match.analysis.score}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {analysedMatches.length === 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          Şu anda canlı maç bulunamadı.
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {analysedMatches.map((match: any) => {
          const analysis = match.analysis;

          return (
            <article
              key={match.fixture.id}
              className={`rounded-3xl border p-5 ${
                analysis.goalChance >= 85
                  ? "border-red-500 bg-red-950/30 shadow-[0_0_30px_rgba(239,68,68,.20)]"
                  : "border-slate-800 bg-slate-900"
              }`}
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="text-sm text-blue-400">
                  🏆 {match.league.name}
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${analysis.statusClass}`}
                >
                  {analysis.status}
                </span>
              </div>

              <div className="grid grid-cols-3 items-center gap-3 text-center">
                <div>
                  <img
                    src={match.teams.home.logo}
                    alt={match.teams.home.name}
                    className="mx-auto h-16 w-16 object-contain"
                  />
                  <b className="text-sm">{match.teams.home.name}</b>
                </div>

                <div className="rounded-2xl border border-slate-700 bg-slate-950 p-4">
                  <div className="text-4xl font-bold">
                    {match.goals.home ?? 0} - {match.goals.away ?? 0}
                  </div>

                  <div className="text-2xl text-green-400">
                    {match.fixture.status.elapsed ?? 0}&apos;
                  </div>

                  <div className="text-xs text-slate-500">
                    {match.fixture.status.long}
                  </div>
                </div>

                <div>
                  <img
                    src={match.teams.away.logo}
                    alt={match.teams.away.name}
                    className="mx-auto h-16 w-16 object-contain"
                  />
                  <b className="text-sm">{match.teams.away.name}</b>
                </div>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-[145px_1fr]">
                <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 text-center">
                  <p className="text-xs text-slate-400">AI SCORE</p>
                  <div className="text-5xl font-bold text-green-400">
                    {analysis.score}
                  </div>
                  <p className="text-slate-500">/100</p>
                  <p className="mt-2 text-xs text-blue-400">
                    Güven %{analysis.confidence}
                  </p>
                </div>

                <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950 p-4">
                  <RadarBar
                    title="🔥 Gol Radarı"
                    value={analysis.goalChance}
                    className="bg-red-500"
                  />

                  <RadarBar
                    title="🚩 Korner Radarı"
                    value={analysis.cornerChance}
                    className="bg-orange-500"
                  />

                  <RadarBar
                    title="🟨 Kart Radarı"
                    value={analysis.cardChance}
                    className="bg-yellow-500"
                  />
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
                <StatBox title="Şut" data={analysis.shots} />
                <StatBox title="İsabetli Şut" data={analysis.shotsOnGoal} />
                <StatBox title="Korner" data={analysis.corners} />
                <StatBox
                  title="Topla Oynama"
                  data={analysis.possession}
                  suffix="%"
                />
              </div>

              <div className="mt-5 rounded-2xl border border-blue-500 bg-blue-950/40 p-4">
                <b>🤖 Analiz Yorumu</b>

                <p className="mt-2 text-sm text-slate-300">
                  {analysis.recommendation} Veri kalitesi %
                  {analysis.dataQuality}. Bu skor kesin sonuç veya kazanç
                  garantisi değildir.
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}