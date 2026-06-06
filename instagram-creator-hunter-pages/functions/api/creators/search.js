const synonymMap = {
  "钢琴": ["钢琴", "piano", "pianist", "keyboard"],
  "小提琴": ["小提琴", "violin", "violinist", "strings"],
  "古典": ["古典", "classical", "orchestra", "symphony"],
  "吉他": ["吉他", "guitar", "guitarist"],
  "歌手": ["歌手", "singer", "vocal", "vocalist"],
  piano: ["钢琴", "piano", "pianist", "keyboard"],
  violin: ["小提琴", "violin", "violinist", "strings"],
};

const creators = [
  creator("ig_001", "piano.daily", "Piano Daily", ["piano", "pianist", "classical", "keyboard"], 420000, 0.046, "US", "booking@pianodaily.example", "Pianist sharing daily classical piano practice, tutorials and performance clips.", true, "local_creator_db"),
  creator("ig_002", "violin.stage", "Violin Stage", ["violin", "violinist", "strings", "classical"], 138000, 0.072, "GB", null, "Violinist posting strings practice, concert excerpts and classical music education.", false, "local_creator_db"),
  creator("ig_003", "keyswithlina", "Lina Keys", ["piano", "keyboard", "jazz", "tutorial"], 86000, 0.058, "DE", "hello@linakeys.example", "Jazz pianist and keyboard creator making short lessons for intermediate players.", false, "api_cached"),
  creator("ig_004", "classical.mika", "Mika Classical", ["classical", "piano", "composer"], 1200000, 0.031, "JP", "mgmt@mika-classical.example", "Classical pianist, composer and concert creator with piano performance reels.", true, "local_creator_db"),
  creator("ig_005", "strings.seoul", "Strings Seoul", ["violin", "strings", "orchestra"], 640000, 0.039, "KR", "collab@stringsseoul.example", "Violin and orchestra clips from Seoul, focused on classical strings content.", false, "api_cached"),
  creator("ig_006", "guitar.room", "Guitar Room", ["guitar", "guitarist", "acoustic"], 210000, 0.044, "US", null, "Acoustic guitarist creating music covers, practice clips and gear demos.", false, "local_creator_db"),
  creator("ig_007", "pianobrasil", "Piano Brasil", ["piano", "keyboard", "latin"], 52000, 0.081, "BR", "contato@pianobrasil.example", "Brazilian pianist posting keyboard improvisation, lessons and live clips.", false, "user_import"),
  creator("ig_008", "singer.paris", "Singer Paris", ["singer", "vocal", "pop"], 280000, 0.035, "FR", "team@singerparis.example", "Vocalist and pop music creator sharing covers and studio sessions.", true, "local_creator_db"),
  creator("ig_009", "china.piano.lab", "China Piano Lab", ["钢琴", "piano", "classical", "education"], 97000, 0.049, "CN", null, "钢琴教学、古典曲目解析和音乐学习内容。", false, "manual_seed"),
  creator("ig_010", "micro.pianist", "Micro Pianist", ["piano", "pianist"], 18500, 0.096, "US", "collab@micropianist.example", "Small but high-engagement pianist creator for niche piano education audiences.", false, "api_cached"),
  creator("ig_api_001", "piano.teacher.club", "Piano Teacher Club", ["piano", "pianist", "keyboard", "education"], 74000, 0.067, "US", "lessons@pianoteacherclub.example", "Piano teacher community with lessons, practice prompts and keyboard education.", false, "third_party_api_cached"),
  creator("ig_api_002", "violin.creator.hub", "Violin Creator Hub", ["violin", "violinist", "strings", "education"], 116000, 0.063, "GB", "collab@violincreatorhub.example", "小提琴博主 and violin teacher account focused on strings tutorials.", false, "third_party_api_cached"),
];

