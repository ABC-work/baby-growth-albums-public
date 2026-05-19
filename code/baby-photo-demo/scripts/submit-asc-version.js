const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ASC_BASE = 'https://api.appstoreconnect.apple.com';
const KEY_ID = '5W2GQR4KCS';
const ISSUER_ID = 'ea892b9f-f40a-428e-a573-21e20166909c';
const PRIVATE_KEY_PATH = path.resolve('credentials/ios/AuthKey_5W2GQR4KCS.p8');
const APP_STORE_VERSION_ID = '5545c0d2-f47c-4b29-92f2-4361737113e9';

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
    const message = json?.errors
      ?.map((error) => {
        const pointer = error.source?.pointer ? ` (${error.source.pointer})` : '';
        return `${error.status} ${error.code}: ${error.detail || error.title}${pointer}`;
      })
      .join('\n') || text;
    throw new Error(`${method} ${route} failed\n${message}`);
  }
  return json;
}

async function main() {
  const versionWithApp = await asc('GET', `/v1/appStoreVersions/${APP_STORE_VERSION_ID}?include=app`);
  const appId = versionWithApp.data.relationships.app.data.id;
  console.log(`App resource: ${appId}`);

  const submission = await asc('POST', '/v1/reviewSubmissions', {
    data: {
      type: 'reviewSubmissions',
      attributes: {
        platform: 'IOS',
      },
      relationships: {
        app: {
          data: {
            type: 'apps',
            id: appId,
          },
        },
      },
    },
  });
  console.log(`Created reviewSubmission: ${submission.data.id}`);

  await asc('POST', '/v1/reviewSubmissionItems', {
    data: {
      type: 'reviewSubmissionItems',
      relationships: {
        reviewSubmission: {
          data: {
            type: 'reviewSubmissions',
            id: submission.data.id,
          },
        },
        appStoreVersion: {
          data: {
            type: 'appStoreVersions',
            id: APP_STORE_VERSION_ID,
          },
        },
      },
    },
  });
  console.log('Added App Store version to review submission.');

  const submitted = await asc('PATCH', `/v1/reviewSubmissions/${submission.data.id}`, {
    data: {
      type: 'reviewSubmissions',
      id: submission.data.id,
      attributes: {
        submitted: true,
      },
    },
  });
  console.log(`Review submission state: ${submitted.data.attributes.state}`);

  const version = await asc(
    'GET',
    `/v1/appStoreVersions/${APP_STORE_VERSION_ID}?fields[appStoreVersions]=appStoreState,versionString`
  );
  console.log(`Version ${version.data.attributes.versionString}: ${version.data.attributes.appStoreState}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
