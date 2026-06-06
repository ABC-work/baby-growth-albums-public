const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

(async () => {
  const source = path.resolve("instagram-creator-hunter-pages/functions/api/creators/search.js");
  assert.equal(fs.existsSync(source), true, "Cloudflare Pages API function should exist");

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "creator-api-test-"));
  const modulePath = path.join(tempDir, "search.mjs");
  fs.copyFileSync(source, modulePath);
  const mod = await import(pathToFileURL(modulePath).href);

  const url = "https://example.com/api/creators/search?platform=instagram&category=music&keyword=piano+teacher&minFollowers=10000&maxFollowers=5000000&page=1&pageSize=20";
  const response = await mod.onRequestGet({ request: new Request(url) });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /application\/json/);

  const body = await response.json();
  assert.equal(Array.isArray(body.items), true);
  assert.equal(typeof body.total, "number");
  assert.equal(body.items.length > 0, true);
  assert.equal(body.items[0].platform, "instagram");
  assert.equal(body.items[0].profileUrl.startsWith("https://www.instagram.com/"), true);
  assert.equal(body.source, "demo_fallback");

  const rankResponse = await mod.onRequestGet({
    request: new Request("https://example.com/api/creators/search?platform=instagram&category=music&keyword=钢琴&rankStart=2&rankEnd=3")
  });
  const rankBody = await rankResponse.json();
  assert.equal(rankBody.items.length, 2);
  assert.deepEqual(rankBody.items.map((item) => item.rank), [2, 3]);

  const fakeDb = {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            async all() {
              assert.match(sql, /FROM creators/i);
              assert.equal(values.includes("instagram"), true);
              return {
                results: [{
                  id: "db_001",
                  platform: "instagram",
                  username: "db.piano",
                  display_name: "DB Piano",
                  bio: "Piano teacher from D1",
                  country: "US",
                  profile_url: "https://www.instagram.com/db.piano/",
                  avatar_url: "https://api.dicebear.com/8.x/initials/svg?seed=DB%20Piano",
                  followers: 55000,
                  following: 300,
                  posts_count: 90,
                  engagement_rate: 0.055,
                  email: "db@piano.example",
                  verified: 1,
                  avg_likes: 2800,
                  avg_comments: 120,
                  recent_post_at: "2026-06-06T00:00:00Z",
                  audience_country: "US",
                  audience_gender: "mixed",
                  audience_age_range: "18-34",
                  contact_email_source: "bio",
                  engagement_quality_score: 84,
                  fake_follower_risk: "low",
                  score: 91,
                  last_synced_at: "2026-06-06T12:00:00Z",
                  categories: "music",
                  tags: "piano,pianist,teacher",
                  source_name: "seed",
                }],
              };
            }
          };
        }
      };
    }
  };

  const d1Response = await mod.onRequestGet({
    request: new Request(url),
    env: { CREATORS_DB: fakeDb }
  });
  assert.match(d1Response.headers.get("content-type"), /application\/json/);
  const d1Body = await d1Response.json();
  assert.equal(d1Body.source, "d1");
  assert.equal(d1Body.items[0].username, "db.piano");
  assert.deepEqual(d1Body.items[0].niches, ["piano", "pianist", "teacher"]);

  console.log("instagram creator hunter API tests passed");
})();
