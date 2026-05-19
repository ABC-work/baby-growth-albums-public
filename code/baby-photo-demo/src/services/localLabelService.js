const FALLBACK_BABY_LABELS = [
  {
    text: 'baby',
    confidence: 0.55,
    source: 'fallback',
  },
];

const FILE_NAME_RULES = [
  {
    keywords: ['sleep', 'nap', 'bed'],
    labels: [
      { text: 'baby', confidence: 0.62, source: 'filename' },
      { text: 'sleep', confidence: 0.58, source: 'filename' },
    ],
  },
  {
    keywords: ['meal', 'food', 'eat', 'dinner', 'lunch'],
    labels: [
      { text: 'baby', confidence: 0.62, source: 'filename' },
      { text: 'meal', confidence: 0.58, source: 'filename' },
    ],
  },
  {
    keywords: ['trip', 'outdoor', 'park', 'travel'],
    labels: [
      { text: 'baby', confidence: 0.62, source: 'filename' },
      { text: 'outdoor', confidence: 0.58, source: 'filename' },
    ],
  },
  {
    keywords: ['family', 'parent', 'home'],
    labels: [
      { text: 'baby', confidence: 0.62, source: 'filename' },
      { text: 'family', confidence: 0.58, source: 'filename' },
    ],
  },
  {
    keywords: ['play', 'toy'],
    labels: [
      { text: 'baby', confidence: 0.62, source: 'filename' },
      { text: 'toy', confidence: 0.58, source: 'filename' },
    ],
  },
  {
    keywords: ['birthday', 'cake'],
    labels: [
      { text: 'baby', confidence: 0.62, source: 'filename' },
      { text: 'birthday', confidence: 0.58, source: 'filename' },
    ],
  },
];

export function getOnDeviceLabelStatus() {
  return {
    available: false,
    provider: 'expo-go-fallback',
    message: '当前使用本地识别占位层，真实端侧识别在 development build 中启用。',
  };
}

export async function recognizeLocalLabels(asset) {
  const fileName = String(asset.fileName || asset.uri || '').toLowerCase();
  const matchedRule = FILE_NAME_RULES.find((rule) =>
    rule.keywords.some((keyword) => fileName.includes(keyword))
  );

  return {
    labels: matchedRule?.labels || FALLBACK_BABY_LABELS,
    status: getOnDeviceLabelStatus(),
  };
}
