const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ASC_BASE = 'https://api.appstoreconnect.apple.com';
const KEY_ID = '5W2GQR4KCS';
const ISSUER_ID = 'ea892b9f-f40a-428e-a573-21e20166909c';
const PRIVATE_KEY_PATH = path.resolve('credentials/ios/AuthKey_5W2GQR4KCS.p8');
const APP_ID = '6765923442';
const BASE_TERRITORY = 'USA';

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}

function makeToken() {
  const privateKey = fs.readFileSync(PRIVATE_KEY_PATH, 'utf8');
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'ES256', kid: KEY_ID, typ: 'JWT' };
  const payload = { iss: ISSUER_ID, aud: 'appstoreconnect-v1', iat: now, exp: now + 20 * 60 };
  const input = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(payload))}`;
  const signature = crypto.sign('sha256', Buffer.from(input), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363',
  });
  return `${input}.${signature.toString('base64url')}`;
}

async function asc(method, route, body) {
  const res = await fetch(`${ASC_BASE}${route}`, {
    method,
    headers: {
      Authorization: `Bearer ${makeToken()}`,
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

async function main() {
  const points = await asc('GET', `/v1/apps/${APP_ID}/appPricePoints?filter[territory]=${BASE_TERRITORY}&limit=200`);
  const freePoint = points.data.find((point) => point.attributes.customerPrice === '0.0');
  if (!freePoint) {
    throw new Error('Could not find a free app price point.');
  }

  await asc('POST', '/v1/appPriceSchedules', {
    data: {
      type: 'appPriceSchedules',
      attributes: {},
      relationships: {
        app: {
          data: {
            type: 'apps',
            id: APP_ID,
          },
        },
        baseTerritory: {
          data: {
            type: 'territories',
            id: BASE_TERRITORY,
          },
        },
        manualPrices: {
          data: [
            {
              type: 'appPrices',
              id: '${free-price-usa}',
            },
          ],
        },
      },
    },
    included: [
      {
        type: 'appPrices',
        id: '${free-price-usa}',
        attributes: {
          startDate: null,
          endDate: null,
        },
        relationships: {
          appPricePoint: {
            data: {
              type: 'appPricePoints',
              id: freePoint.id,
            },
          },
        },
      },
    ],
  });

  console.log(`Set app pricing to free using ${BASE_TERRITORY} price point ${freePoint.id}.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
