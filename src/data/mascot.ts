/**
 * Narrator mascot art for the knowledge dialogue. Transparent PNG or WebP, roughly 600 px tall, character facing
 * right. Add files to public/mascot/ and list them here by expression or pose, for example:
 *   default: "/mascot/default.webp", happy: "/mascot/happy.webp", thinking: "/mascot/thinking.webp"
 * Empty until the art is delivered: the dialogue then shows no mascot at all.
 */
export const mascotArt: { default?: string } & Record<string, string | undefined> = {};
