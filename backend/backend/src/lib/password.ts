import { scrypt as scryptCallback, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 64;
const DUMMY_SALT = "00000000000000000000000000000000";

const deriveKey = (password: string, salt: string): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    scryptCallback(password, salt, KEY_LENGTH, (error, key) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(key);
    });
  });

export const verifyPassword = async (
  password: string,
  passwordHash: string
): Promise<boolean> => {
  const match = /^scrypt\$([a-f\d]{32})\$([a-f\d]{128})$/i.exec(passwordHash);
  const salt = match?.[1] ?? DUMMY_SALT;
  const expectedKey = match
    ? Buffer.from(match[2], "hex")
    : Buffer.alloc(KEY_LENGTH);
  const actualKey = await deriveKey(password, salt);

  return Boolean(match) && timingSafeEqual(actualKey, expectedKey);
};
