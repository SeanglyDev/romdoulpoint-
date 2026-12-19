import bcrypt from "bcryptjs";

export const hashPassword = (p: string) => bcrypt.hash(p, 12);
export const verifyPassword = (p: string, hash: string) => bcrypt.compare(p, hash);

// Used when the email doesn't exist, so the response time looks the same
export const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);