function creator(id, username, displayName, tags, followers, engagementRate, country, email, bio, verified, source) {
  const avgComments = Math.max(12, Math.round(followers * engagementRate * 0.08));
  const avgLikes = Math.max(80, Math.round(followers * engagementRate - avgComments));
  return {
    id,
    platform: "instagram",
    username,
    name: displayName,
    displayName,
    category: "music",
    niches: tags,
    tags,
    followers,
    following: null,
    postsCount: Math.max(40, Math.round(followers / 1400)),
    engagementRate,
    country,
    audienceCountry: country,
    audienceGender: "mixed",
    audienceAgeRange: "18-34",
    bio,
    profileUrl: `https://www.instagram.com/${username}/`,
    avatarUrl: `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(displayName)}`,
    email,
    verified,
    avgLikes,
    avgComments,
    recentPostAt: "2026-06-06T00:00:00Z",
    contactEmailSource: email ? "bio" : null,
    engagementQualityScore: Math.min(100, Math.round(engagementRate * 1200)),
    fakeFollowerRisk: engagementRate >= 0.04 ? "low" : "medium",
    source,
    lastSyncedAt: "2026-06-06T12:00:00Z",
  };
}

export async function onRequestGet({ request, env = {} }) {
  const query = Object.fromEntries(new URL(request.url).searchParams.entries());
  const normalizedQuery = {
    ...query,
    emailVisible: query.emailVisible === "true",
  };

  if (env.CREATORS_DB) {
    const d1Result = await searchCreatorsFromD1(env.CREATORS_DB, normalizedQuery);
    if (d1Result.total > 0) {
      return json({
        ...d1Result,
        source: "d1",
        dataSourcePolicy: "D1 cached creator database; no direct Instagram scraping",
      });
    }
  }

  const externalItems = await searchExternalCreators(normalizedQuery, env);
  const fallbackData = externalItems.length ? mergeCreators(creators, externalItems) : creators;
  const result = searchCreators(fallbackData, normalizedQuery);

  return json({
    ...result,
    source: externalItems.length ? "provider_adapter" : "demo_fallback",
    dataSourcePolicy: externalItems.length
      ? "third-party influencer API adapter result normalized by Pages Function"
      : "demo dataset shaped like cached compliant third-party/API results; no direct Instagram scraping",
  });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

function searchCreators(data, query = {}) {
  const keywords = expandKeywords(query.keyword);
  const minFollowers = Number(query.minFollowers || 0);
  const maxFollowers = Number(query.maxFollowers || Number.MAX_SAFE_INTEGER);
  const minEngagementRate = Number(query.minEngagementRate || 0);
  const maxEngagementRate = Number(query.maxEngagementRate || 1);

  const matchedItems = data.filter((item) => {
    const categoryOk = !query.category || query.category === "all" || item.category === query.category;
    const followersOk = item.followers >= minFollowers && item.followers <= maxFollowers;
    const countryOk = !query.country || query.country === "all" || item.country === query.country;
    const emailOk = query.emailVisible ? Boolean(item.email) : true;
    const engagementOk = item.engagementRate >= minEngagementRate && item.engagementRate <= maxEngagementRate;
    const keywordOk = !keywords.length ||
      includesAny(item.bio, keywords) ||
      includesAny(item.tags.join(" "), keywords) ||
      includesAny(item.name, keywords) ||
      includesAny(item.username, keywords);
    return categoryOk && followersOk && countryOk && emailOk && engagementOk && keywordOk;
  }).map((item) => ({ ...item, score: scoreCreator(item, keywords) }));

  const sort = query.sort || "score_desc";
  matchedItems.sort((a, b) => {
    if (sort === "followers_desc") return b.followers - a.followers;
    if (sort === "engagement_desc") return b.engagementRate - a.engagementRate;
    if (sort === "followers_asc") return a.followers - b.followers;
    return b.score - a.score || b.followers - a.followers;
  });

  const rankedItems = matchedItems.map((item, index) => ({ ...item, rank: index + 1 }));
  const total = rankedItems.length;
  const rankStart = Number(query.rankStart || 0);
  const rankEnd = Number(query.rankEnd || 0);
  const page = Math.max(1, Number(query.page || 1));
  const pageSize = Math.max(1, Math.min(100, Number(query.pageSize || 20)));
  const items = rankStart && rankEnd
    ? rankedItems.filter((item) => item.rank >= rankStart && item.rank <= rankEnd)
    : rankedItems.slice((page - 1) * pageSize, page * pageSize);

  return { items, total, page, pageSize };
}

async function searchCreatorsFromD1(db, query = {}) {
  const keywords = expandKeywords(query.keyword);
  const minFollowers = Number(query.minFollowers || 0);
  const maxFollowers = Number(query.maxFollowers || Number.MAX_SAFE_INTEGER);
  const minEngagementRate = Number(query.minEngagementRate || 0);
  const maxEngagementRate = Number(query.maxEngagementRate || 1);
  const page = Math.max(1, Number(query.page || 1));
  const pageSize = Math.max(1, Math.min(100, Number(query.pageSize || 20)));

  const sql = `
    SELECT
      c.*,
      COALESCE(GROUP_CONCAT(DISTINCT cc.category), '') AS categories,
      COALESCE(GROUP_CONCAT(DISTINCT ct.tag), '') AS tags,
      COALESCE(MAX(cs.source_name), 'd1') AS source_name
    FROM creators c
    LEFT JOIN creator_categories cc ON cc.creator_id = c.id
    LEFT JOIN creator_tags ct ON ct.creator_id = c.id
    LEFT JOIN creator_sources cs ON cs.creator_id = c.id
    WHERE c.platform = ?
      AND c.followers BETWEEN ? AND ?
      AND c.engagement_rate BETWEEN ? AND ?
    GROUP BY c.id
  `;
  const rows = await db.prepare(sql)
    .bind(query.platform || "instagram", minFollowers, maxFollowers, minEngagementRate, maxEngagementRate)
    .all();

  const allItems = (rows.results || []).map(mapD1Creator);
  return searchCreators(allItems, { ...query, page, pageSize });
}

function mapD1Creator(row) {
  const tags = splitCsv(row.tags);
  const categories = splitCsv(row.categories);
  return {
    id: row.id,
    platform: row.platform,
    username: row.username,
    name: row.display_name,
    displayName: row.display_name,
    category: categories[0] || "music",
    niches: tags,
    tags,
    followers: Number(row.followers || 0),
    following: row.following == null ? null : Number(row.following),
    postsCount: Number(row.posts_count || 0),
    engagementRate: Number(row.engagement_rate || 0),
    country: row.country,
    audienceCountry: row.audience_country || row.country,
    audienceGender: row.audience_gender || "mixed",
    audienceAgeRange: row.audience_age_range || "18-34",
    bio: row.bio || "",
    profileUrl: row.profile_url,
    avatarUrl: row.avatar_url,
    email: row.email || null,
    verified: Boolean(row.verified),
    avgLikes: Number(row.avg_likes || 0),
    avgComments: Number(row.avg_comments || 0),
    recentPostAt: row.recent_post_at,
    contactEmailSource: row.contact_email_source,
    engagementQualityScore: Number(row.engagement_quality_score || 0),
    fakeFollowerRisk: row.fake_follower_risk || "unknown",
    score: Number(row.score || 0),
    source: row.source_name || "d1",
    lastSyncedAt: row.last_synced_at,
  };
}

async function searchExternalCreators(query, env = {}) {
  if (!env.INFLUENCER_API_BASE_URL || !env.INFLUENCER_API_KEY) return [];
  const params = new URLSearchParams();
  ["platform", "category", "keyword", "minFollowers", "maxFollowers", "country", "minEngagementRate", "maxEngagementRate", "page", "pageSize"].forEach((key) => {
    if (query[key]) params.set(key, query[key]);
  });
  const response = await fetch(`${env.INFLUENCER_API_BASE_URL.replace(/\/$/, "")}/creators/search?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${env.INFLUENCER_API_KEY}`,
      Accept: "application/json",
    },
  });
  if (!response.ok) return [];
  const payload = await response.json();
  return (payload.items || []).map(normalizeExternalCreator);
}

