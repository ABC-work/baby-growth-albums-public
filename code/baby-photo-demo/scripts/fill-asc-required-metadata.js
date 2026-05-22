const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ASC_BASE = 'https://api.appstoreconnect.apple.com';
const KEY_ID = '5W2GQR4KCS';
const ISSUER_ID = 'ea892b9f-f40a-428e-a573-21e20166909c';
const PRIVATE_KEY_PATH = path.resolve('credentials/ios/AuthKey_5W2GQR4KCS.p8');
const APP_ID = '6765923442';
const APP_INFO_ID = '660f0b4d-015a-4a66-bb00-258266d3c960';
const APP_STORE_VERSION_ID = '5545c0d2-f47c-4b29-92f2-4361737113e9';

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
    const message = json?.errors
      ?.map((error) => `${error.status} ${error.code}: ${error.detail || error.title}`)
      .join('\n') || text;
    throw new Error(`${method} ${route} failed\n${message}`);
  }
  return json;
}

async function main() {
  await asc('PATCH', `/v1/apps/${APP_ID}`, {
    data: {
      type: 'apps',
      id: APP_ID,
      attributes: {
        contentRightsDeclaration: 'DOES_NOT_USE_THIRD_PARTY_CONTENT',
      },
    },
  });
  console.log('Set content rights declaration.');

  await asc('PATCH', `/v1/appInfos/${APP_INFO_ID}`, {
    data: {
      type: 'appInfos',
      id: APP_INFO_ID,
      relationships: {
        primaryCategory: {
          data: {
            type: 'appCategories',
            id: 'PHOTO_AND_VIDEO',
          },
        },
      },
    },
  });
  console.log('Set primary category to PHOTO_AND_VIDEO.');

  await asc('PATCH', `/v1/appStoreVersions/${APP_STORE_VERSION_ID}`, {
    data: {
      type: 'appStoreVersions',
      id: APP_STORE_VERSION_ID,
      attributes: {
        copyright: '2026 Zhang Shuhui',
        usesIdfa: false,
      },
    },
  });
  console.log('Set copyright and IDFA declaration.');

  const reviewDetail = await asc('POST', '/v1/appStoreReviewDetails', {
    data: {
      type: 'appStoreReviewDetails',
      attributes: {
        contactFirstName: 'Shuhui',
        contactLastName: 'Zhang',
        contactPhone: '+8613800000000',
        contactEmail: '939772708@qq.com',
        demoAccountName: null,
        demoAccountPassword: null,
        demoAccountRequired: false,
        notes:
          '本 App 面向父母或监护人使用，不面向儿童直接使用，也不是儿童内容或儿童社交应用。照片权限仅用于用户主动选择照片、读取拍摄日期，并在本机生成成长节点相册。应用不会自动扫描相册，也不会在未经用户操作的情况下自动上传宝宝照片。首版不提供云同步、微信登录、手机号登录或线上家庭邀请功能。',
      },
      relationships: {
        appStoreVersion: {
          data: {
            type: 'appStoreVersions',
            id: APP_STORE_VERSION_ID,
          },
        },
      },
    },
  });
  console.log(`Created app review detail: ${reviewDetail.data.id}`);

  await asc('PATCH', `/v1/ageRatingDeclarations/${APP_STORE_VERSION_ID}`, {
    data: {
      type: 'ageRatingDeclarations',
      id: APP_STORE_VERSION_ID,
      attributes: {
        alcoholTobaccoOrDrugUseOrReferences: 'NONE',
        contests: 'NONE',
        gambling: false,
        gamblingSimulated: 'NONE',
        medicalOrTreatmentInformation: 'NONE',
        profanityOrCrudeHumor: 'NONE',
        sexualContentGraphicAndNudity: 'NONE',
        sexualContentOrNudity: 'NONE',
        horrorOrFearThemes: 'NONE',
        matureOrSuggestiveThemes: 'NONE',
        unrestrictedWebAccess: false,
        violenceCartoonOrFantasy: 'NONE',
        violenceRealisticProlongedGraphicOrSadistic: 'NONE',
        violenceRealistic: 'NONE',
        kidsAgeBand: null,
        gunsOrOtherWeapons: 'NONE',
        parentalControls: false,
        healthOrWellnessTopics: false,
        ageAssurance: false,
        messagingAndChat: false,
        advertising: false,
        lootBox: false,
        userGeneratedContent: false,
      },
    },
  });
  console.log('Set age rating declaration.');
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
