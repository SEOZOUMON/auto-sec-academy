import { createHmac, timingSafeEqual } from "node:crypto";

export const memberCookie = "autosec-member";
const audience = "autosec-member";
const header = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url");
type Claims = { sub: string; aud: string; exp: number };

function signature(value: string) {
  const secret = process.env.AUTOSEC_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) return null;
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function signMemberSession(id: string, expires: number) {
  const claims: Claims = { sub: id, aud: audience, exp: expires };
  const value = `${header}.${Buffer.from(JSON.stringify(claims)).toString("base64url")}`;
  const mac = signature(value);
  return mac ? `${value}.${mac}` : null;
}

export function memberFromCookie(cookie?: string | null) {
  if (!cookie || cookie.length > 512) return null;
  const [type, claims, mac, extra] = cookie.split(".");
  if (type !== header || !claims || !mac || extra !== undefined) return null;
  const expected = signature(`${type}.${claims}`);
  if (!expected || Buffer.byteLength(mac) !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
  try {
    const { sub, aud, exp } = JSON.parse(Buffer.from(claims, "base64url").toString("utf8")) as Claims;
    return aud === audience && typeof sub === "string" && sub.length > 0 &&
      Number.isSafeInteger(exp) && exp > Math.floor(Date.now() / 1000) ? sub : null;
  } catch {
    return null;
  }
}