function normalizeExternalCreator(raw) {
  return {
    id: raw.id || `provider_${raw.platform || "instagram"}_${raw.username}`,
    platform: raw.platform || "instagram",
    username: raw.username,
    name: raw.name || raw.displayName || raw.username,
    displayName: raw.displayName || raw.name || raw.username,
    category: raw.category || "music",
    niches: raw.niches || raw.tags || [],
    tags: raw.tags || raw.niches || [],
    followers: Number(raw.followers || 0),
    following: raw.following == null ? null : Number(raw.following),
    postsCount: Number(raw.postsCount || raw.posts_count || 0),
    engagementRate: Number(raw.engagementRate || raw.engagement_rate || 0),
    country: raw.country || "unknown",
    audienceCountry: raw.audienceCountry || raw.country || "unknown",
    audienceGender: raw.audienceGender || "unknown",
    audienceAgeRange: raw.audienceAgeRange || "unknown",
    bio: raw.bio || "",
    profileUrl: raw.profileUrl || `https://www.instagram.com/${raw.username}/`,
    avatarUrl: raw.avatarUrl || `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(raw.name || raw.username)}`,
    email: raw.email || null,
    verified: Boolean(raw.verified),
    avgLikes: Number(raw.avgLikes || 0),
    avgComments: Number(raw.avgComments || 0),
    recentPostAt: raw.recentPostAt || null,
    contactEmailSource: raw.contactEmailSource || null,
    engagementQualityScore: Number(raw.engagementQualityScore || 0),
    fakeFollowerRisk: raw.fakeFollowerRisk || "unknown",
    source: raw.source || "third_party_provider",
    lastSyncedAt: new Date().toISOString(),
  };
}

