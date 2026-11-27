import asyncio
import hashlib
import json
from pathlib import Path
import subprocess
import unittest

from playwright.async_api import async_playwright, expect


ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
PAGE = (DIST / "index.html").as_uri()
VIEWPORTS = (320, 1280)
WORKERS_PER_VIEWPORT = 4


class SceneArtworkTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        inventory = json.loads(subprocess.check_output(
            ["node", "tests/scene-artwork-cases.mjs"], cwd=ROOT, encoding="utf-8",
        ))
        cls.cases = inventory["cases"]
        cls.artwork = inventory["artwork"]

    def test_scene_artwork_assets_match_the_static_build(self):
        self.assertTrue(self.cases)
        scene_ids = {case["id"] for case in self.cases}
        self.assertEqual(len(scene_ids), len(self.cases), "Duplicate directory scene")
        self.assertSetEqual(scene_ids, set(self.artwork))
        filenames = {f'{art["file"]}.webp' for art in self.artwork.values()}
        self.assertEqual(len(filenames), len(scene_ids), "Scenes share an image filename")

        for directory in (ROOT / "public" / "scenes", DIST / "scenes"):
            self.assertSetEqual(filenames, {file.name for file in directory.glob("*.webp")}, str(directory))
        digests = set()
        for filename in sorted(filenames):
            source = (ROOT / "public" / "scenes" / filename).read_bytes()
            self.assertTrue(source == (DIST / "scenes" / filename).read_bytes(), filename)
            digest = hashlib.sha256(source).digest()
            self.assertNotIn(digest, digests, f"{filename} duplicates another scene image")
            digests.add(digest)

    def test_scene_artwork_while_playing_offline(self):
        asyncio.run(self.check_offline_scenes())

    async def check_offline_scenes(self):
        self.assertTrue(self.cases)
        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(channel="chrome")
            try:
                results = await asyncio.gather(*(
                    self.check_scenes_at_width(browser, width, self.cases[worker::WORKERS_PER_VIEWPORT])
                    for width in VIEWPORTS
                    for worker in range(WORKERS_PER_VIEWPORT)
                ), return_exceptions=True)
            finally:
                await browser.close()
        failures = [str(result) for result in results if isinstance(result, BaseException)]
        if failures:
            self.fail("\n\n".join(failures))

    async def check_scenes_at_width(self, browser, width, cases):
        context = await browser.new_context(
            offline=True, viewport={"width": width, "height": 844}, reduced_motion="reduce",
        )
        try:
            await context.add_init_script("if (location.protocol === 'file:') localStorage.clear()")
            page = await context.new_page()
            page.set_default_timeout(5000)
            page_errors = []
            page.on("pageerror", lambda error: page_errors.append(str(error)))
            for case in cases:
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
        if pick == 0:
            await self.check_image(page, case["id"], "opening")

        options = page.locator('[data-part="options"]').get_by_role("button")
        await expect(options).to_have_count(len(case["actions"]))
        option = options.nth(pick)
        await expect(option).to_contain_text(action["label"])
        await option.click()
        await expect(page.locator('[data-part="feedback-text"]')).to_have_text(action["outcome"])
        await self.check_image(page, action["result"], "result")

        if action["continuation"]:
            await page.locator('[data-part="continuation"]').get_by_role("button").click()
            await self.check_image(page, action["continuation"], "continuation")
        if action["comparison"]:
            await page.locator('[data-part="related-experience"]').get_by_role("button").first.click()
            await self.check_image(page, action["comparison"], "related comparison")

    async def check_image(self, page, scene_id, phase):
        artwork = self.artwork[scene_id]
        label = f"{phase} · expected artwork for {scene_id}"
        figure = page.locator('[data-part="scene-image"]')
        image = figure.get_by_role("img")
        await expect(figure.get_by_text("情境插图", exact=True), label).to_be_visible()
        await expect(image, label).to_be_visible()
        await expect(image, label).to_have_attribute("src", f'./scenes/{artwork["file"]}.webp')
        self.assertTrue(artwork["alt"].strip(), label)
        await expect(image, label).to_have_attribute("alt", artwork["alt"])
        size = await image.evaluate(
            "async image => { await image.decode(); return [image.naturalWidth, image.naturalHeight]; }"
        )
        self.assertEqual(size, [1080, 720], label)
