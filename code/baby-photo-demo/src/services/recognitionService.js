import mockFreeLabels from '../../data/mock-free-labels.json';
import recognitionResults from '../../data/mock-recognition-results.json';
import { applyGrowthContext, DEFAULT_BABY_BIRTH_DATE } from './growthTimelineService';

export const RECOGNITION_API_URL = process.env.EXPO_PUBLIC_RECOGNITION_API_URL;
export const RECOGNITION_PROVIDER = process.env.EXPO_PUBLIC_RECOGNITION_PROVIDER || 'openai';

export function formatPeople(people) {
  return people
    .map((person) => (person.count > 1 ? `${person.label} x ${person.count}` : person.label))
    .join('、');
}

export function mapRecognitionToPhoto(result) {
  return {
    id: result.photoId,
    title: result.ui.title,
    description: result.ui.description,
    album: result.organizing.recommendedAlbum.title,
    albumReason: result.organizing.recommendedAlbum.reason,
    scene: result.recognition.scene.label,
    people: formatPeople(result.recognition.people),
    tags: result.organizing.tags,
    image: result.source.uri,
    capturedAt: result.source.capturedAt,
    confidence: result.recognition.confidence,
    milestone: result.organizing.milestone.label,
  };
}

export function getInitialPhotos(babyBirthDate = DEFAULT_BABY_BIRTH_DATE) {
  return applyGrowthContext(recognitionResults.map(mapRecognitionToPhoto), babyBirthDate);
}

function buildRecognitionRequest(photo) {
  const useFreeLabels = RECOGNITION_PROVIDER === 'free-labels';

  return {
    endpoint: useFreeLabels ? 'recognize-labels' : 'recognize',
    body: useFreeLabels
      ? {
          photoId: photo.id,
          imageUrl: photo.image,
          capturedAt: photo.capturedAt,
          labels: mockFreeLabels[photo.id] || photo.freeLabels || [],
        }
      : {
          photoId: photo.id,
          imageUrl: photo.image,
          capturedAt: photo.capturedAt,
        },
  };
}

export async function recognizePhoto(photo) {
  const { endpoint, body } = buildRecognitionRequest(photo);
  const response = await fetch(`${RECOGNITION_API_URL}/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || '图像识别失败');
  }

  return {
    ...mapRecognitionToPhoto(result),
    freeLabels: photo.freeLabels,
  };
}

export async function recognizePhotos(photos) {
  return Promise.all(photos.map(recognizePhoto));
}

export function getProviderLabel() {
  if (!RECOGNITION_API_URL) {
    return 'mock';
  }

  return RECOGNITION_PROVIDER === 'free-labels' ? 'free-labels' : 'openai';
}
