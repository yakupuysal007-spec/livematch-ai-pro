import { getLiveMatches } from "@/lib/api";
import { Search, Bell, Star, Flame } from "lucide-react";

function calcAI(m: any) {
  const minute = m.fixture.status.elapsed || 0;
  const homeGoals = m.goals.home ?? 0;
  const awayGoals = m.goals.away ?? 0;
  const totalGoals = homeGoals + awayGoals;
  const diff = Math.abs(homeGoals - awayGoals);

  const goal = Math.min(
    95,
    Math.max(
      25,
      30 + minute * 0.55 + totalGoals * 12 + (diff <= 1 ? 12 : 4)
    )
  );

  const corner = Math.min(95, Math.max(25, 28 + minute * 0.45 + totalGoals * 7));
  const card = Math.min(95, Math.max(20, 25 + minute * 0.38 + (diff <= 1 ? 10 : 3)));
  const score = Math.round((goal + corner + card) / 3);

  return {
    goal: Math.round(goal),
    corner: Math.round(corner),
    card: Math.round(card),
    score,
    hot: score >= 75,
  };
}

function Bar({ title, value, color }: { title: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span>{title}</span>
        <b>%{value}</b>
      </div>
      <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export default async function Home() {
  const matches = await getLiveMatches();

  const hotCount = matches.filter((m: any) => calcAI(m).hot).length;

  return (
    <main className="min-h-screen bg-[#050814] text-white p-4 md:p-8">
      <header className="mb-6">
        <h1 className="text-4xl md:text-5xl font-bold mb-2">
          ⚽ LiveMatch <span className="text-blue-400">AI PRO</span>
        </h1>
        <p className="text-slate-400">Gerçek canlı maç + AI analiz paneli</p>
      </header>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <p className="text-green-400 text-xs">CANLI MAÇ</p>
          <b className="text-3xl">{matches.length}</b>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <p className="text-red-400 text-xs">GOL ALARMI</p>
          <b className="text-3xl">{hotCount}</b>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <p className="text-orange-400 text-xs">KORNER TAKİP</p>
          <b className="text-3xl">{matches.length}</b>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <p className="text-yellow-400 text-xs">KART TAKİP</p>
          <b className="text-3xl">{matches.length}</b>
        </div>
      </section>

      {matches.length === 0 && (
        <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
          Şu anda canlı maç bulunamadı.
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {matches.map((m: any) => {
          const ai = calcAI(m);

          return (
            <div
              key={m.fixture.id}
              className={`rounded-3xl p-5 border ${
                ai.hot
                  ? "bg-red-950/30 border-red-500 shadow-[0_0_30px_rgba(239,68,68,.25)]"
                  : "bg-slate-900 border-slate-800"
              }`}
            >
              <div className="flex justify-between items-center mb-4">
                <div className="text-sm text-blue-400">🏆 {m.league.name}</div>
                <div className="text-xs bg-green-600 px-3 py-1 rounded-full">
                  CANLI
                </div>
              </div>

              <div className="grid grid-cols-3 items-center text-center gap-3">
                <div>
                  <img
                    src={m.teams.home.logo}
                    alt={m.teams.home.name}
                    className="w-16 h-16 mx-auto mb-2 object-contain"
                  />
                  <b className="text-sm md:text-base">{m.teams.home.name}</b>
                </div>

                <div className="bg-slate-950 rounded-2xl p-4 border border-slate-700">
                  <div className="text-4xl font-bold">
                    {m.goals.home ?? 0} - {m.goals.away ?? 0}
                  </div>
                  <div className="text-green-400 text-2xl mt-1">
                    {m.fixture.status.elapsed ?? 0}'
                  </div>
                  <div className="text-slate-500 text-xs mt-1">
                    {m.fixture.status.long}
                  </div>
                </div>

                <div>
                  <img
                    src={m.teams.away.logo}
                    alt={m.teams.away.name}
                    className="w-16 h-16 mx-auto mb-2 object-contain"
                  />
                  <b className="text-sm md:text-base">{m.teams.away.name}</b>
                </div>
              </div>

              {ai.hot && (
                <div className="mt-5 bg-red-600 text-white rounded-2xl p-4 text-center font-bold animate-pulse">
                  🚨 GOL / KORNER / KART ALARMI YÜKSEK
                </div>
              )}

              <div className="mt-5 grid grid-cols-1 md:grid-cols-[140px_1fr] gap-4">
                <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800 text-center">
                  <p className="text-slate-400 text-xs">AI SCORE</p>
                  <div className="text-5xl font-bold text-green-400">
                    {ai.score}
                  </div>
                  <p className="text-slate-500">/100</p>
                </div>

                <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800 space-y-4">
                  <Bar title="🔥 Gol Radarı" value={ai.goal} color="bg-red-500" />
                  <Bar title="🚩 Korner Radarı" value={ai.corner} color="bg-orange-500" />
                  <Bar title="🟨 Kart Radarı" value={ai.card} color="bg-yellow-500" />
                </div>
              </div>

              <div className="mt-5 bg-blue-950/40 border border-blue-500 rounded-2xl p-4">
                <b>🤖 AI Yorum</b>
                <p className="text-sm text-slate-300 mt-2">
                  Dakika {m.fixture.status.elapsed ?? 0}. Skor {m.goals.home ?? 0} -{" "}
                  {m.goals.away ?? 0}. Gol radarı %{ai.goal}, korner radarı %
                  {ai.corner}, kart radarı %{ai.card}.{" "}
                  {ai.hot
                    ? "Bu maç sıcak bölgede; dikkatli takip edilmeli."
                    : "Şu an orta seviyede takip edilebilir."}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <p className="text-xs text-slate-400">Sonraki Gol</p>
                  <b className="text-red-400">%{ai.goal}</b>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <p className="text-xs text-slate-400">1 Korner</p>
                  <b className="text-orange-400">%{ai.corner}</b>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <p className="text-xs text-slate-400">1 Kart</p>
                  <b className="text-yellow-400">%{ai.card}</b>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}<div className="flex flex-col lg:flex-row justify-between items-center gap-4 mb-8">

  <div>
    <h1 className="text-5xl font-black">
      ⚽ LiveMatch <span className="text-blue-400">AI PRO</span>
    </h1>

    <p className="text-slate-400">
      Yapay Zeka Canlı Maç Analiz Merkezi
    </p>
  </div>

  <div className="flex gap-3">

    <button className="bg-slate-900 p-3 rounded-xl hover:bg-slate-800">
      <Search size={22}/>
    </button>

    <button className="bg-slate-900 p-3 rounded-xl hover:bg-slate-800">
      <Bell size={22}/>
    </button>

    <button className="bg-slate-900 p-3 rounded-xl hover:bg-slate-800">
      <Star size={22}/>
    </button>

  </div>

</div>