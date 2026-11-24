// src/lib/auth.ts

export function isAdminUser(email?: string | null): boolean {
  const rawEmails = process.env.NEXT_PUBLIC_ADMIN_EMAILS ?? "";
  if (!email || !rawEmails) return false;

  const allowedEmails = rawEmails
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  return allowedEmails.includes(email.trim().toLowerCase());
}