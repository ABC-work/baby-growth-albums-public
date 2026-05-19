const SCENE_RULES = [
  {
    type: 'birthday',
    label: '生日场景',
    albumId: 'growth-birthday',
    albumTitle: '成长日记 / 生日',
    milestoneType: 'birthday',
    milestoneLabel: '生日记录',
    title: '宝宝生日记录',
    description: '识别到生日相关元素，建议归入家庭成长相册。',
    tags: ['生日', '家庭', '成长', '宝宝'],
    keywords: ['birthday', 'cake', 'party', 'balloon', 'candle'],
  },
  {
    type: 'meal',
    label: '宝宝用餐',
    albumId: 'growth-habits',
    albumTitle: '成长日记 / 生活习惯',
    milestoneType: 'first_food',
    milestoneLabel: '自主进食记录',
    title: '宝宝用餐记录',
    description: '识别到用餐相关元素，适合归入生活习惯记录。',
    tags: ['吃饭', '成长', '生活', '宝宝'],
    keywords: ['food', 'meal', 'eating', 'tableware', 'restaurant', 'fruit', 'vegetable'],
  },
  {
    type: 'outdoor',
    label: '户外场景',
    albumId: 'growth-outdoor',
    albumTitle: '成长日记 / 出游',
    milestoneType: 'outdoor_trip',
    milestoneLabel: '户外出游',
    title: '户外出游记录',
    description: '识别到户外场景，适合归入出游相册。',
    tags: ['出游', '户外', '陪伴', '宝宝'],
    keywords: ['park', 'grass', 'tree', 'outdoor', 'sky', 'beach', 'mountain', 'garden'],
  },
  {
    type: 'play',
    label: '玩耍场景',
    albumId: 'growth-play',
    albumTitle: '成长日记 / 玩耍',
    milestoneType: 'daily_life',
    milestoneLabel: '玩耍记录',
    title: '宝宝玩耍记录',
    description: '识别到玩具或活动场景，适合归入玩耍相册。',
    tags: ['玩耍', '日常', '成长', '宝宝'],
    keywords: ['toy', 'playing', 'game', 'playground', 'leisure'],
  },
  {
    type: 'sleep',
    label: '宝宝睡眠',
    albumId: 'growth-sleep',
    albumTitle: '成长日记 / 睡眠',
    milestoneType: 'daily_life',
    milestoneLabel: '睡眠记录',
    title: '宝宝睡眠记录',
    description: '识别到睡眠相关场景，适合归入作息记录。',
    tags: ['睡觉', '作息', '日常', '宝宝'],
    keywords: ['sleep', 'sleeping', 'bed', 'crib', 'blanket', 'nap'],
  },
  {
    type: 'bath',
    label: '宝宝洗澡',
    albumId: 'growth-bath',
    albumTitle: '成长日记 / 洗澡',
    milestoneType: 'daily_life',
    milestoneLabel: '护理记录',
    title: '宝宝洗澡记录',
    description: '识别到洗澡或护理相关场景，适合归入生活护理相册。',
    tags: ['洗澡', '护理', '日常', '宝宝'],
    keywords: ['bath', 'bathing', 'bathtub', 'water', 'towel', 'soap'],
  },
  {
    type: 'medical',
    label: '健康记录',
    albumId: 'growth-health',
    albumTitle: '成长日记 / 健康',
    milestoneType: 'health_record',
    milestoneLabel: '健康记录',
    title: '宝宝健康记录',
    description: '识别到健康或护理相关元素，建议单独保存为健康记录。',
    tags: ['健康', '护理', '记录', '宝宝'],
    keywords: ['doctor', 'medical', 'hospital', 'clinic', 'stethoscope', 'vaccine'],
  },
  {
    type: 'home',
    label: '室内亲子陪伴',
    albumId: 'growth-daily',
    albumTitle: '成长日记 / 日常',
    milestoneType: 'family_time',
    milestoneLabel: '家庭陪伴',
    title: '亲子陪伴记录',
    description: '识别到室内家庭场景，建议保存到日常相册。',
    tags: ['家庭', '日常', '陪伴', '宝宝'],
    keywords: ['home', 'room', 'sofa', 'bed', 'indoor', 'furniture'],
  },
];

