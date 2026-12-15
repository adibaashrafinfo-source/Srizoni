/** How customers reach the shop. Public, non-secret; the owner sets these in the hosting panel. */
export function supportInfo(env: NodeJS.ProcessEnv = process.env) {
  const email = env.SUPPORT_EMAIL?.trim() || null;
  const phone = env.SUPPORT_PHONE?.trim() || null;
  return { email, phone, hours: env.SUPPORT_HOURS?.trim() || null };
}
