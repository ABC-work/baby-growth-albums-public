const assert = require("node:assert/strict");
const {
  expandKeywords,
  searchCreators,
  scoreCreator,
} = require("./instagram-creator-hunter.logic.js");

const fixtures = [
  {
    username: "piano_daily",
    displayName: "Piano Daily",
    category: "music",
    tags: ["piano", "classical"],
    followers: 120000,
    engagementRate: 0.043,
    country: "US",
    email: "book@pianodaily.example",
    verified: true,
    avgLikes: 4200,
    avgComments: 180,
    postsCount: 340,
    recentPostAt: "2026-06-01T00:00:00Z",
    audienceCountry: "US",
    audienceGender: "female 56%",
    audienceAgeRange: "18-34",
    contactEmailSource: "bio",
    engagementQualityScore: 86,
    fakeFollowerRisk: "low",
    bio: "Pianist and classical music creator",
  },
  {
    username: "violin_stage",
    displayName: "Violin Stage",
    category: "music",
    tags: ["violin", "strings"],
    followers: 82000,
    engagementRate: 0.061,
    country: "GB",
    email: null,
    verified: false,
    avgLikes: 5000,
    avgComments: 220,
    postsCount: 220,
    recentPostAt: "2026-06-02T00:00:00Z",
    audienceCountry: "GB",
    audienceGender: "mixed",
    audienceAgeRange: "18-34",
    contactEmailSource: null,
    engagementQualityScore: 79,
    fakeFollowerRisk: "medium",
    bio: "Violinist sharing strings practice videos",
  },
  {
    username: "fitness_rhythm",
    displayName: "Fitness Rhythm",
    category: "fitness",
    tags: ["workout"],
    followers: 300000,
    engagementRate: 0.02,
    country: "US",
    email: "hello@fit.example",
    verified: false,
    avgLikes: 6000,
    avgComments: 120,
    postsCount: 500,
    recentPostAt: "2026-06-03T00:00:00Z",
    audienceCountry: "US",
    audienceGender: "mixed",
    audienceAgeRange: "18-44",
    contactEmailSource: "bio",
    engagementQualityScore: 70,
    fakeFollowerRisk: "medium",
    bio: "Workout clips with music",
  },
];

assert.deepEqual(expandKeywords("钢琴"), ["钢琴", "piano", "pianist", "keyboard"]);
assert.deepEqual(expandKeywords("piano teacher"), ["钢琴", "piano", "pianist", "keyboard"]);
assert.deepEqual(expandKeywords("小提琴博主"), ["小提琴", "violin", "violinist", "strings"]);

const results = searchCreators(fixtures, {
  category: "music",
  keyword: "钢琴",
  minFollowers: 10000,
  maxFollowers: 5000000,
  country: "US",
  emailVisible: true,
  minEngagementRate: 0.03,
  sort: "score_desc",
});

assert.equal(results.total, 1);
assert.equal(results.items[0].username, "piano_daily");
assert.equal(results.items[0].rank, 1);
assert.equal(results.items[0].verified, true);
assert.equal(results.items[0].contactEmailSource, "bio");
assert.ok(results.items[0].score >= 80);

const violinResults = searchCreators(fixtures, {
  category: "music",
  keyword: "violin",
  emailVisible: false,
  sort: "engagement_desc",
});

assert.equal(violinResults.items[0].username, "violin_stage");
assert.equal(scoreCreator(fixtures[1], ["violin", "violinist", "strings"]) > 0, true);

const pagedResults = searchCreators(fixtures, {
  category: "music",
  keyword: "",
  page: 2,
  pageSize: 1,
  sort: "followers_desc",
});

assert.equal(pagedResults.total, 2);
assert.equal(pagedResults.page, 2);
assert.equal(pagedResults.pageSize, 1);
assert.equal(pagedResults.items.length, 1);
assert.equal(pagedResults.items[0].rank, 2);

const rankResults = searchCreators(fixtures, {
  category: "music",
  keyword: "",
  rankStart: 2,
  rankEnd: 2,
  sort: "followers_desc",
});

assert.equal(rankResults.total, 2);
assert.equal(rankResults.items.length, 1);
assert.equal(rankResults.items[0].rank, 2);

console.log("instagram creator hunter logic tests passed");
