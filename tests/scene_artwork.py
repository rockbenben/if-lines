import asyncio
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import unittest
from urllib.parse import urljoin
from urllib.request import urlopen

from playwright.async_api import async_playwright, expect


ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
PAGE = (DIST / "index.html").as_uri()
VIEWPORTS = (320, 1280)
COMPACT_SUFFIX = "-w832-q78.webp"
THUMBNAIL_SUFFIX = "-w384-q78.webp"


def compact_scene_filename(original):
    return original.removesuffix(".webp") + COMPACT_SUFFIX


def thumbnail_scene_filename(original):
    return original.removesuffix(".webp") + THUMBNAIL_SUFFIX


def built_scene_images():
    images = {}
    for path in (DIST / "scenes").glob("*.webp"):
        if path.name.endswith((COMPACT_SUFFIX, THUMBNAIL_SUFFIX)):
            continue
        name = re.fullmatch(r"(.+)-[A-Za-z0-9_-]{16}\.webp", path.name)
        if not name or name[1] in images:
            raise AssertionError(f"Expected one hashed file for each scene image: {path.name}")
        images[name[1]] = path
    return images


class SceneArtworkTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        inventory = json.loads(subprocess.check_output(
            ["node", "tests/scene-artwork-cases.mjs"], cwd=ROOT, encoding="utf-8",
        ))
        cls.cases = inventory["cases"]
        cls.artwork = inventory["artwork"]
        cls.images = built_scene_images()

    def test_scene_artwork_assets_match_the_static_build(self):
        self.assertTrue(self.cases)
        scene_ids = {case["id"] for case in self.cases}
        self.assertEqual(len(scene_ids), len(self.cases), "Duplicate directory scene")
        self.assertSetEqual(scene_ids, set(self.artwork))
        variants = [art[key] for art in self.artwork.values() for key in ("cover", "ending", "selection") if key in art]
        filenames = {f'{art["file"]}.webp' for art in [*self.artwork.values(), *variants]}
        self.assertEqual(len(filenames), len(scene_ids) + len(variants), "Scenes share an image filename")

        source_dir = ROOT / "src" / "assets" / "scenes"
        self.assertSetEqual(filenames, {file.name for file in source_dir.glob("*.webp")})
        self.assertSetEqual(filenames, {f"{file}.webp" for file in self.images})
        digests = set()
        for filename in sorted(filenames):
            source = (source_dir / filename).read_bytes()
            original = self.images[Path(filename).stem]
            self.assertEqual(source, original.read_bytes(), filename)
            compact = original.with_name(compact_scene_filename(original.name))
            self.assertLess(compact.stat().st_size, len(source), filename)
            thumbnail = original.with_name(thumbnail_scene_filename(original.name))
            self.assertLess(thumbnail.stat().st_size, compact.stat().st_size, filename)
            digest = hashlib.sha256(source).digest()
            self.assertNotIn(digest, digests, f"{filename} duplicates another scene image")
            digests.add(digest)

    def test_static_entry_references_versioned_assets(self):
        html = (DIST / "index.html").read_text(encoding="utf-8")
        self.assertNotRegex(html, r"<style\b|<script\b(?![^>]*\bsrc=)")
        for stem, extension in (("style", "css"), ("startup", "js"), ("index", "js"), ("offline", "js")):
            asset, = (DIST / "assets").glob(f"{stem}-*.{extension}")
            self.assertRegex(asset.name, rf"-[A-Za-z0-9_-]{{16}}\.{extension}$")
            if stem in ("style", "startup"):
                self.assertIn(f'"./assets/{asset.name}"', html)
            else:
                self.assertNotIn(asset.name, html)
        self.assertEqual(len(re.findall(r'<script\b', html)), 1)

        cache = json.loads((DIST / "edgeone.json").read_text(encoding="utf-8"))
        cache_control = {
            rule["source"]: header["value"]
            for rule in cache["headers"]
            for header in rule["headers"]
            if header["key"] == "Cache-Control"
        }
        for path in ("/", "/index.html"):
            self.assertIn("must-revalidate", cache_control[path])
        for path in ("/assets/*", "/scenes/*.webp"):
            self.assertEqual(cache_control[path], "public, max-age=31536000, immutable")

    def test_node_preview_serves_packaged_release_files(self):
        expected = {
            "favicon.ico": "image/x-icon",
            "social-preview.png": "image/png",
            "edgeone.json": "application/json",
            "LICENSE": "text/plain",
            "THIRD-PARTY-NOTICES.txt": "text/plain",
        }
        with subprocess.Popen(
            ["node", "server/start.mjs"],
            cwd=ROOT,
            env={**os.environ, "HOST": "127.0.0.1", "PORT": "0"},
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding="utf-8",
        ) as server:
            try:
                startup = server.stdout.readline().strip()
                port = re.fullmatch(r"Listening on port (\d+)", startup)
                self.assertIsNotNone(port, startup)
                for filename, content_type in expected.items():
                    with self.subTest(filename=filename), urlopen(
                        f"http://127.0.0.1:{port[1]}/{filename}", timeout=5,
                    ) as response:
                        self.assertEqual(response.status, 200)
                        self.assertEqual(response.headers.get_content_type(), content_type)
                        self.assertEqual(response.read(), (DIST / filename).read_bytes())
            finally:
                server.terminate()

    def test_scene_artwork_while_playing_offline(self):
        asyncio.run(self.check_offline_scenes())

    async def check_offline_scenes(self):
        self.assertTrue(self.cases)
        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(channel="chrome")
            try:
                # Reuse one page per viewport to limit concurrent navigation and image decoding.
                results = await asyncio.gather(*(
                    self.check_scenes_at_width(browser, width)
                    for width in VIEWPORTS
                ), return_exceptions=True)
            finally:
                await browser.close()
        failures = [str(result) for result in results if isinstance(result, BaseException)]
        if failures:
            self.fail("\n\n".join(failures))

    async def check_scenes_at_width(self, browser, width):
        context = await browser.new_context(
            offline=True, viewport={"width": width, "height": 844}, reduced_motion="reduce",
        )
        try:
            await context.add_init_script("if (location.protocol === 'file:') localStorage.clear()")
            page = await context.new_page()
            page.set_default_timeout(5000)
            page_errors = []
            page.on("pageerror", lambda error: page_errors.append(str(error)))
            for case in self.cases:
                for pick, action in enumerate(case["actions"]):
                    try:
                        await self.check_action(page, case, pick, action)
                        self.assertFalse(page_errors, "\n".join(page_errors))
                    except Exception as error:
                        raise AssertionError(f'{width}px · {case["id"]}:{pick}\n{error}') from error
        finally:
            await context.close()

    async def check_action(self, page, case, pick, action):
        await page.goto(PAGE, wait_until="domcontentloaded")
        await page.get_by_role("searchbox").fill(case["title"])
        await page.locator(f'[data-entry="{case["id"]}"]:visible').click()
        if profile := action.get("profile"):
            if "selection" in self.artwork[case["id"]]:
                await self.check_image(page, case["id"], "person selection", variant="selection")
            await page.locator('[data-part="perspectives"]').get_by_role("button", name=re.compile(profile["name"])).click()
            await self.check_image(page, profile["artwork"], "person opening")
        elif pick == 0:
            await self.check_image(page, case["id"], "opening")

        options = page.locator('[data-part="options"]').get_by_role("button")
        if profile:
            person_actions = [item for item in case["actions"] if item.get("profile") == profile]
            await expect(options).to_have_count(len(person_actions))
            option = options.nth(person_actions.index(action))
        else:
            await expect(options).to_have_count(len(case["actions"]))
            option = options.nth(pick)
        await expect(option).to_contain_text(action["label"])
        await option.click()
        await expect(page.locator('[data-part="feedback-text"]')).to_have_text(action["outcome"])
        await self.check_image(page, action["result"], "result", ending=action["ending"])

        context = page.locator('[data-part="context"] p')
        if action["continuation"]:
            await page.locator('[data-part="continuation"]').get_by_role("button").click()
            await expect(context).to_have_text(action["continuationOpening"])
            await self.check_image(page, action["continuation"], "continuation")
        if comparison := action["comparison"]:
            await page.locator('[data-part="related-experience"]').click()
            await expect(context).to_have_text(comparison["opening"])
            await self.check_image(page, comparison["start"], "related opening")
            await options.first.click()
            await self.check_image(page, comparison["result"], "related result", ending=comparison["ending"])

    async def check_image(self, page, scene_id, phase, ending=False, variant=None):
        artwork = self.artwork[scene_id]
        if variant:
            artwork = artwork[variant]
        elif ending:
            artwork = artwork.get("ending", artwork)
        label = f"{phase} · expected artwork for {scene_id}"
        figure = page.locator('[data-part="scene-image"]')
        image = figure.get_by_role("img")
        await expect(figure.get_by_text("情境插图", exact=True), label).to_be_visible()
        await expect(image, label).to_be_visible()
        filename = self.images[artwork["file"]].name
        await expect(image, label).to_have_attribute("src", urljoin(page.url, f"scenes/{filename}"))
        self.assertTrue(artwork["alt"].strip(), label)
        await expect(image, label).to_have_attribute("alt", artwork["alt"])
        size = await image.evaluate(
            "async image => { await image.decode(); return [image.currentSrc, image.naturalWidth, image.naturalHeight]; }"
        )
        expected = compact_scene_filename(filename) if await page.evaluate("innerWidth < 832") else filename
        self.assertEqual(size[0], urljoin(page.url, f"scenes/{expected}"), label)
        self.assertGreater(size[2], 0, label)
        self.assertAlmostEqual(size[1] / size[2], 1.5, places=2, msg=label)
