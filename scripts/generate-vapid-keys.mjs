#!/usr/bin/env node
// Generates a VAPID key pair for Web Push (raw public key + private scalar, base64url).
// Never commit the private key. Store both as Worker secrets:
//   npx wrangler secret put VAPID_SERVER_PUBLIC_KEY
//   npx wrangler secret put VAPID_SERVER_PRIVATE_KEY
import { generateKeyPairSync } from "node:crypto";

const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
const pubJwk = publicKey.export({ format: "jwk" });
const privJwk = privateKey.export({ format: "jwk" });
const b64url = (value) => Buffer.from(value).toString("base64url");
const rawPublic = Buffer.concat([Buffer.from([4]), Buffer.from(pubJwk.x, "base64url"), Buffer.from(pubJwk.y, "base64url")]);
console.log(JSON.stringify({ publicKey: b64url(rawPublic), privateKey: privJwk.d }, null, 2));
