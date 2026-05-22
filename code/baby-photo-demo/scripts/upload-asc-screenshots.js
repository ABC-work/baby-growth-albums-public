const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ASC_BASE = 'https://api.appstoreconnect.apple.com';
const KEY_ID = '5W2GQR4KCS';
const ISSUER_ID = 'ea892b9f-f40a-428e-a573-21e20166909c';
const PRIVATE_KEY_PATH = path.resolve('credentials/ios/AuthKey_5W2GQR4KCS.p8');
const APP_STORE_VERSION_ID = '5545c0d2-f47c-4b29-92f2-4361737113e9';
const SCREENSHOT_DISPLAY_TYPE = 'APP_IPHONE_67';
const SCREENSHOT_DIR =
  process.env.ASC_SCREENSHOT_DIR ||
  '/Users/zhangshuhui/Desktop/宝宝相册_iOS_App/宝宝成长相册-AppStore截图/submit';
const SCREENSHOTS = [
  '01-首页-输入出生日期.png',
  '02-成长节点结果.png',
  '03-成长相册详情.png',
  '04-全部相册列表.png',
];

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}

function makeToken() {
  const privateKey = fs.readFileSync(PRIVATE_KEY_PATH, 'utf8');
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'ES256', kid: KEY_ID, typ: 'JWT' };
  const payload = { iss: ISSUER_ID, aud: 'appstoreconnect-v1', iat: now, exp: now + 20 * 60 };
  const signingInput = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(payload))}`;
  const signature = crypto.sign('sha256', Buffer.from(signingInput), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363',
  });
  return `${signingInput}.${signature.toString('base64url')}`;
}

const token = makeToken();

async function asc(method, route, body) {
  const res = await fetch(`${ASC_BASE}${route}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const message = json?.errors?.map((error) => `${error.status} ${error.code}: ${error.detail || error.title}`).join('\n') || text;
    throw new Error(`${method} ${route} failed\n${message}`);
  }
  return json;
}

async function findZhLocalization() {
  const response = await asc(
    'GET',
    `/v1/appStoreVersions/${APP_STORE_VERSION_ID}/appStoreVersionLocalizations?filter[locale]=zh-Hans&limit=10`
  );
  const localization = response.data?.[0];
  if (!localization) {
    throw new Error('No zh-Hans App Store version localization found.');
  }
  return localization.id;
}

async function getOrCreateScreenshotSet(localizationId) {
  const route =
    `/v1/appStoreVersionLocalizations/${localizationId}/appScreenshotSets` +
    `?filter[screenshotDisplayType]=${SCREENSHOT_DISPLAY_TYPE}&include=appScreenshots&limit[appScreenshots]=50`;
  const existing = await asc('GET', route);
  if (existing.data?.[0]) {
    return existing.data[0].id;
  }

  const created = await asc('POST', '/v1/appScreenshotSets', {
    data: {
      type: 'appScreenshotSets',
      attributes: {
        screenshotDisplayType: SCREENSHOT_DISPLAY_TYPE,
      },
      relationships: {
        appStoreVersionLocalization: {
          data: {
            type: 'appStoreVersionLocalizations',
            id: localizationId,
          },
        },
      },
    },
  });
  return created.data.id;
}

async function listScreenshots(setId) {
  const response = await asc(
    'GET',
    `/v1/appScreenshotSets/${setId}/appScreenshots?limit=50&fields[appScreenshots]=fileName,assetDeliveryState`
  );
  return response.data || [];
}

async function uploadScreenshot(setId, filePath) {
  const file = fs.readFileSync(filePath);
  const fileName = path.basename(filePath);
  const md5 = crypto.createHash('md5').update(file).digest('hex');
  const reserved = await asc('POST', '/v1/appScreenshots', {
    data: {
      type: 'appScreenshots',
      attributes: {
        fileName,
        fileSize: file.length,
      },
      relationships: {
        appScreenshotSet: {
          data: {
            type: 'appScreenshotSets',
            id: setId,
          },
        },
      },
    },
  });

  const screenshotId = reserved.data.id;
  for (const operation of reserved.data.attributes.uploadOperations) {
    const headers = Object.fromEntries(operation.requestHeaders.map((header) => [header.name, header.value]));
    const body = file.subarray(operation.offset, operation.offset + operation.length);
    const res = await fetch(operation.url, {
      method: operation.method,
      headers,
      body,
    });
    if (!res.ok) {
      throw new Error(`Upload operation for ${fileName} failed with ${res.status}: ${await res.text()}`);
    }
  }

  await asc('PATCH', `/v1/appScreenshots/${screenshotId}`, {
    data: {
      type: 'appScreenshots',
      id: screenshotId,
      attributes: {
        uploaded: true,
        sourceFileChecksum: md5,
      },
    },
  });
  return screenshotId;
}

async function waitForProcessing(screenshotId) {
  for (let attempt = 1; attempt <= 24; attempt += 1) {
    const response = await asc('GET', `/v1/appScreenshots/${screenshotId}?fields[appScreenshots]=assetDeliveryState,fileName`);
    const state = response.data.attributes.assetDeliveryState?.state;
    console.log(`${response.data.attributes.fileName}: ${state}`);
    if (state === 'COMPLETE') {
      return;
    }
    if (state === 'FAILED') {
      throw new Error(`${response.data.attributes.fileName} processing failed.`);
    }
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
  throw new Error(`Timed out waiting for screenshot ${screenshotId} to process.`);
}

async function main() {
  const localizationId = await findZhLocalization();
  console.log(`zh-Hans localization: ${localizationId}`);
  const setId = await getOrCreateScreenshotSet(localizationId);
  console.log(`${SCREENSHOT_DISPLAY_TYPE} screenshot set: ${setId}`);
  const existingScreenshots = await listScreenshots(setId);

  const uploadedIds = [];
  for (const name of SCREENSHOTS) {
    const filePath = path.join(SCREENSHOT_DIR, name);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing screenshot: ${filePath}`);
    }
    console.log(`Uploading ${name}`);
    uploadedIds.push(await uploadScreenshot(setId, filePath));
  }

  for (const screenshotId of uploadedIds) {
    await waitForProcessing(screenshotId);
  }

  for (const screenshot of existingScreenshots) {
    await asc('DELETE', `/v1/appScreenshots/${screenshot.id}`);
    console.log(`Deleted old screenshot ${screenshot.attributes.fileName}`);
  }

  console.log(`Uploaded ${uploadedIds.length} screenshots.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
