const API_KEY = process.env.NEXT_PUBLIC_API_FOOTBALL_KEY;
const BASE_URL = "https://v3.football.api-sports.io";

async function apiGet(path: string) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "x-apisports-key": API_KEY || "" },
    cache: "no-store",
  });

  const data = await res.json();

  if (data.errors && Object.keys(data.errors).length > 0) {
    console.log("API HATASI:", data.errors);
    return [];
  }

  return data.response || [];
}

export async function getLiveMatches() {
  return apiGet("/fixtures?live=all");
}

export async function getFixtureStats(id: number) {
  return apiGet(`/fixtures/statistics?fixture=${id}`);
}

export async function getFixtureEvents(id: number) {
  return apiGet(`/fixtures/events?fixture=${id}`);
}

export async function getLiveMatchesWithDetails() {
  const matches = await getLiveMatches();

  const limited = matches.slice(0, 4);

  const detailed = await Promise.all(
    limited.map(async (m: any) => {
      const [stats, events] = await Promise.all([
        getFixtureStats(m.fixture.id),
        getFixtureEvents(m.fixture.id),
      ]);
      console.log("Fixture:", m.fixture.id);
console.log(JSON.stringify(stats, null, 2));

      return { ...m, liveStats: stats, events };
    })
  );

  return detailed;
}
