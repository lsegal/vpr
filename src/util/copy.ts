import { cp } from "node:fs/promises";

/**
 * Recursively copies `src` into `dest`, overwriting existing files and
 * including dotfiles. Symlinks are copied as-is (relative targets stay
 * relative) so staged checkouts keep working links such as pnpm's
 * node_modules layout.
 */
export async function copyContents(src: string, dest: string): Promise<void> {
  await cp(src, dest, {
    recursive: true,
    force: true,
    errorOnExist: false,
    verbatimSymlinks: true,
  });
}
