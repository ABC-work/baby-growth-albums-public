const synonymMap = {
  "钢琴": ["钢琴", "piano", "pianist", "keyboard"],
  "小提琴": ["小提琴", "violin", "violinist", "strings"],
  "古典": ["古典", "classical", "orchestra", "symphony"],
  "吉他": ["吉他", "guitar", "guitarist"],
  "歌手": ["歌手", "singer", "vocal", "vocalist"],
  piano: ["piano", "pianist", "keyboard", "钢琴"],
  violin: ["violin", "violinist", "strings", "小提琴"],
};

function expandKeywords(keyword) {
  const text = String(keyword || "").trim().toLowerCase();
  const expanded = new Set();
  if (!text) return [];

  Object.entries(synonymMap).forEach(([key, words]) => {
    const keyHit = text.includes(String(key).toLowerCase());
    const wordHit = words.some((word) => text.includes(String(word).toLowerCase()));
    if (keyHit || wordHit) {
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

function scoreCreator(creator, keywords = []) {
  let score = 0;
  if (creator.followers >= 10000) score += 12;
  if (creator.followers >= 100000) score += 10;
  if (creator.followers >= 1000000) score += 8;
  if (creator.engagementRate >= 0.02) score += 15;
  if (creator.engagementRate >= 0.04) score += 10;
  if (creator.engagementRate >= 0.06) score += 5;
  if (creator.bio) score += 8;
  if (creator.country) score += 8;
  if (creator.email) score += 10;
  if (creator.avatarUrl) score += 7;
  if (creator.profileUrl || creator.username) score += 7;
  if (keywords.length && (
    includesAny(creator.bio, keywords) ||
    includesAny((creator.tags || []).join(" "), keywords) ||
    includesAny(creator.displayName, keywords)
  )) score += 15;
  return Math.max(0, Math.min(100, Math.round(score)));
}

function searchCreators(creators, query = {}) {
  const keywords = expandKeywords(query.keyword);
  const minFollowers = Number(query.minFollowers || 0);
  const maxFollowers = Number(query.maxFollowers || Number.MAX_SAFE_INTEGER);
  const minEngagementRate = Number(query.minEngagementRate || 0);
  const maxEngagementRate = Number(query.maxEngagementRate || 1);

  const matchedItems = creators.filter((creator) => {
    const categoryOk = !query.category || query.category === "all" || creator.category === query.category;
    const followersOk = creator.followers >= minFollowers && creator.followers <= maxFollowers;
    const countryOk = !query.country || query.country === "all" || creator.country === query.country;
    const emailOk = query.emailVisible ? Boolean(creator.email) : true;
    const engagementOk = creator.engagementRate >= minEngagementRate && creator.engagementRate <= maxEngagementRate;
    const keywordOk = !keywords.length ||
      includesAny(creator.bio, keywords) ||
      includesAny((creator.tags || []).join(" "), keywords) ||
      includesAny(creator.displayName, keywords) ||
      includesAny(creator.username, keywords);
    return categoryOk && followersOk && countryOk && emailOk && engagementOk && keywordOk;
  }).map((creator) => ({
    ...creator,
    platform: "instagram",
    score: scoreCreator(creator, keywords),
  }));

  const sort = query.sort || "score_desc";
  matchedItems.sort((a, b) => {
    if (sort === "followers_desc") return b.followers - a.followers;
    if (sort === "engagement_desc") return b.engagementRate - a.engagementRate;
    if (sort === "followers_asc") return a.followers - b.followers;
    return b.score - a.score || b.followers - a.followers;
  });

  const rankedItems = matchedItems.map((item, index) => ({
    ...item,
    rank: index + 1,
  }));
  const total = rankedItems.length;
  const rankStart = Number(query.rankStart || 0);
  const rankEnd = Number(query.rankEnd || 0);
  const pageSize = Math.max(1, Number(query.pageSize || 20));
  const page = Math.max(1, Number(query.page || 1));
  let items;

  if (rankStart && rankEnd) {
    items = rankedItems.filter((item) => item.rank >= rankStart && item.rank <= rankEnd);
  } else {
    const offset = (page - 1) * pageSize;
    items = rankedItems.slice(offset, offset + pageSize);
  }

  return { items, total, page, pageSize };
}

module.exports = { expandKeywords, searchCreators, scoreCreator };
