import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readlink,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, onTestFinished, test } from "vitest";
import { copyContents } from "~/util/copy.js";

describe("copyContents", () => {
  async function tempRoot(): Promise<string> {
    const root = await mkdtemp(join(tmpdir(), "vpr-copy-test-"));
    onTestFinished(() => rm(root, { recursive: true, force: true }));
    return root;
  }

  test("copies nested files, dotfiles and junk files", async () => {
    const root = await tempRoot();
    const src = join(root, "src");
    await mkdir(join(src, "a", "b"), { recursive: true });
    await writeFile(join(src, "a", "b", "file.txt"), "nested");
    await writeFile(join(src, ".hidden"), "dot");
    await writeFile(join(src, ".DS_Store"), "junk");

    const dest = join(root, "dest");
    await copyContents(src, dest);

    expect(await readFile(join(dest, "a", "b", "file.txt"), "utf8")).toBe(
      "nested",
    );
    expect(await readFile(join(dest, ".hidden"), "utf8")).toBe("dot");
    expect(await readFile(join(dest, ".DS_Store"), "utf8")).toBe("junk");
  });

  test("overwrites existing files in the destination", async () => {
    const root = await tempRoot();
    const src = join(root, "src");
    const dest = join(root, "dest");
    await mkdir(src, { recursive: true });
    await mkdir(dest, { recursive: true });
    await writeFile(join(src, "file.txt"), "new");
    await writeFile(join(dest, "file.txt"), "old");
    await writeFile(join(dest, "keep.txt"), "keep");

    await copyContents(src, dest);

    expect(await readFile(join(dest, "file.txt"), "utf8")).toBe("new");
    expect(await readFile(join(dest, "keep.txt"), "utf8")).toBe("keep");
  });

  test.skipIf(process.platform === "win32")(
    "keeps relative symlink targets",
    async () => {
      const root = await tempRoot();
      const src = join(root, "src");
      await mkdir(join(src, "target"), { recursive: true });
      await writeFile(join(src, "target", "file.txt"), "linked");
      await symlink("target", join(src, "link"));

      const dest = join(root, "dest");
      await copyContents(src, dest);

      expect((await lstat(join(dest, "link"))).isSymbolicLink()).toBe(true);
      expect(await readlink(join(dest, "link"))).toBe("target");
      expect(await readFile(join(dest, "link", "file.txt"), "utf8")).toBe(
        "linked",
      );
    },
  );
});
