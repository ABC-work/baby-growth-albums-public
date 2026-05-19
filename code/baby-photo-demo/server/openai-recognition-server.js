const http = require('node:http');
const { mapFreeLabelsToRecognition } = require('./free-label-mapper');
const { imageRecognitionSchema } = require('./recognition-schema');

const PORT = Number(process.env.RECOGNITION_SERVER_PORT || 8787);
const HOST = process.env.RECOGNITION_SERVER_HOST || '0.0.0.0';
const MODEL = process.env.OPENAI_VISION_MODEL || 'gpt-4.1-mini';

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  });
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function buildPrompt(photoId) {
  return [
    '你是母婴照片整理 App 的图像识别服务。',
    '请根据图片内容输出结构化 JSON，用于自动整理宝宝成长相册。',
    `photoId 必须使用：${photoId}`,
    '不要识别真实身份，不要猜测具体姓名，只描述可见人物类型。',
    '年龄、亲属关系、情绪都可能不确定，必须用 confidence 表示。',
    '中文展示文案要自然、克制，适合家庭相册 App。',
  ].join('\n');
}

function extractOutputText(payload) {
  if (payload.output_text) {
    return payload.output_text;
  }

  for (const item of payload.output || []) {
    for (const content of item.content || []) {
      if (content.type === 'output_text' && content.text) {
        return content.text;
      }
      if (content.type === 'refusal' && content.refusal) {
        throw new Error(content.refusal);
      }
    }
  }

  throw new Error('OpenAI response did not include output text');
}

async function callOpenAI({ imageUrl, photoId, capturedAt }) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('Missing OPENAI_API_KEY');
  }

  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      input: [
        {
          role: 'user',
          content: [
            {
              type: 'input_text',
              text: buildPrompt(photoId),
            },
            {
              type: 'input_image',
              image_url: imageUrl,
              detail: 'low',
            },
          ],
        },
      ],
      text: {
        format: {
          type: 'json_schema',
          name: 'baby_photo_recognition',
          strict: true,
          schema: imageRecognitionSchema,
        },
      },
    }),
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error?.message || `OpenAI request failed with ${response.status}`);
  }

  const parsed = JSON.parse(extractOutputText(payload));
  parsed.photoId = photoId;
  parsed.source.uri = imageUrl;
  parsed.source.capturedAt = capturedAt ?? null;
  return parsed;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    sendJson(res, 200, { ok: true, model: MODEL });
    return;
  }

  if (req.method === 'POST' && req.url === '/recognize-labels') {
    try {
      const {
        labels,
        imageUrl,
        photoId = `photo-${Date.now()}`,
        capturedAt = null,
      } = await readJson(req);

      if (!imageUrl) {
        sendJson(res, 400, { error: 'imageUrl is required' });
        return;
      }

      const result = mapFreeLabelsToRecognition({ photoId, imageUrl, capturedAt, labels });
      sendJson(res, 200, result);
    } catch (error) {
      sendJson(res, 500, { error: error.message });
    }
    return;
  }

  if (req.method !== 'POST' || req.url !== '/recognize') {
    sendJson(res, 404, { error: 'Not found' });
    return;
  }

  try {
    const { imageUrl, photoId = `photo-${Date.now()}`, capturedAt = null } = await readJson(req);
    if (!imageUrl) {
      sendJson(res, 400, { error: 'imageUrl is required' });
      return;
    }

    const result = await callOpenAI({ imageUrl, photoId, capturedAt });
    sendJson(res, 200, result);
  } catch (error) {
    sendJson(res, 500, { error: error.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Recognition server listening on http://${HOST}:${PORT}`);
  console.log(`Using OpenAI model: ${MODEL}`);
  console.log('Free label endpoint: POST /recognize-labels');
});
