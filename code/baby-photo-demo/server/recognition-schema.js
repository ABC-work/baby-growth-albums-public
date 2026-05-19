const imageRecognitionSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['schemaVersion', 'photoId', 'source', 'recognition', 'organizing', 'ui'],
  properties: {
    schemaVersion: { type: 'string', enum: ['1.0'] },
    photoId: { type: 'string' },
    source: {
      type: 'object',
      additionalProperties: false,
      required: ['uri', 'capturedAt'],
      properties: {
        uri: { type: 'string' },
        capturedAt: {
          anyOf: [
            { type: 'string' },
            { type: 'null' },
          ],
        },
      },
    },
    recognition: {
      type: 'object',
      additionalProperties: false,
      required: [
        'summary',
        'scene',
        'people',
        'baby',
        'objects',
        'activities',
        'emotions',
        'safetyFlags',
        'confidence',
      ],
      properties: {
        summary: { type: 'string' },
        scene: {
          type: 'object',
          additionalProperties: false,
          required: ['type', 'label', 'confidence'],
          properties: {
            type: {
              type: 'string',
              enum: ['birthday', 'outdoor', 'home', 'meal', 'sleep', 'bath', 'play', 'travel', 'medical', 'unknown'],
            },
            label: { type: 'string' },
            confidence: { type: 'number', minimum: 0, maximum: 1 },
          },
        },
        people: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['role', 'label', 'count', 'confidence'],
            properties: {
              role: {
                type: 'string',
                enum: ['baby', 'mother', 'father', 'grandparent', 'sibling', 'family_member', 'other', 'unknown'],
              },
              label: { type: 'string' },
              count: { type: 'integer', minimum: 0 },
              confidence: { type: 'number', minimum: 0, maximum: 1 },
            },
          },
        },
        baby: {
          type: 'object',
          additionalProperties: false,
          required: ['visible', 'estimatedAgeStage', 'ageLabel', 'confidence'],
          properties: {
            visible: { type: 'boolean' },
            estimatedAgeStage: { type: 'string' },
            ageLabel: { type: 'string' },
            confidence: { type: 'number', minimum: 0, maximum: 1 },
          },
        },
        objects: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['type', 'label', 'confidence'],
            properties: {
              type: { type: 'string' },
              label: { type: 'string' },
              confidence: { type: 'number', minimum: 0, maximum: 1 },
            },
          },
        },
        activities: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['type', 'label', 'confidence'],
            properties: {
              type: { type: 'string' },
              label: { type: 'string' },
              confidence: { type: 'number', minimum: 0, maximum: 1 },
            },
          },
        },
        emotions: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['type', 'label', 'confidence'],
            properties: {
              type: { type: 'string' },
              label: { type: 'string' },
              confidence: { type: 'number', minimum: 0, maximum: 1 },
            },
          },
        },
        safetyFlags: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['type', 'label', 'severity'],
            properties: {
              type: {
                type: 'string',
                enum: ['none', 'nudity_risk', 'medical_context', 'private_location', 'low_image_quality', 'uncertain_result'],
              },
              label: { type: 'string' },
              severity: { type: 'string', enum: ['low', 'medium', 'high'] },
            },
          },
        },
        confidence: { type: 'number', minimum: 0, maximum: 1 },
      },
    },
    organizing: {
      type: 'object',
      additionalProperties: false,
      required: ['recommendedAlbum', 'secondaryAlbums', 'tags', 'milestone', 'sortKey'],
      properties: {
        recommendedAlbum: {
          type: 'object',
          additionalProperties: false,
          required: ['id', 'title', 'reason'],
          properties: {
            id: { type: 'string' },
            title: { type: 'string' },
            reason: { type: 'string' },
          },
        },
        secondaryAlbums: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['id', 'title'],
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
            },
          },
        },
        tags: { type: 'array', items: { type: 'string' } },
        milestone: {
          type: 'object',
          additionalProperties: false,
          required: ['type', 'label', 'confidence'],
          properties: {
            type: {
              type: 'string',
              enum: [
                'birthday',
                'first_food',
                'first_walk',
                'first_words',
                'outdoor_trip',
                'family_time',
                'daily_life',
                'health_record',
                'unknown',
              ],
            },
            label: { type: 'string' },
            confidence: { type: 'number', minimum: 0, maximum: 1 },
          },
        },
        sortKey: { type: 'string' },
      },
    },
    ui: {
      type: 'object',
      additionalProperties: false,
      required: ['title', 'description', 'primaryBadge'],
      properties: {
        title: { type: 'string' },
        description: { type: 'string' },
        primaryBadge: { type: 'string' },
      },
    },
  },
};

module.exports = { imageRecognitionSchema };
