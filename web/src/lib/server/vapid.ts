// 서버 전용: PUSH_SECRET 하나에서 웹 푸시(VAPID) 키를 계산한다(키를 따로 보관·전달하지 않기 위해)
import crypto from "node:crypto";

const b64url = (b: Buffer) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export function vapidKeys() {
  const secret = process.env.PUSH_SECRET;
  if (!secret) throw new Error("PUSH_SECRET 없음");
  const priv = crypto.createHmac("sha256", secret).update("nanum-vapid-v1").digest();
  const ecdh = crypto.createECDH("prime256v1");
  ecdh.setPrivateKey(priv);
  return { publicKey: b64url(ecdh.getPublicKey()), privateKey: b64url(priv) };
}