function mergeCreators(base, incoming) {
  const merged = [...base];
  incoming.forEach((item) => {
    if (!merged.some((existing) => existing.platform === item.platform && existing.username === item.username)) {
      merged.push(item);
    }
  });
  return merged;
}

function splitCsv(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function expandKeywords(keyword) {
  const text = String(keyword || "").trim().toLowerCase();
  const expanded = new Set();
  if (!text) return [];
  Object.entries(synonymMap).forEach(([key, words]) => {
    if (text.includes(String(key).toLowerCase()) || words.some((word) => text.includes(String(word).toLowerCase()))) {
      words.forEach((word) => expanded.add(word));
    }
  });
  if (!expanded.size) expanded.add(text);
  return [...expanded];
}

function includesAny(value, keywords) {
  const text = String(value || "").toLowerCase();
  return keywords.some((word) => text.includes(String(word).toLowerCase()));
}

function scoreCreator(item, keywords) {
  let score = 0;
  if (item.followers >= 10000) score += 12;
  if (item.followers >= 100000) score += 10;
  if (item.followers >= 1000000) score += 8;
  if (item.engagementRate >= 0.02) score += 15;
  if (item.engagementRate >= 0.04) score += 10;
  if (item.engagementRate >= 0.06) score += 5;
  if (item.bio) score += 8;
  if (item.country) score += 8;
  if (item.email) score += 10;
  if (item.verified) score += 5;
  if (item.engagementQualityScore >= 80) score += 5;
  if (item.fakeFollowerRisk === "low") score += 5;
  if (item.avatarUrl) score += 7;
  if (item.profileUrl) score += 7;
  if (keywords.length && (includesAny(item.bio, keywords) || includesAny(item.tags.join(" "), keywords) || includesAny(item.name, keywords))) score += 15;
  return Math.max(0, Math.min(100, Math.round(score)));
}

function json(body) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      ...corsHeaders(),
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=60",
    },
  });
}

function corsHeaders() {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, OPTIONS",
    "access-control-allow-headers": "Content-Type",
  };
}