function normalizeLabel(label) {
  return String(label.text || label.label || label.type || '').trim().toLowerCase();
}

function getConfidence(label) {
  const confidence = Number(label.confidence ?? label.score ?? 0.5);
  return Number.isFinite(confidence) ? Math.max(0, Math.min(1, confidence)) : 0.5;
}

function findBestScene(labels) {
  let best = null;

  for (const rule of SCENE_RULES) {
    const matches = labels.filter((label) => rule.keywords.includes(normalizeLabel(label)));
    if (!matches.length) {
      continue;
    }

    const confidence = Math.max(...matches.map(getConfidence));
    if (!best || confidence > best.confidence) {
      best = { rule, confidence };
    }
  }

  return best || {
    rule: {
      type: 'unknown',
      label: '日常照片',
      albumId: 'growth-daily',
      albumTitle: '成长日记 / 日常',
      milestoneType: 'daily_life',
      milestoneLabel: '日常记录',
      title: '宝宝日常记录',
      description: '暂未识别到明确场景，建议先归入日常相册。',
      tags: ['日常', '宝宝'],
    },
    confidence: 0.45,
  };
}

function mapPeople(labels) {
  const normalized = labels.map(normalizeLabel);
  const people = [];

  if (normalized.some((label) => ['baby', 'child', 'toddler', 'infant', 'kid'].includes(label))) {
    people.push({
      role: 'baby',
      label: '宝宝',
      count: 1,
      confidence: 0.75,
    });
  }

  if (normalized.some((label) => ['person', 'people', 'family', 'parent', 'selfie'].includes(label))) {
    people.push({
      role: 'family_member',
      label: '家人',
      count: 1,
      confidence: 0.55,
    });
  }

  return people.length ? people : [
    {
      role: 'unknown',
      label: '人物不确定',
      count: 0,
      confidence: 0.35,
    },
  ];
}

function mapObjects(labels) {
  return labels.slice(0, 5).map((label) => ({
    type: normalizeLabel(label) || 'unknown',
    label: label.text || label.label || '未知标签',
    confidence: getConfidence(label),
  }));
}

function mapFreeLabelsToRecognition({ photoId, imageUrl, capturedAt = null, labels }) {
  const safeLabels = Array.isArray(labels) ? labels : [];
  const { rule, confidence } = findBestScene(safeLabels);
  const people = mapPeople(safeLabels);

  return {
    schemaVersion: '1.0',
    photoId,
    source: {
      uri: imageUrl,
      capturedAt,
    },
    recognition: {
      summary: `${rule.label}，由免费端侧标签识别生成。`,
      scene: {
        type: rule.type,
        label: rule.label,
        confidence,
      },
      people,
      baby: {
        visible: people.some((person) => person.role === 'baby'),
        estimatedAgeStage: 'unknown',
        ageLabel: '年龄阶段不确定',
        confidence: people.some((person) => person.role === 'baby') ? 0.55 : 0.25,
      },
      objects: mapObjects(safeLabels),
      activities: [
        {
          type: rule.type,
          label: rule.label,
          confidence,
        },
      ],
      emotions: [],
      safetyFlags: [
        {
          type: confidence < 0.55 ? 'uncertain_result' : 'none',
          label: confidence < 0.55 ? '识别结果不确定' : '无明显风险',
          severity: confidence < 0.55 ? 'medium' : 'low',
        },
      ],
      confidence,
    },
    organizing: {
      recommendedAlbum: {
        id: rule.albumId,
        title: rule.albumTitle,
        reason: `根据免费图像标签识别到“${rule.label}”。`,
      },
      secondaryAlbums: [
        {
          id: 'growth-daily',
          title: '成长日记 / 日常',
        },
      ],
      tags: rule.tags,
      milestone: {
        type: rule.milestoneType,
        label: rule.milestoneLabel,
        confidence,
      },
      sortKey: capturedAt ? String(capturedAt).slice(0, 10) : new Date().toISOString().slice(0, 10),
    },
    ui: {
      title: rule.title,
      description: rule.description,
      primaryBadge: rule.tags[0],
    },
  };
}

module.exports = { mapFreeLabelsToRecognition };
