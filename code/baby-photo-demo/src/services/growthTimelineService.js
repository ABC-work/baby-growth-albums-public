export const DEFAULT_BABY_BIRTH_DATE = '2025-01-15';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const SCENE_LABELS = {
  birthday: '生日',
  meal: '吃饭',
  sleep: '睡觉',
  outdoor: '出游',
  home: '家庭合照',
  play: '玩耍',
  bath: '洗澡',
  medical: '健康',
  unknown: '待确认',
};

function normalizeCapturedAtValue(value) {
  if (!value) {
    return null;
  }

  if (typeof value === 'number') {
    const timestamp = value < 10000000000 ? value * 1000 : value;
    return new Date(timestamp).toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value === 'string' && /^\d{4}:\d{2}:\d{2}/.test(value)) {
    return value.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3').replace(' ', 'T');
  }

  return value;
}

function parseDate(value) {
  const normalizedValue = normalizeCapturedAtValue(value);
  if (!normalizedValue) {
    return null;
  }

  const date = new Date(normalizedValue);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(date) {
  if (!date) {
    return '拍摄日期待确认';
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDayDiff(fromDate, toDate) {
  if (!fromDate || !toDate) {
    return null;
  }

  const from = Date.UTC(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  const to = Date.UTC(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
  return Math.max(0, Math.round((to - from) / MS_PER_DAY));
}

function getMonthDiff(fromDate, toDate) {
  if (!fromDate || !toDate) {
    return null;
  }

  let months = (toDate.getFullYear() - fromDate.getFullYear()) * 12;
  months += toDate.getMonth() - fromDate.getMonth();
  if (toDate.getDate() < fromDate.getDate()) {
    months -= 1;
  }

  return Math.max(0, months);
}

function getSceneType(photo) {
  const source = `${photo.scene || ''} ${(photo.tags || []).join(' ')}`.toLowerCase();

  if (source.includes('生日') || source.includes('birthday')) return 'birthday';
  if (source.includes('吃饭') || source.includes('用餐') || source.includes('meal')) return 'meal';
  if (source.includes('睡') || source.includes('sleep')) return 'sleep';
  if (source.includes('出游') || source.includes('户外') || source.includes('公园') || source.includes('outdoor')) return 'outdoor';
  if (source.includes('家庭') || source.includes('亲子') || source.includes('合照') || source.includes('home')) return 'home';
  if (source.includes('玩耍') || source.includes('play')) return 'play';
  if (source.includes('洗澡') || source.includes('bath')) return 'bath';
  if (source.includes('健康') || source.includes('medical')) return 'medical';
  return 'unknown';
}

function getAgeLabel(days, months) {
  if (days === null) {
    return '年龄待确认';
  }

  if (days < 31) {
    return `第 ${days} 天`;
  }

  if (months < 12) {
    return `${months} 个月`;
  }

  const years = Math.floor(months / 12);
  const restMonths = months % 12;
  return restMonths ? `${years} 岁 ${restMonths} 个月` : `${years} 岁`;
}

function getMilestone(days, months, sceneType) {
  if (days === null) {
    return {
      type: 'date_pending',
      label: '拍摄日期待确认',
      albumTitle: sceneType === 'unknown' ? '成长节点待确认' : `宝宝${SCENE_LABELS[sceneType]}记录`,
    };
  }

  if (Math.abs(days - 100) <= 7) {
    return {
      type: 'day_100',
      label: `第 ${days} 天`,
      albumTitle: '宝宝 100 天纪念',
    };
  }

  if (Math.abs(days - 30) <= 4) {
    return {
      type: 'day_30',
      label: `第 ${days} 天`,
      albumTitle: '宝宝 30 天成长记录',
    };
  }

  if (Math.abs(days - 90) <= 6) {
    return {
      type: 'day_90',
      label: `第 ${days} 天`,
      albumTitle: '宝宝 90 天成长记录',
    };
  }

  if (sceneType === 'outdoor') {
    return {
      type: 'first_trip',
      label: getAgeLabel(days, months),
      albumTitle: '第一次出游',
    };
  }

  if (Math.abs(months - 6) <= 1) {
    return {
      type: 'month_6',
      label: `${months} 个月`,
      albumTitle: '宝宝 6 个月成长记录',
    };
  }

  if (months >= 12 && months < 13) {
    return {
      type: 'year_1',
      label: '1 岁',
      albumTitle: sceneType === 'birthday' ? '一岁生日回顾' : '宝宝 1 岁成长记录',
    };
  }

  return {
    type: 'daily_growth',
    label: getAgeLabel(days, months),
    albumTitle: `宝宝${SCENE_LABELS[sceneType]}成长记录`,
  };
}

export function parseCapturedAtFromAsset(asset) {
  const exif = asset?.exif || {};
  const exifKeys = [
    'DateTimeOriginal',
    'DateTimeDigitized',
    'DateTime',
    'CreationDate',
    'CreateDate',
    'ModifyDate',
    'dateTimeOriginal',
    'dateTimeDigitized',
    'dateTime',
  ];
  const matchedKey = exifKeys.find((key) => exif[key]);
  const value =
    asset?.capturedAt ||
    asset?.creationTime ||
    asset?.modificationTime ||
    (matchedKey ? exif[matchedKey] : null);

  return normalizeCapturedAtValue(value);
}

export function applyGrowthContext(photos, babyBirthDate) {
  const birthDate = parseDate(babyBirthDate);

  return photos.map((photo) => {
    const capturedAt = photo.capturedAt || null;
    const capturedDate = parseDate(capturedAt);
    const ageInDays = getDayDiff(birthDate, capturedDate);
    const ageInMonths = getMonthDiff(birthDate, capturedDate);
    const sceneType = getSceneType(photo);
    const milestone = getMilestone(ageInDays, ageInMonths, sceneType);
    const sceneLabel = SCENE_LABELS[sceneType];
    const dateLabel = formatDate(capturedDate);
    const ageLabel = getAgeLabel(ageInDays, ageInMonths);

    return {
      ...photo,
      capturedAt,
      capturedAtLabel: dateLabel,
      babyAgeDays: ageInDays,
      babyAgeMonths: ageInMonths,
      babyAgeLabel: ageLabel,
      sceneType,
      scene: sceneLabel,
      album: milestone.albumTitle,
      milestone: milestone.label,
      milestoneType: milestone.type,
      albumReason:
        ageInDays === null
          ? `缺少拍摄日期，先根据图像内容识别为“${sceneLabel}”。`
          : `出生日期 ${babyBirthDate}，照片拍摄于 ${dateLabel}，当时宝宝 ${ageLabel}；图像内容识别为“${sceneLabel}”。`,
      tags: Array.from(
        new Set([
          ...(photo.tags || []).filter((tag) => !/^第 \d+ 天$|^\d+ 个月$|^\d+ 岁/.test(tag)),
          ageLabel,
          sceneLabel,
          '成长节点',
        ])
      ),
      title: milestone.albumTitle,
      description:
        ageInDays === null
          ? `图像内容识别为“${sceneLabel}”，等待补充拍摄日期后生成准确成长节点。`
          : `宝宝 ${ageLabel} 的${sceneLabel}照片，已生成成长节点相册。`,
    };
  });
}
