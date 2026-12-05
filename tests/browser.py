from datetime import datetime, timedelta, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import copytree
from tempfile import TemporaryDirectory
from threading import Event, Thread
import json
import re
import subprocess
import unittest
from urllib.parse import parse_qs, urljoin, urlsplit

from playwright.sync_api import expect, sync_playwright
from scene_artwork import SceneArtworkTests, built_scene_images, compact_scene_filename, thumbnail_scene_filename


DIST = Path(__file__).resolve().parents[1] / "dist"
PAGE = (DIST / "index.html").as_uri()
STORAGE_KEY = "ling-zou-yi-cheng:playthrough"
CAMPUS_QUESTION = "第一次去外地上大学，家里送到哪儿？"


class TrialTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        raw_titles = subprocess.check_output(
            [
                "node",
                "-e",
                "import('./src/data.ts').then(({ scenes }) => console.log(JSON.stringify(Object.fromEntries(Object.entries(scenes).map(([k, v]) => [k, v.play?.title ?? v.title])))))",
            ],
            cwd=Path(__file__).resolve().parents[1],
            text=True,
            encoding="utf-8",
        )
        cls.scene_titles = json.loads(raw_titles)
        cls.scene_images = built_scene_images()
        cls.playwright = sync_playwright().start()
        cls.addClassCleanup(cls.playwright.stop)
        cls.browser = cls.playwright.chromium.launch(channel="chrome")
        cls.addClassCleanup(cls.browser.close)

    def setUp(self):
        self.page = self.browser.new_page()
        self.page.set_default_timeout(5000)
        self.addCleanup(self.page.close)
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def part(self, name):
        return self.page.locator(f'[data-part="{name}"]')

    def action(self, name):
        return self.page.locator(f'[data-action="{name}"]')

    def choose(self, index):
        if self.part("question").text_content() == CAMPUS_QUESTION and self.part("perspectives").is_visible():
            self.part("perspectives").get_by_role("button").nth(index).click()
            index = 0
        self.part("options").get_by_role("button").nth(index).click()

    def test_campus_perspectives_keep_all_three_routes_reachable(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.open_entry("大学与深造", "firstCampusTrip")
        people = self.part("perspectives").get_by_role("button")
        expect(people).to_have_count(3)
        expect(self.part("question")).to_have_text(CAMPUS_QUESTION)
        self.expect_scene_image("firstCampusTrip-selection")
        self.page.keyboard.press("2")
        self.expect_scene_image("askCampusDirections-brothers")
        expect(self.part("options").get_by_role("button")).to_have_count(1)
        self.page.reload()
        expect(self.part("story-byline")).to_contain_text("哥哥能陪同的新生")
        self.choose(0)
        self.choose(0)
        expect(self.action("compare-perspectives")).to_have_count(0)
        self.advance()
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("你们一起吃了饭")
        self.action("compare-perspectives").click()
        compare = self.page.get_by_role("navigation", name="对照人物走法")
        expect(compare.get_by_role("button")).to_have_count(3)
        compare.get_by_role("button", name=re.compile("去看邓程元")).click()
        self.expect_scene_image("campusParcelOfficeClosed")
        self.choose(0)
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("第一晚，你有了被子盖")
        self.action("compare-perspectives").click()
        compare.get_by_role("button", name=re.compile("去看和室友同车的新生")).click()
        self.expect_scene_image("firstCampusTrip")
        self.choose(0)
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("室友就在出站口等你")
        self.page.reload()
        self.action("compare-perspectives").click()
        expect(compare.get_by_role("button", name=re.compile("去看哥哥能陪同的新生"))).to_be_visible()
        expect(compare.get_by_role("button", name=re.compile("去看邓程元"))).to_be_visible()

    def review_canvas_node(self, node):
        node.locator("..").locator(".flow-node-review").click()

    def expect_immersive_heading(self):
        heading = self.page.locator(".story-heading")
        expect(heading).not_to_contain_text(re.compile(r"第\s*\d+\s*步|已走\s*\d+\s*步|另一个开局|这一幕的结果"))

    def open_stage_menu(self):
        if self.part("stage-drawer").count() == 0:
            self.action("stage-menu").click()

    def close_stage_menu(self):
        drawer = self.part("stage-drawer")
        if drawer.count() > 0:
            drawer.get_by_role("button", name="关闭菜单").click()
            expect(drawer).to_have_count(0)
        records_drawer = self.part("records-drawer")
        if records_drawer.count() > 0:
            records_drawer.get_by_role("button", name="关闭手记").click()

    def quick(self, name):
        self.open_stage_menu()
        return self.page.locator(f'[data-quick="{name}"]')

    def open_canvas_more(self, flow_map):
        btn = flow_map.locator('[data-canvas-action="more-controls"]')
        panel = flow_map.locator(".flow-map-more-panel")
        if btn.count() and not panel.is_visible():
            btn.click()
            expect(panel).to_be_visible()

    def open_tools(self):
        self.open_stage_menu()

    def open_drawer_section(self, part):
        self.open_stage_menu()
        section = self.part(part)
        if section.get_attribute("open") is None:
            section.locator(":scope > summary").click()

    def open_records(self):
        records_btn = self.action("records")
        if records_btn.count() > 0:
            if self.part("records-drawer").count() == 0:
                records_btn.click()
        else:
            self.open_drawer_section("journal")

    def advance(self):
        self.close_stage_menu()
        self.part("continuation").get_by_role("button").click()

    def revise_campus_route(self):
        self.open_tools()
        self.part("navigation").get_by_text("回看路线", exact=True).click()
        first_step = self.part("history").locator(":scope > li").first
        first_step.locator("details > summary").first.click()
        expect(first_step.get_by_text("爸爸最终只送你到市区的高铁站", exact=False)).to_be_visible()
        first_step.get_by_role("button", name="改选：让哥哥陪我到学校").click()

    def expect_scene_image(self, scene):
        figure = self.part("scene-image")
        picture = figure.get_by_role("img")
        expect(figure.get_by_text("情境插图")).to_be_visible()
        filename = self.scene_images[scene].name
        expect(picture).to_have_attribute("src", urljoin(self.page.url, f"scenes/{filename}"))
        self.page.wait_for_function("img => img.complete && img.naturalWidth > 0", arg=picture.element_handle())

    def open_entry(self, stage, entry):
        self.page.get_by_role("searchbox").fill(self.scene_titles[entry])
        self.page.locator(f'[data-entry="{entry}"]').click()

    def test_offline_campus_route_comparison_and_reload(self):
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.assertEqual(self.page.locator("[data-pack]").count(), 35)
        self.page.locator('[data-pack="campus"]').click()
        self.expect_scene_image("firstCampusTrip-selection")
        self.choose(0)
        expect(self.part("question")).to_have_text("出了站，怎么去学校？")
        self.expect_scene_image("campusRideFromStation")
        expect(self.part("feedback-text")).not_to_contain_text("室友就在出站口等你")
        evidence_button = self.action("step-evidence")
        evidence_button.click()
        expect(self.part("step-evidence").locator("summary")).to_be_focused()
        expect(self.part("step-links")).to_contain_text("准室友坐同一趟高铁")
        self.page.keyboard.press("Escape")
        expect(self.part("stage-drawer")).to_have_count(0)
        expect(evidence_button).to_be_focused()
        expect(self.part("continuation")).to_have_count(0)
        expect(self.part("options").get_by_role("button").first).to_be_visible()
        self.page.keyboard.press("1")
        expect(self.part("question")).to_have_text("到学校了")
        expect(self.part("feedback-text")).to_contain_text("室友就在出站口等你")
        expect(self.part("feedback-text")).not_to_contain_text("跟着人群出站，到出口找室友")
        expect(self.part("options").get_by_role("button")).to_have_count(0)
        expect(self.part("navigation")).to_have_count(0)
        expect(self.part("ending")).to_have_count(0)
        expect(self.page.get_by_role("heading", name="没课的时候，你想做什么？")).to_have_count(0)
        expect(self.part("continuation")).to_have_count(0)
        expect(self.part("journey-end")).to_be_visible()
        evidence_button.click()
        expect(self.part("step-links").get_by_role("link").first).to_be_visible()
        expect(self.part("step-links")).to_contain_text("在出站口与室友会合")
        self.page.keyboard.press("Escape")
        expect(self.part("stage-drawer")).to_have_count(0)
        self.revise_campus_route()
        expect(self.part("question")).to_have_text("跟哥哥在校园转了一圈，认不出回宿舍的路")
        self.expect_scene_image("askCampusDirections-brothers")
        expect(self.part("continuation")).to_have_count(0)
        expect(self.part("comparison")).to_have_count(0)
        self.choose(0)
        expect(self.part("question")).to_have_text("回到宿舍")
        expect(self.part("feedback-text")).to_contain_text("学长给你们指出了回宿舍的路")
        self.open_tools()
        self.part("ending").locator("summary").click()
        expect(self.part("ending").get_by_text("学长给你们指出了回宿舍的路", exact=False)).to_be_visible()
        expect(self.part("ending")).not_to_contain_text("第二天离开")
        for text in self.part("feedback-text").all_text_contents():
            self.assertNotIn("青岛", text)
            self.assertNotIn("{{", text)
        self.page.reload()
        expect(self.part("question")).to_have_text("回到宿舍")
        self.expect_scene_image("askCampusDirections-brothers")
        self.open_tools()
        self.part("comparison").locator("summary").click()
        self.action("switch-route").click()
        expect(self.part("feedback-text")).to_contain_text("室友就在出站口等你")

    def test_directory_url_survives_reload_without_losing_story_progress(self):
        self.page.context.set_offline(True)
        self.page.goto(PAGE + "?from=offline-test")
        masthead = self.page.locator(".masthead")
        search = masthead.get_by_role("button", name="搜索经历", exact=True)
        search.click()
        expect(self.page.get_by_role("searchbox")).to_be_focused()
        self.page.locator('[data-pack="campus"]').click()
        self.choose(0)
        expect(self.part("question")).to_have_text("出了站，怎么去学校？")
        story_url = self.page.url
        self.assertEqual(parse_qs(urlsplit(story_url).query), {"from": ["offline-test"], "view": ["story"]})
        saved = self.page.evaluate("key => localStorage.getItem(key)", STORAGE_KEY)

        self.action("entries").click()
        expect(self.part("directory-hero")).to_be_visible()
        self.assertEqual(parse_qs(urlsplit(self.page.url).query), {"from": ["offline-test"]})
        self.page.reload()
        expect(self.part("directory-hero")).to_be_visible()
        self.assertEqual(self.page.evaluate("key => localStorage.getItem(key)", STORAGE_KEY), saved)

        resume = masthead.get_by_role("button", name="继续上次的情境", exact=True)
        expect(resume.get_by_text("出了站，怎么去学校？", exact=True)).to_be_visible()
        expect(resume).to_have_accessible_description("出了站，怎么去学校？")
        self.assertAlmostEqual(
            resume.evaluate("el => el.getBoundingClientRect().top + el.offsetHeight / 2"),
            search.evaluate("el => el.getBoundingClientRect().top + el.offsetHeight / 2"),
            delta=1,
        )
        resume.click()
        expect(self.part("question")).to_have_text("出了站，怎么去学校？")
        self.assertEqual(self.page.url, story_url)
        self.page.reload()
        expect(self.part("question")).to_have_text("出了站，怎么去学校？")

        self.page.goto(PAGE)
        expect(self.part("directory-hero")).to_be_visible()
        self.assertEqual(self.page.url, PAGE)
        self.assertEqual(self.page.evaluate("key => localStorage.getItem(key)", STORAGE_KEY), saved)

        self.page.goto(PAGE + "?view=directory")
        expect(self.part("directory-hero")).to_be_visible()
        expect(self.page).to_have_url(PAGE)

    def test_browser_back_and_forward_keep_directory_search_and_story_progress(self):
        page = self.page
        page.context.set_offline(True)
        page.goto(PAGE)
        page.get_by_role("button", name="搜索经历", exact=True).click()
        search = page.get_by_role("searchbox")
        search.fill("大学与深造")
        page.locator('[data-pack="college"]').click()
        picker = page.locator(".track-picker")
        expect(picker).to_be_visible()
        picker.get_by_role("button", name="转系、重修，还是和家里谈退学", exact=False).click()
        self.choose(0)
        result = self.part("feedback-text")
        expect(result).to_be_visible()
        outcome = result.inner_text()

        page.go_back()
        expect(picker).to_be_visible()
        page.go_back()
        expect(search).to_have_value("大学与深造")
        page.go_forward()
        expect(picker).to_be_visible()
        page.go_forward()
        expect(result).to_have_text(outcome)
        self.action("entries").click()
        expect(search).to_have_value("大学与深造")

    def test_starting_another_route_keeps_first_unfinished_progress_after_reload(self):
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.choose(0)
        expect(self.part("question")).to_have_text("出了站，怎么去学校？")

        self.action("entries").click()
        self.open_entry("大学与深造", "collegeTime")
        expect(self.part("question")).to_have_text("没课的时候，你想做什么？")
        self.page.reload()
        expect(self.part("question")).to_have_text("没课的时候，你想做什么？")

        self.action("entries").click()
        self.page.reload()
        masthead_actions = self.page.locator(".masthead-actions")
        resume = masthead_actions.get_by_role("button", name="继续上次的情境", exact=True)
        expect(masthead_actions.locator(".btn")).to_have_count(1)
        expect(resume).to_have_accessible_description("没课的时候，你想做什么？")
        resume.press("Enter")
        expect(self.part("question")).to_have_text("没课的时候，你想做什么？")

        self.page.get_by_role("button", name="继续 · 出了站，怎么去学校？").click()
        expect(self.part("question")).to_have_text("出了站，怎么去学校？")
        expect(self.part("feedback-text")).to_contain_text("爸爸最终只送你到市区的高铁站")
        self.choose(0)
        expect(self.part("question")).to_have_text("到学校了")

        self.page.evaluate("""key => {
            const snapshot = JSON.parse(localStorage.getItem(key));
            Object.assign(snapshot.privateContent, { pack: null, path: [] });
            localStorage.setItem(key, JSON.stringify(snapshot));
        }""", STORAGE_KEY)
        self.page.goto(PAGE)
        expect(masthead_actions.locator(".btn")).to_have_count(1)
        expect(resume).to_have_accessible_description("没课的时候，你想做什么？")
        resume.click()
        expect(self.part("question")).to_have_text("没课的时候，你想做什么？")

    def test_numeric_shortcut_works_after_closing_the_stage_menu(self):
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()

        menu = self.action("stage-menu")
        drawer = self.part("stage-drawer")
        guide = drawer.locator('details[data-part="key-guide"]')
        expect(self.part("key-guide")).to_have_count(0)
        menu.click()
        expect(drawer).to_be_visible()
        summary = guide.locator("summary")
        expect(summary).to_have_text("按键说明")
        controls = guide.locator("dl")
        expect(controls).to_be_hidden()
        summary.click()
        expect(controls).to_be_visible()
        expect(controls.locator("dt")).to_have_text(["方向键", "1–9", "Enter 或 空格", "Backspace", "Esc"])
        summary.press("Space")
        expect(controls).to_be_hidden()
        summary.press("Enter")
        expect(controls).to_be_visible()
        self.page.keyboard.press("1")
        expect(self.part("question")).to_have_text(CAMPUS_QUESTION)
        self.page.keyboard.press("Escape")
        expect(menu).to_be_focused()
        self.page.keyboard.press("1")
        expect(self.part("story-byline")).to_contain_text("和室友同车的新生")
        self.choose(0)
        expect(self.part("question")).to_have_text("出了站，怎么去学校？")

        self.page.keyboard.press("Escape")
        expect(drawer).to_be_visible()
        expect(controls).to_be_hidden()
        self.page.keyboard.press("Backspace")
        expect(self.part("question")).to_have_text("出了站，怎么去学校？")
        self.page.keyboard.press("Escape")
        self.page.keyboard.press("Backspace")
        expect(self.part("question")).to_have_text(CAMPUS_QUESTION)
        self.page.keyboard.press("Enter")
        self.page.keyboard.press("Space")
        expect(self.part("question")).to_have_text(CAMPUS_QUESTION)
        expect(self.part("perspectives").get_by_role("img", name="已走过")).to_be_visible()
        options = self.part("perspectives").get_by_role("button")
        self.page.keyboard.press("ArrowDown")
        expect(options.nth(0)).to_be_focused()
        self.page.keyboard.press("ArrowRight")
        expect(options.nth(1)).to_be_focused()
        self.page.keyboard.press("ArrowUp")
        expect(options.nth(0)).to_be_focused()
        self.page.keyboard.press("Space")
        self.choose(0)
        expect(self.part("question")).to_have_text("出了站，怎么去学校？")

    def test_opening_and_outcome_are_complete_without_waiting(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.emulate_media(reduced_motion="no-preference")
        self.page.goto(PAGE)
        now = datetime.now(timezone.utc)
        self.page.clock.install(time=now)
        self.page.clock.pause_at(now + timedelta(seconds=10))

        self.page.locator('[data-pack="campus"]').click()
        expect(self.part("question")).to_have_text(CAMPUS_QUESTION)
        expect(self.part("perspectives").get_by_role("button")).to_have_count(3)
        self.page.keyboard.press("1")
        expect(self.part("context").locator("p").first).to_be_visible()
        expect(self.part("options").get_by_role("button")).to_have_count(1)
        expect(self.page.get_by_role("button", name="直接看选项", exact=True)).to_have_count(0)
        artwork = self.part("scene-image")
        initial_frame_height = artwork.evaluate("figure => figure.offsetHeight")
        self.assertGreater(initial_frame_height, 0)
        self.assertLess(initial_frame_height, 844)

        self.choose(0)
        expect(self.part("question")).to_have_text("出了站，怎么去学校？")
        outcome = "爸爸最终只送你到市区的高铁站。接下来这段，你可以自己走了。"
        expect(self.part("feedback-text")).to_have_text(outcome)
        expect(self.page.locator(".story-copy")).to_have_css("opacity", "1")
        expect(self.page.locator(".story-copy")).to_have_css("animation-name", "none")
        expect(artwork).to_have_css("animation-name", "scene-enter")
        self.assertEqual(artwork.evaluate("figure => figure.offsetHeight"), initial_frame_height)
        expect(self.page.get_by_role("button", name="显示全部", exact=True)).to_have_count(0)
        expect(self.part("options").get_by_role("button").first).to_be_visible()

        self.page.reload()
        expect(self.part("feedback-text")).to_have_text(outcome)
        self.page.keyboard.press("1")
        expect(self.part("feedback-text")).to_contain_text("下了车，接下来就是报到了。")

    def test_ending_recommendations_are_available_with_the_result(self):
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto(PAGE)
        now = datetime.now(timezone.utc)
        self.page.clock.install(time=now)
        self.page.clock.pause_at(now + timedelta(seconds=10))
        self.open_entry("工作与转向", "saveBeforeLeaving")

        self.choose(0)
        expect(self.part("question")).to_have_text("先确定住处，每月强存两千")
        expect(self.part("feedback-text")).to_contain_text("储备都有了着落")
        expect(self.page.locator(".flow-transition, .flow-stream-svg")).to_have_count(0)
        recommendations = self.part("next-stories").get_by_role("button")
        expect(recommendations).to_have_count(3)
        expect(recommendations.last).to_be_visible()

    def test_touch_directory_restores_its_position_and_keeps_story_controls_reachable(self):
        page = self.browser.new_page(
            viewport={"width": 320, "height": 568}, is_mobile=True, has_touch=True, reduced_motion="reduce"
        )
        self.addCleanup(page.close)
        page.on("pageerror", lambda error: self.errors.append(str(error)))
        page.goto(PAGE)

        search_button = page.get_by_role("button", name="搜索经历", exact=True)
        masthead = page.locator(".masthead")
        brand = masthead.locator(".brand")
        tools = masthead.locator(".masthead-tools")
        resume = page.get_by_role("button", name="继续上次的情境", exact=True)
        expect(search_button).to_be_in_viewport()
        expect(resume).to_have_count(0)
        self.assertAlmostEqual(masthead.bounding_box()["y"], tools.bounding_box()["y"], delta=1)
        self.assertLessEqual(brand.bounding_box()["x"] + brand.bounding_box()["width"], tools.bounding_box()["x"])
        search_button.tap()
        search = page.get_by_role("searchbox")
        expect(search).to_be_focused()
        expect(search).to_be_in_viewport()
        search.fill("转专业")
        expect(page.get_by_role("navigation", name="单个抉择")).to_be_visible()
        clear = page.get_by_role("button", name="清除搜索")
        self.assertGreaterEqual(clear.bounding_box()["width"], 44)
        clear.tap()
        expect(search).to_have_value("")

        pack = page.locator('[data-pack="college"]')
        pack.scroll_into_view_if_needed()
        offset = pack.bounding_box()["y"]
        pack.tap()
        expect(page.locator(".track-picker-hero")).to_be_in_viewport()
        page.get_by_role("button", name="返回经验目录").tap()
        expect(pack).to_be_focused()
        self.assertAlmostEqual(pack.bounding_box()["y"], offset, delta=2)

        page.locator('[data-pack="campus"]').tap()
        page.locator('[data-part="perspectives"]').get_by_role("button").first.tap()
        choice = page.locator(".story-options").get_by_role("button").first
        choice.tap()
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        self.assertGreater(page.evaluate("window.scrollY"), 0)
        menu = page.get_by_role("button", name="更多操作", exact=True)
        expect(menu).to_be_in_viewport()
        menu.tap()
        expect(page.get_by_role("dialog", name="回看与设置")).to_be_visible()
        page.get_by_role("button", name="关闭菜单").tap()
        page.locator('[data-action="step-evidence"]').tap()
        source = page.locator('[data-part="step-links"]').get_by_role("link").first
        expect(source).to_be_visible()
        self.assertGreaterEqual(source.bounding_box()["height"], 44)
        self.assertTrue(page.evaluate("document.documentElement.scrollWidth <= innerWidth"))

        page.get_by_role("button", name="关闭菜单").tap()
        question = page.locator('[data-part="question"]')
        current_title = question.inner_text()
        page.locator('[data-action="entries"]').tap()
        expect(resume).to_have_accessible_description(current_title)
        expect(resume.get_by_text(current_title, exact=True)).to_be_visible()
        resume_box = resume.bounding_box()
        self.assertAlmostEqual(resume_box["width"], masthead.bounding_box()["width"], delta=1)
        self.assertGreaterEqual(resume_box["height"], 44)
        self.assertGreaterEqual(resume_box["y"], tools.bounding_box()["y"] + tools.bounding_box()["height"])
        resume.tap()
        expect(question).to_have_text(current_title)

    def test_mobile_campus_images_in_static_subdirectory(self):
        release_image = Event()
        delayed_image = compact_scene_filename(self.scene_images["majorTalk"].name)

        class StaticHandler(SimpleHTTPRequestHandler):
            def do_GET(self):
                if self.path == f"/trial/scenes/{delayed_image}":
                    release_image.wait(timeout=10)
                super().do_GET()

            def log_message(self, format, *args):
                pass

        with TemporaryDirectory() as root:
            copytree(DIST, Path(root) / "trial")
            handler = partial(StaticHandler, directory=root)
            with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
                worker = Thread(target=server.serve_forever)
                worker.start()
                try:
                    self.play_mobile_campus_route(server.server_port, release_image)
                finally:
                    release_image.set()
                    server.shutdown()
                    worker.join()

    def play_mobile_campus_route(self, port, release_image):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.emulate_media(reduced_motion="reduce")
        requests = []
        self.page.on("request", lambda request: requests.append(request.url))
        missing_image = self.scene_images["campusRideFromStation"].name
        for filename in (missing_image, compact_scene_filename(missing_image)):
            self.page.route(f"**/scenes/{filename}", lambda route: route.abort())
        fallback_image = self.scene_images["askCampusDirections-brothers"].name
        self.page.route(f"**/scenes/{compact_scene_filename(fallback_image)}", lambda route: route.abort())
        base = f"http://127.0.0.1:{port}/trial/"
        self.page.goto(base)
        featured_scenes = self.part("directory-hero").locator("[data-preview]").evaluate_all(
            "buttons => buttons.map(button => button.dataset.preview)")
        self.assertTrue(any("/assets/index-" in url for url in requests), requests)
        self.assertFalse(any("/assets/offline-" in url or "/assets/FlowCanvasMap-" in url for url in requests), requests)
        self.assertEqual(len(featured_scenes), 3)
        featured_images = {f"{base}scenes/{compact_scene_filename(self.scene_images[featured_scenes[0]].name)}"}
        featured_images.update(f"{base}scenes/{thumbnail_scene_filename(self.scene_images[scene].name)}"
                               for scene in featured_scenes[1:])
        expect(self.part("packages").locator("[data-pack]").last.locator("img")).to_have_count(0)
        self.assertTrue(featured_images.issubset(requests), requests)
        first_cover, next_cover = (self.scene_images[scene].name for scene in featured_scenes[:2])
        hero = self.part("directory-hero")
        cover = hero.locator(".directory-shot").get_by_role("img")
        expect(cover.locator("..")).to_have_class(re.compile(r"\bis-loaded\b"))
        next_compact = compact_scene_filename(next_cover)
        cover_request = f"{base}scenes/{next_compact}"
        pending_cover = []
        self.page.route(cover_request, lambda route: pending_cover.append(route))
        with self.page.expect_request(cover_request):
            hero.locator("[data-preview]").nth(1).click()
        try:
            expect(cover).to_have_attribute("src", f"{base}scenes/{first_cover}")
        finally:
            pending_cover.pop().fulfill(path=DIST / "scenes" / next_compact, content_type="image/webp")
        expect(cover).to_have_attribute("src", f"{base}scenes/{next_cover}")
        public_search = self.page.get_by_role("button", name="找公开经历")
        expect(public_search).to_have_attribute("aria-expanded", "false")
        self.page.get_by_role("searchbox").fill("不存在的目录词")
        expect(self.part("search-status")).to_contain_text("目录里没有找到")
        expect(self.page.get_by_role("button", name="用这句话找公开经历")).to_have_attribute("aria-expanded", "false")
        self.assertFalse(any("/api/similar-experiences" in url for url in requests))
        self.open_entry("大学与深造", "majorTalk")
        picture = self.part("scene-image").get_by_role("img")
        bounds = picture.bounding_box()
        self.assertGreater(bounds["height"], 0)
        self.assertLessEqual(bounds["x"] + bounds["width"], 390)
        self.assertFalse(picture.evaluate("img => img.complete"))
        self.assertFalse(any("/assets/FluidBackdrop-" in url for url in requests), requests)
        options = self.part("options")
        options_before_load = options.bounding_box()
        release_image.set()
        self.expect_scene_image("majorTalk")
        expect(self.page.locator("canvas.fluid-canvas")).to_be_visible()
        self.assertEqual(options.bounding_box(), options_before_load)
        self.action("entries").click()
        self.assertIn(f"{base}scenes/{compact_scene_filename(self.scene_images['majorTalk'].name)}", requests)
        self.assertNotIn("view", parse_qs(urlsplit(self.page.url).query))
        self.page.reload()
        expect(self.part("directory-hero")).to_be_visible()
        self.page.locator('[data-pack="campus"]').click()
        self.expect_scene_image("firstCampusTrip-selection")
        self.page.locator('[data-canvas-action="toggle-map"]').click()
        expect(self.page.locator('[data-canvas="map"]')).to_be_visible()
        self.assertTrue(any("/assets/FlowCanvasMap-" in url for url in requests), requests)
        self.page.keyboard.press("Escape")
        expect(self.page.locator('[data-canvas="stage"]')).to_be_visible()
        self.part("perspectives").get_by_role("button").first.click()
        self.expect_scene_image("firstCampusTrip")
        delayed_path = compact_scene_filename(missing_image)
        pending = []
        self.page.route(f"**/scenes/{delayed_path}", lambda route: pending.append(route))
        with self.page.expect_request(f"**/scenes/{delayed_path}"):
            self.choose(0)
        try:
            expect(self.part("question")).to_have_text("出了站，怎么去学校？")
            self.expect_scene_image("firstCampusTrip")
        finally:
            pending.pop().abort()
        expect(self.part("scene-image")).to_have_count(0)
        self.choose(0)
        self.open_tools()
        self.part("step-evidence").locator("summary").click()
        expect(self.part("step-links").get_by_role("link").first).to_be_visible()
        self.revise_campus_route()
        self.expect_scene_image("askCampusDirections-brothers")
        self.assertEqual(self.part("scene-image").get_by_role("img").evaluate("img => img.currentSrc"),
                         f"{base}scenes/{fallback_image}")
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("学长给你们指出了回宿舍的路")
        expect(self.part("continuation").get_by_role("button")).to_have_count(1)
        route_images = {
            f"{base}scenes/{compact_scene_filename(self.scene_images[scene].name)}"
            for scene in ("majorTalk", "firstCampusTrip", "campusRideFromStation", "askCampusDirections-brothers")
        }
        self.assertTrue(route_images.issubset(requests), requests)

    def test_campus_ending_archives_without_opening_another_students_life(self):
        self.page.goto(PAGE)
        self.open_entry("大学与深造", "campusRideFromStation")
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("室友就在出站口等你")
        expect(self.part("continuation")).to_have_count(0)
        result_title = self.part("question").inner_text()
        self.action("close-ending").click()
        self.action("entries").click()
        expect(self.page.get_by_role("searchbox")).to_be_visible()
        expect(self.part("journal")).to_have_count(0)
        self.open_records()
        expect(self.part("records-drawer")).to_contain_text("1 条记录")
        self.close_stage_menu()
        self.action("return-to-story").click()
        self.page.reload()
        expect(self.part("question")).to_have_text(result_title)
        self.open_records()
        journal = self.part("journal")
        journal.get_by_role("button", name="高铁到站", exact=False).click()
        expect(journal.get_by_text("跟着人群出站，到出口找室友", exact=True)).to_be_visible()
        journal.get_by_text("当时的处境和出处", exact=True).click()
        expect(journal.get_by_role("link").first).to_be_visible()

    def test_return_to_ending_keeps_keyboard_focus_without_outlining_title(self):
        self.page.goto(PAGE)
        self.open_entry("大学与深造", "campusParcelOfficeClosed")
        self.choose(0)
        heading = self.part("question")
        expect(heading).to_have_text("报到后的第一晚")
        self.action("entries").click()
        resume = self.action("return-to-story")
        resume.focus()
        self.page.keyboard.press("Tab")
        self.page.keyboard.press("Shift+Tab")
        expect(resume).to_be_focused()
        expect(resume).to_have_css("outline-style", "solid")
        self.page.keyboard.press("Enter")
        expect(heading).to_have_text("报到后的第一晚")
        expect(heading).to_be_focused()
        expect(heading).to_have_css("outline-style", "none")
        self.page.keyboard.press("Tab")
        first_action = self.page.locator(".story-body").get_by_role("button").first
        expect(first_action).to_be_focused()
        expect(first_action).to_have_css("outline-style", "solid")

    def test_rewinding_and_rechoosing_leave_the_finished_journal_intact(self):
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.choose(0)
        self.choose(0)
        self.action("close-ending").click()
        journal = self.part("journal")
        self.open_records()
        expect(journal.get_by_role("button")).to_have_count(1)
        original = journal.get_by_role("button").all_text_contents()
        self.assertIn("共 2 步", original[0])
        self.action("resume").click()
        self.quick("back").click()
        self.open_records()
        expect(journal.get_by_role("button")).to_have_text(original)
        self.close_stage_menu()
        self.choose(1)
        result = self.part("feedback-text").inner_text()
        self.page.reload()
        expect(self.part("feedback-text")).to_have_text(result)
        self.open_records()
        expect(journal.get_by_role("button")).to_have_text(original)

    def test_preview_and_start_another_pack_preserves_journal(self):
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.choose(1)
        self.choose(0)
        self.advance()
        self.choose(0)
        current_question = self.part("question").inner_text()
        journal = self.part("journal")

        self.action("entries").click()
        self.page.locator('[data-pack="commute"]').click()
        expect(self.part("question")).to_have_text("家和工作隔着一座城")
        expect(journal).to_have_count(0)
        self.open_records()
        expect(self.part("records-drawer")).to_contain_text("1 条记录")
        self.close_stage_menu()
        self.action("return-to-story").click()
        expect(self.part("question")).to_have_text(current_question)
        self.action("entries").click()
        self.page.locator('[data-pack="commute"]').click()
        self.page.reload()
        expect(self.part("directory-hero")).to_be_visible()
        self.action("return-to-story").click()
        expect(self.part("question")).to_have_text(current_question)

        self.action("entries").click()
        self.page.locator('[data-pack="commute"]').click()
        self.choose(0)
        self.open_stage_menu()
        expect(self.page.locator('[data-quick="back"]')).to_have_count(0)
        self.page.reload()
        self.open_records()
        expect(journal).to_contain_text("1 条记录")
        journal.get_by_role("button", name="第一次去外地上大学", exact=False).click()
        expect(journal.get_by_text("妈妈执意让哥哥送你", exact=False)).to_be_visible()
        journal.get_by_text("当时的处境和出处", exact=True).first.click()
        expect(journal.get_by_role("link").first).to_be_visible()

    def test_leaving_an_ending_keeps_it_in_the_journal_without_continue(self):
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.choose(0)
        self.choose(0)
        self.action("entries").click()
        self.page.locator('[data-pack="campusTime"]').click()
        self.page.reload()
        self.open_records()
        expect(self.part("journal")).to_contain_text("1 条记录")

    def test_mid_route_choices_keep_conditions_and_preserve_sources(self):
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.part("perspectives").get_by_role("button").nth(1).click()
        expect(self.part("options")).not_to_contain_text("换一位当事人")
        expect(self.part("options")).to_have_count(1)
        expect(self.part("context")).to_contain_text("妈妈坚持让哥哥送你")
        self.page.get_by_role("button", name="重新选人").click()
        self.choose(0)
        options = self.part("options")
        keep_person = options.get_by_role("button", name="跟着人群出站，到出口找室友")
        switch_person = options.get_by_role("button", name="跟迎上来的学长坐校车")
        expect(keep_person).not_to_contain_text("换一位当事人")
        expect(switch_person).to_contain_text("换一位当事人")
        expect(switch_person).not_to_contain_text("朱丽叶")
        expect(switch_person).to_contain_text("东川路地铁站")
        switch_person.click()
        expect(self.part("result-context")).to_have_text("你到的是上海东川路地铁站，当年学校在那里安排了志愿者和校车。")
        handoff = self.part("result-context").get_by_role("img", name="换了一位当事人")
        expect(handoff).to_be_visible()
        expect(self.part("feedback-text")).to_contain_text("校车")
        self.page.reload()
        expect(self.part("result-context")).to_contain_text("东川路地铁站")
        expect(handoff).to_be_visible()
        expect(self.page.locator(".story-heading")).not_to_contain_text("朱丽叶")
        self.open_drawer_section("step-evidence")
        expect(self.part("step-links")).to_contain_text("朱丽叶")
        self.quick("back").click()
        keep_person.click()
        expect(self.part("result-context")).to_have_count(0)

        self.quick("try-alt").click()
        revise = self.part("history").get_by_role("button", name="改选：跟迎上来的学长")
        expect(revise).to_contain_text("朱丽叶")
        expect(revise.get_by_role("img", name="已走过")).to_be_visible()
        revise.click()
        self.open_drawer_section("step-evidence")
        expect(self.part("step-links")).to_contain_text("朱丽叶")

    def test_dorm_ending_continues_to_the_same_students_next_day(self):
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.choose(1)
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("打扑克")
        expect(self.part("feedback-text")).not_to_contain_text("选完以后")
        expect(self.part("continuation")).to_have_text("哥哥走了，想起昨晚一起打扑克的同学")
        expect(self.part("continuation").get_by_role("button")).to_have_text("哥哥走了，想起昨晚一起打扑克的同学")
        expect(self.page.locator("#ending-story-kind")).to_have_count(0)
        self.advance()
        self.expect_immersive_heading()

        expect(self.page.locator(".story-result")).to_have_count(0)
        opening = self.part("context").locator('[data-part="previous-outcome"]')
        expect(opening).to_contain_text("第二天，哥哥走了")
        expect(self.part("context")).to_contain_text("昨晚同你打扑克的同学")
        expect(self.page.locator(".chapter-cut")).to_have_count(0)
        expect(self.part("chapter-handoff")).to_have_count(0)
        self.page.reload()
        expect(self.part("previous-outcome")).to_contain_text("第二天，哥哥走了")
        self.open_drawer_section("step-evidence")
        expect(self.part("step-links").get_by_role("link")).to_have_attribute("href", "https://www.zhihu.com/answer/1530997555")
        self.close_stage_menu()
        self.part("options").get_by_role("button", name="和新同学一起去吃饭").click()
        expect(self.part("feedback-text")).to_contain_text("你们一起吃了饭")
        self.page.locator('[data-canvas-action="toggle-map"]').click()
        self.review_canvas_node(self.page.locator(".flow-node--current"))
        expect(self.part("scene-review-context")).to_contain_text("昨晚同你打扑克的同学")
        expect(self.part("scene-review-context")).to_contain_text("第二天，哥哥走了")
        expect(self.page.locator('[data-part="scene-review-result"]:visible')).to_contain_text("你们一起吃了饭")
        self.part("scene-review").get_by_role("button", name="返回情境").click()
        self.open_tools()
        self.part("step-evidence").locator("summary").click()
        expect(self.part("step-links").get_by_role("link")).to_have_attribute("href", "https://www.zhihu.com/answer/1530997555")
        expect(self.part("continuation")).to_have_count(0)
        self.close_stage_menu()
        self.action("close-ending").click()
        expect(self.part("earned-pack")).to_contain_text("共 3 步。")

    def test_short_routes_continue_with_the_same_person_and_stop_at_the_record(self):
        cases = (
            ("伴侣与家庭", "flexShift", 1, "就业群里又有招聘", "流水线被裁撤",
             "https://static.nfnews.com/content/202306/22/c7819459.html"),
            ("工作与转向", "signPublisher", 1, "发行合约签了，手里还有个试玩版", "在 2021 年上线",
             "https://www.pcgamer.com/games/fps/i-consider-it-a-millennial-shooter-the-fps-dev-making-hit-shooters-by-leaning-into-2007-core/"),
            ("大学与深造", "delayCourse", 0, "大四等不到开课，去找教务处", "只能接受延毕",
             "https://www.thepaper.cn/newsDetail_forward_23477321"),
            ("安家与两地生活", "home", 0, "工作日在北京租房，家人还在张家口", "已是第三年",
             "https://news.qq.com/rain/a/20250328A04ZME00"),
            ("工作与转向", "payInternRent", 1, "实习结束回武汉", "每月三千元",
             "https://app.bjtitle.com/8816/newshow.php?did=867950049830928&mood=&newsid=6191347&typeid=13&uid=0"),
            ("安家与两地生活", "settle", 0, "孩子住在上海，家人留在台州", "每月再排一次一家人的自驾游",
             "https://www.thepaper.cn/newsDetail_forward_26715288"),
        )
        for stage, entry, pick, title, outcome, source in cases:
            with self.subTest(entry=entry):
                self.page.goto(PAGE)
                self.page.evaluate("key => localStorage.removeItem(key)", STORAGE_KEY)
                self.page.reload()
                self.open_entry(stage, entry)
                self.choose(pick)
                expect(self.part("continuation").get_by_role("button")).to_contain_text(title)
                self.advance()
                self.page.reload()
                expect(self.part("question")).to_contain_text(title)
                expect(self.part("previous-outcome")).to_be_visible()
                self.choose(0)
                expect(self.part("feedback-text")).to_contain_text(outcome)
                self.open_drawer_section("step-evidence")
                expect(self.part("step-links").get_by_role("link").first).to_have_attribute("href", source)
                expected_steps = 2
                if entry == "signPublisher":
                    self.advance()
                    expect(self.part("previous-outcome")).to_contain_text("在 2021 年上线")

                    self.choose(0)
                    expect(self.part("feedback-text")).to_contain_text("《Echo Point Nova》后来在 2024 年发售")
                    expected_steps += 1
                expect(self.part("continuation")).to_have_count(0)
                self.close_stage_menu()
                self.action("close-ending").click()
                expect(self.part("earned-pack")).to_contain_text(f"共 {expected_steps} 步。")

    def test_commute_followups_lead_to_the_next_recorded_problem(self):
        cases = (
            ("weekly", "周一又得赶到北京打卡", "天气会打乱返程"),
            ("daily", "两人的公司还隔着十几公里", "车只有一辆"),
        )
        for entry, transition, next_topic in cases:
            with self.subTest(entry=entry):
                self.page.goto(PAGE)
                self.page.evaluate("key => localStorage.removeItem(key)", STORAGE_KEY)
                self.page.reload()
                self.open_entry("安家与两地生活", entry)
                self.choose(0)
                self.advance()
                expect(self.part("question")).to_contain_text(transition)
                self.choose(0)
                self.advance()
                expect(self.part("question")).to_contain_text(next_topic)

                self.choose(0)
                expected_steps = 3
                if entry == "daily":
                    expect(self.part("continuation").get_by_role("button")).to_contain_text("台风天车送检了")
                    self.advance()
                    expect(self.part("question")).to_contain_text("台风天车送检了")
                    expect(self.part("previous-outcome")).to_contain_text("一起开回惠州")
                    self.choose(0)
                    expect(self.part("feedback-text")).to_contain_text("在家工作")
                    expected_steps += 1
                expect(self.part("continuation")).to_have_count(0)
                self.close_stage_menu()
                self.action("close-ending").click()
                expect(self.part("earned-pack")).to_contain_text(f"共 {expected_steps} 步。")

    def test_childcare_job_search_transparently_switches_to_corn(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.goto(PAGE)
        self.open_entry("伴侣与家庭", "quitForChild")
        for choice in (0, 1, 0):
            self.choose(choice)
        expect(self.part("feedback-text")).to_contain_text("低职级")
        expect(self.part("continuation")).to_have_count(0)
        self.action("close-ending").click()
        self.close_stage_menu()
        self.part("related-experience").click()
        expect(self.part("context")).to_contain_text("在北京做甲方市场")
        expect(self.part("context")).not_to_contain_text("妮妮")
        expect(self.part("context")).to_contain_text("玉米")
        self.part("options").get_by_role("button", name="接下录用，从新工作重新开始").click()
        self.open_records()
        expect(self.part("journal")).to_contain_text("1 条记录")
        self.page.reload()
        expect(self.part("feedback-text")).to_contain_text("入职后你才发现")
        expect(self.part("feedback-text")).to_contain_text("近两年")
        expect(self.part("journey-end")).to_be_visible()
        self.action("close-ending").click()
        expect(self.part("earned-pack")).to_contain_text("共 1 步。")
        expect(self.part("journal")).to_contain_text("2 条记录")

    def test_short_pack_ending_keeps_alternatives_at_the_original_question(self):
        self.page.goto(PAGE)
        self.page.locator('[data-pack="schoolLife"]').click()
        self.part("options").get_by_role("button", name="校服").click()
        self.choose(0)
        expect(self.part("journey-end")).to_be_visible()
        expect(self.part("continuation")).to_have_count(0)
        expect(self.part("next-stories").get_by_role("button", name="学校午饭有不能吃的东西")).to_be_visible()
        expect(self.part("next-stories").get_by_role("button", name="校服小了，去哪换一套")).to_have_count(0)
        self.quick("try-alt").click()
        choice = self.part("history").get_by_role("button", name="改选：在同校家长群等合适尺码")
        expect(choice).to_be_visible()
        choice.click()
        expect(self.part("journey-end")).to_be_visible()
        expect(self.part("continuation")).to_have_count(0)
        self.open_tools()
        expect(self.page.get_by_text("这个问题的其他亲历", exact=True)).to_have_count(0)
        self.action("pack").click()
        expect(self.part("question")).to_have_text("孩子在学校遇到一件小事")

    def test_childcare_result_offers_concrete_work_choices(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.open_entry("伴侣与家庭", "flexShift")
        self.choose(0)
        related = self.part("related-experience")
        expect(related).to_have_text("照顾孩子的时间排不开，要调整哪一份工作？")
        related.click()
        options = self.part("options").get_by_role("button")
        expect(options).to_have_count(3)
        expect(options.first).to_contain_text("自己先辞")
        self.part("options").get_by_role("button", name="找熟悉的朋友合伙，换出白天接送的时间").click()
        expect(self.part("question")).to_have_text("合开书馆后，早上能接送孩子了")
        expect(self.part("feedback-text")).to_contain_text("和朋友合做的书馆")
        self.open_records()
        expect(self.part("journal")).to_contain_text("1 条记录")
        self.page.reload()
        expect(self.part("feedback-text")).to_contain_text("和朋友合做的书馆")
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))

    def test_game_relisting_continues_to_the_same_developers_release(self):
        self.page.goto(PAGE)
        self.open_entry("工作与转向", "relistGame")
        self.choose(0)
        self.advance()
        expect(self.part("context")).to_contain_text("旧作重新上架后")
        expect(self.page.locator(".chapter-cut")).to_have_count(0)
        self.page.reload()
        self.part("options").get_by_role("button", name="自己把新作发到 Steam").click()
        expect(self.part("feedback-text")).to_contain_text("一千多套")
        self.open_tools()
        self.part("step-evidence").locator("summary").click()
        expect(self.part("step-links").get_by_role("link").first).to_have_attribute(
            "href", "https://www.gameres.com/913781.html")

    def test_beijing_job_continues_to_both_weekend_travel_choices(self):
        self.page.goto(PAGE)
        self.open_entry("安家与两地生活", "work")
        self.choose(1)
        self.advance()
        expect(self.part("question")).to_have_text("这一周，谁去见谁？")
        self.page.reload()
        expect(self.part("context")).to_contain_text("伴侣还在石家庄的新房里准备考研")
        expect(self.part("options").get_by_role("button")).to_have_count(2)
        expect(self.page.locator(".chapter-cut")).to_have_count(0)

    def test_leaving_university_continues_to_preparing_for_the_next_exam(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.goto(PAGE)
        self.open_entry("大学与深造", "leaveCollege")
        self.choose(0)
        self.advance()
        self.page.reload()
        expect(self.part("context")).to_contain_text("回长沙复读后")
        expect(self.page.locator(".chapter-cut")).to_have_count(0)
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("位列湖南理科第一")
        self.advance()
        expect(self.part("context")).to_contain_text("这一次家里让你自己填志愿")
        expect(self.page.locator(".chapter-cut")).to_have_count(0)
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("入校后先读通识课")
        expect(self.part("continuation")).to_have_count(0)
        result_title = self.part("question").inner_text()
        self.action("close-ending").click()
        self.page.reload()
        expect(self.part("question")).to_have_text(result_title)
        self.expect_immersive_heading()
        expect(self.part("earned-pack")).to_contain_text("共 3 步。")
        expect(self.part("continuation")).to_have_count(0)
        expect(self.part("journal")).to_contain_text("1 条记录")
        self.action("review-journey").click()
        expect(self.part("history").locator(":scope > li")).to_have_count(3)
        expect(self.part("history")).to_contain_text("离第二次高考只剩一个月")
        expect(self.part("history")).to_contain_text("第二次高考的成绩出来了")
        self.action("resume").click()
        self.quick("back").click()
        self.open_stage_menu()
        expect(self.part("journal")).to_contain_text("1 条记录")
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))

    def test_finished_experience_pack_stays_together_and_downloads_offline(self):
        self.page.set_viewport_size({"width": 320, "height": 844})
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.open_entry("大学与深造", "leaveCollege")
        self.choose(0)
        self.advance()
        self.choose(0)
        self.advance()
        self.choose(0)
        self.page.get_by_role("button", name="查看和下载经验包").click()

        pack = self.part("earned-pack")
        expect(pack.get_by_role("heading")).to_be_focused()
        expect(pack).to_contain_text("共 3 步。")
        steps = pack.locator(".route-steps > li")
        expect(steps).to_have_count(3)
        expect(steps.nth(1)).to_contain_text("位列湖南理科第一")
        expect(steps.last).to_contain_text("入校后先读通识课")
        steps.nth(1).locator("summary").click()
        source = steps.nth(1).get_by_role("link").first
        expect(source).to_be_visible()
        source_url = source.get_attribute("href")
        with self.page.expect_download() as event:
            pack.get_by_role("link", name="下载经历记录（文本）").click()
        exported = event.value.path().read_text(encoding="utf-8")
        self.assertIn("离第二次高考只剩一个月", exported)
        self.assertIn("入校后先读通识课", exported)
        self.assertIn(source_url, exported)
        self.assertEqual(exported.count("结果："), 3)
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))

        self.page.get_by_role("button", name="经验目录").click()
        self.open_entry("大学与深造", "collegeTime")
        self.page.reload()
        self.open_records()
        saved = self.part("journal")
        saved.get_by_role("button", name="退学", exact=False).click()
        expect(saved.locator(".earned-pack .route-steps > li")).to_have_count(3)
        expect(saved.get_by_role("link", name="下载经历记录（文本）")).to_be_visible()

    def test_downloads_distinguish_branches_and_journal_opens_with_newest_archive(self):
        page = self.page
        page.set_viewport_size({"width": 320, "height": 740})
        page.context.set_offline(True)
        page.goto(PAGE)
        self.open_entry("日常与关系", "mountain")
        self.choose(0)
        archive = page.get_by_role("button", name="查看和下载经验包")
        expect(archive).to_have_accessible_description("打开经验包时，这段经历会保存到此浏览器的手记。")
        for action in ("步行下去", "下山坐索道"):
            archive.click()
            with page.expect_download() as download:
                page.get_by_role("link", name="下载经历记录（文本）").click()
            self.assertEqual(download.value.suggested_filename, f"泰山下山要不要坐索道 - {action}.txt")
            self.assertIn(f"行动：{action}", download.value.path().read_text(encoding="utf-8"))
            page.get_by_role("button", name="回到结果").click()
            if action == "步行下去":
                page.get_by_role("button", name=re.compile("^下山坐索道")).click()

        self.action("entries").click()
        expect(self.part("directory-hero")).to_be_visible()
        page.reload()
        self.open_records()
        records = self.part("journal").locator(".record-trigger-title")
        expect(records).to_have_text(["泰山下山要不要坐索道 · 下山坐索道", "泰山下山要不要坐索道 · 步行下去"])
        self.part("journal").get_by_role("button", name=re.compile("泰山.*步行下去")).click()
        expect(self.part("journal").get_by_role("link", name="下载经历记录（文本）")).to_be_visible()

    def test_admission_ending_offers_graduate_school_and_work_as_separate_stories(self):
        self.page.set_viewport_size({"width": 320, "height": 844})
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.open_entry("大学与深造", "attendInstituteInterviews")
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("被北京大学录取")
        expect(self.part("continuation")).to_have_count(0)

        next_stories = self.part("next-stories")
        expect(self.page.get_by_role("region", name="接下来可以体验的情境")).to_be_visible()
        expect(next_stories.get_by_role("heading")).to_have_count(0)
        expect(next_stories.get_by_role("button")).to_have_count(3)
        expect(next_stories.locator("[aria-keyshortcuts]")).to_have_count(1)
        expect(next_stories.get_by_role("button").first).to_have_attribute("aria-keyshortcuts", "Enter Space")
        expect(next_stories.get_by_role("button", name="毕业后，找第一份工作")).to_be_visible()
        expect(next_stories.get_by_role("button", name="读研时，安排一笔奖金")).to_be_visible()
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        next_stories.get_by_role("button", name="读研后，遇到换导师的难题").click()
        expect(self.part("question")).to_contain_text("换导师没着落")
        self.expect_immersive_heading()
        expect(self.part("previous-outcome")).to_have_count(0)

        self.page.reload()
        self.open_records()
        saved = self.part("journal")
        saved.get_by_role("button", name="继续参加研究所的面试", exact=False).click()
        expect(saved).to_contain_text("被北京大学录取")
        expect(saved.get_by_role("link", name="下载经历记录（文本）")).to_be_visible()

        self.close_stage_menu()
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("逐一找学院负责人")
        other_opening = next_stories.get_by_role("button", name=self.scene_titles["afterPhD"], exact=False)
        expect(other_opening).to_be_visible()
        other_opening.click()
        expect(self.part("question")).to_contain_text("直博转硕")
        self.expect_immersive_heading()

    def test_graduate_award_opens_graduate_school_and_work_after_both_choices(self):
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.open_entry("大学与深造", "sendGraduateAwardHome")
        self.expect_scene_image("sendGraduateAwardHome")
        self.choose(0)

        title = self.part("question")
        send_home = "寄一万元回家，给弟弟交学费"
        prototype = "拿奖学金补齐部件成本，提前测试原型"
        expect(title).to_have_text(send_home)
        self.expect_scene_image("sendGraduateAwardHome")
        expect(self.part("next-stories")).to_have_count(0)
        self.part("ending-alternatives").get_by_role("button", name=prototype).click()
        expect(title).to_have_text(prototype)
        self.expect_scene_image("sendGraduateAwardHome")
        expect(self.part("ending-alternatives")).to_have_count(0)
        self.open_stage_menu()
        expect(self.page.locator('[data-quick="try-alt"]')).to_have_count(0)

        self.page.reload()
        self.expect_scene_image("sendGraduateAwardHome")
        expect(self.part("ending-alternatives")).to_have_count(0)
        self.open_drawer_section("comparison")
        expect(title).to_have_text(prototype)
        comparison = self.part("comparison-routes")
        expect(comparison).to_contain_text(send_home)
        expect(comparison).to_contain_text(prototype)
        self.action("switch-route").click()
        expect(title).to_have_text(send_home)
        expect(self.part("ending-alternatives")).to_have_count(0)
        next_stories = self.part("next-stories")
        expect(next_stories.get_by_role("button", name="读研后，遇到换导师的难题")).to_be_visible()
        expect(next_stories.get_by_role("button", name="博士延期后，怎么补生活费")).to_be_visible()
        expect(next_stories.get_by_role("button")).to_have_count(3)
        next_stories.get_by_role("button", name="毕业后，找第一份工作").click()
        expect(title).to_contain_text("第一份工作")
        expect(self.part("previous-outcome")).to_have_count(0)

        self.page.reload()
        self.open_drawer_section("comparison")
        expect(comparison).to_contain_text(send_home)
        expect(comparison).to_contain_text(prototype)
        expect(self.action("switch-route")).to_have_count(0)
        expect(title).to_contain_text("第一份工作")

    def test_publishing_handoff_keeps_the_two_developers_outcomes_separate(self):
        self.page.set_viewport_size({"width": 1366, "height": 850})
        self.page.goto(PAGE)
        self.open_entry("工作与转向", "relistGame")
        self.choose(0)
        self.advance()
        opening = self.part("context").locator('[data-part="previous-outcome"]')
        expect(opening).to_contain_text("旧作重新上架后，你也做完了下一款游戏")
        expect(self.page.locator(".story-result")).to_have_count(0)
        switch = self.part("options").get_by_role("button", name="为抢先体验中的新作换一家发行伙伴")
        expect(switch).not_to_contain_text("另一位当事人")
        expect(switch).not_to_contain_text("帕斯亚")
        expect(switch).to_contain_text("《沙石镇时光》")
        switch.click()
        expect(self.part("result-context")).to_contain_text("《波西亚时光》")
        expect(self.part("feedback-text")).to_contain_text("推出正式版")
        expect(self.part("previous-outcome")).to_have_count(0)
        expect(self.part("continuation")).to_have_count(0)
        self.action("close-ending").click()
        expect(self.part("earned-pack")).to_contain_text("共 2 步。")

    def test_renting_continues_with_the_landlords_message(self):
        self.page.goto(PAGE)
        self.open_entry("安家与两地生活", "rentRoom")
        self.choose(1)
        expect(self.part("feedback-text")).to_contain_text("房东家的次卧")
        self.advance()
        expect(self.page.locator(".chapter-cut")).to_have_count(0)
        expect(self.part("context").locator("p").first).to_contain_text("房东就发来了几条语音")
        expect(self.part("feedback-text")).to_have_count(0)
        self.page.reload()
        self.part("options").get_by_role("button", name="回消息说没关系，谢她帮忙").click()
        expect(self.part("feedback-text")).to_contain_text("朋友留的纸条")
        self.open_tools()
        self.part("step-evidence").locator("summary").click()
        expect(self.part("step-links").get_by_role("link").first).to_have_attribute(
            "href", "https://news.youth.cn/jsxw/202101/t20210113_12661364.htm")
        self.advance()
        expect(self.page.locator(".chapter-cut")).to_have_count(0)
        expect(self.part("context")).to_contain_text("房东决定卖掉房子")
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("每月四千元")

    def test_fourth_and_fifth_continuations_follow_the_reporters_rental_order(self):
        self.page.goto(PAGE)
        self.open_entry("安家与两地生活", "rentRoom")
        self.choose(2)
        for opening in ("凌晨一点五十三分", "银行上班", "云南驻站", "五道口的小屋住满一年"):
            self.advance()
            expect(self.page.locator(".chapter-cut")).to_have_count(0)
            expect(self.part("context")).to_contain_text(opening)
            if opening == "五道口的小屋住满一年":
                self.page.reload()
            self.choose(0)
        self.advance()
        expect(self.page.locator(".chapter-cut")).to_have_count(0)
        expect(self.part("context")).to_contain_text("房东阿姨就发来了几条语音")

    def test_first_job_continuation_uses_the_plan_after_signing(self):
        self.page.goto(PAGE)
        self.open_entry("大学与深造", "abroadWork")
        expect(self.part("options").get_by_role("button")).to_have_count(2)
        self.choose(0)
        self.advance()
        expect(self.page.locator(".chapter-cut")).to_have_count(0)
        expect(self.part("context")).to_contain_text("签完合同，你还惦记着大阪那所教妆造的学校")
        self.page.reload()
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("定为目标")
        expect(self.part("continuation")).to_have_count(0)
        expect(self.part("journey-end")).to_be_visible()
        self.action("close-ending").click()
        expect(self.part("earned-pack")).to_contain_text("共 2 步。")

    def test_retakes_to_job_offers_stays_with_wen_mingshuai(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.goto(PAGE)
        self.open_entry("大学与深造", "chooseStudyAfterRetakes")
        self.choose(0)
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("二三十场面试")
        self.advance()
        expect(self.part("previous-outcome")).to_contain_text("几份录用")

        self.page.reload()
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("签约中建三局")
        expect(self.part("journey-end")).to_be_visible()
        self.action("close-ending").click()
        expect(self.part("earned-pack")).to_contain_text("共 3 步。")

    def test_research_papers_continue_to_the_same_students_doctoral_application(self):
        self.page.goto(PAGE)
        self.open_entry("大学与深造", "listenToResearchPapers")
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("从社会学系毕业")
        self.advance()
        self.page.reload()
        expect(self.page.locator(".chapter-cut")).to_have_count(0)
        expect(self.part("context")).to_contain_text("公益机构做助盲培训")
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("博士录取通知书")
        self.open_tools()
        self.part("step-evidence").locator("summary").click()
        expect(self.part("step-links").get_by_role("link", name="硕士毕业后申请博士的报道")).to_have_attribute(
            "href", "https://www.tsinghua.edu.cn/info/1182/127401.htm")
        self.advance()
        expect(self.part("previous-outcome")).to_contain_text("博士录取通知书")
        expect(self.part("context")).to_contain_text("父亲陪护")
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("盲文按钮和语音播报")
        expect(self.part("journey-end")).to_be_visible()

    def test_high_school_exam_ending_cuts_to_the_retake_month(self):
        self.page.goto(PAGE)
        self.open_entry("中学", "examReturn")
        self.choose(1)
        expect(self.part("feedback-text")).to_contain_text("化学卷没写完")
        self.part("related-experience").click()
        expect(self.part("context")).to_contain_text("从北大退学后，你回到长沙复读")
        self.part("options").get_by_role("button", name="每天上午做一套理综，下午再做一套卷").click()
        self.page.reload()
        expect(self.part("feedback-text")).to_contain_text("位列湖南理科第一")
        self.advance()
        expect(self.page.locator(".chapter-cut")).to_have_count(0)
        expect(self.part("context")).to_contain_text("这一次家里让你自己填志愿")

    def test_second_and_third_continuations_keep_the_later_campus_jobs_story(self):
        self.page.set_viewport_size({"width": 320, "height": 720})
        self.page.emulate_media(reduced_motion="reduce")
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.open_entry("大学与深造", "canteenJob")
        expect(self.part("context")).to_contain_text("钱大多花在伙食上")
        for _ in range(2):
            self.choose(0)
        self.expect_scene_image("campusOrders")
        self.choose(0)
        self.expect_scene_image("campusOrders-ending")
        companion = self.part("kanshan-companion")
        expect(companion).to_contain_text("刘看山")
        expect(self.part("continuation").get_by_role("button")).to_have_text("走到大三")
        self.page.wait_for_function(
            "img => img.complete && img.naturalWidth > 0", arg=companion.locator("img").element_handle())
        self.page.reload()
        self.expect_scene_image("campusOrders-ending")
        expect(companion).to_be_visible()
        self.action("step-evidence").click()
        evidence = self.part("step-evidence")
        expect(evidence.locator("summary")).to_be_focused()
        expect(evidence.get_by_role("link")).to_have_attribute("href", "https://www.zhihu.com/answer/2044430611742446713")
        expect(evidence).to_contain_text("校园论坛列出")
        self.close_stage_menu()
        self.part("question").focus()
        self.page.keyboard.press("Space")
        expect(self.part("question")).to_contain_text("家里供不起再备考一年")
        self.expect_scene_image("prepareForGraduateExamOnOneTry")
        expect(companion).to_have_count(0)
        expect(self.page.locator(".chapter-cut")).to_have_count(0)
        self.page.reload()
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("不用再问家里要生活费")
        self.advance()
        options = self.part("options").get_by_role("button")
        expect(options.nth(0)).to_contain_text("研二拿到两万元奖金")
        expect(options.nth(1)).to_contain_text("研究生国家奖学金")
        expect(self.page.locator(".chapter-cut")).to_have_count(0)
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("把奖金的一半寄回家")

    def test_pickup_chapters_follow_the_selected_action(self):
        cases = (
            ("童年与小学", "pickupSchool", (0, 0), "托管五点半结束", "下午五点五十"),
            ("童年与小学", "pickupSchool", (1,), "小艺从五月起就上社区晚托", "白沙社区党群服务中心"),
        )
        for stage, scene, selections, opening, result in cases:
            with self.subTest(scene=scene, selections=selections):
                self.page.goto(PAGE)
                self.page.evaluate("(key) => localStorage.removeItem(key)", STORAGE_KEY)
                self.page.reload()
                self.open_entry(stage, scene)
                for selection in selections:
                    self.choose(selection)
                self.part("related-experience").click()
                expect(self.part("context")).to_contain_text(opening)
                self.choose(0)
                self.page.reload()
                expect(self.part("feedback-text")).to_contain_text(result)

    def test_debt_ending_reads_as_prose_before_the_next_story_and_tools(self):
        self.page.set_viewport_size({"width": 320, "height": 680})
        self.page.goto(PAGE)
        self.open_entry("安家与两地生活", "debt")
        self.choose(1)
        self.page.reload()

        outcome = self.part("feedback-text")
        expect(outcome).to_have_class("story-prose")
        expect(outcome).to_contain_text("先把卡债还完，再攒下一点钱")
        related = self.part("related-experience")
        next_title = "发薪日，房租和卡债都等着"
        expect(related).to_have_text(next_title)
        expect(related).to_have_accessible_description("另一段亲历")
        expect(related.locator(".story-chapter-icon")).to_be_visible()
        expect(self.page.locator("#ending-story-kind")).to_be_hidden()
        handoff = self.part("chapter-handoff")
        expect(handoff).to_have_count(0)
        self.assertGreaterEqual(related.bounding_box()["height"], 44)
        expect(self.part("context")).to_have_count(0)
        expect(self.part("options")).to_have_count(0)
        source = self.page.get_by_role("button", name="原文出处")
        pack = self.page.get_by_role("button", name="查看和下载经验包")
        for action, label in ((source, "原文出处"), (pack, "查看和下载经验包")):
            expect(action).to_have_text(label)
            self.assertGreaterEqual(action.bounding_box()["width"], 44)
            self.assertGreaterEqual(action.bounding_box()["height"], 44)
        self.assertLess(outcome.bounding_box()["y"], related.bounding_box()["y"])
        self.assertLess(related.bounding_box()["y"], source.bounding_box()["y"])
        self.assertLess(related.bounding_box()["y"], pack.bounding_box()["y"])

        source.click()
        expect(self.part("step-links").get_by_role("link")).to_have_attribute(
            "href", "https://www.jiemian.com/article/4568338.html")
        self.close_stage_menu()
        related.focus()
        related.press("Enter")
        expect(self.part("question")).to_have_text(next_title)
        expect(self.part("question")).to_be_focused()
        expect(handoff).to_be_visible()
        expect(handoff).to_have_accessible_name("另一段亲历")
        expect(handoff).to_have_text("")
        expect(outcome).to_have_count(0)
        self.page.reload()
        expect(handoff).to_be_visible()
        expect(self.part("context").locator("p").first).to_contain_text("工资到账，先得留下一千八交房租")
        expect(self.part("context")).not_to_contain_text("做起了销售")
        current_step = self.page.locator('.flow-ribbon [aria-current="step"]')
        expect(current_step).to_have_text(next_title)
        expect(current_step).to_be_in_viewport(ratio=0.95)
        expect(outcome).to_have_count(0)
        self.choose(0)
        self.page.reload()
        expect(handoff).to_have_count(0)
        expect(outcome).to_contain_text("欠款还没清完")

    def test_ending_keys_follow_the_next_story_even_with_an_unread_alternative(self):
        for key in ("Enter", "Space"):
            with self.subTest(key=key):
                self.page.goto(PAGE)
                self.page.evaluate("(key) => localStorage.removeItem(key)", STORAGE_KEY)
                self.page.reload()
                self.open_entry("退休与晚年", "careHomeRoom")
                self.choose(0)
                expect(self.part("feedback-text")).to_contain_text("入住后吃穿方便些")
                next_story = self.part("next-stories").get_by_role("button")
                expect(next_story).to_have_count(1)
                expect(next_story).to_contain_text("晚年结伴，先合住还是登记")
                expect(next_story).to_have_attribute("aria-keyshortcuts", "Enter Space")

                expect(self.part("ending-alternatives")).to_be_visible()
                self.page.keyboard.press(key)
                expect(self.part("question")).to_have_text("晚年结伴，先合住还是登记")

    def test_ending_directions_switch_between_alternatives_and_the_next_story(self):
        self.page.set_viewport_size({"width": 320, "height": 680})
        for key in ("Enter", "Space"):
            with self.subTest(key=key):
                self.page.goto(PAGE)
                self.page.evaluate("(key) => localStorage.removeItem(key)", STORAGE_KEY)
                self.page.reload()
                self.open_entry("退休与晚年", "careHomeRoom")
                self.choose(0)
                disclosure = self.action("ending-alternatives")
                recommendations = self.part("next-stories")
                recommendation = recommendations.get_by_role("button")
                alternative = self.part("ending-alternatives").get_by_role("button")

                expect(disclosure).to_have_count(0)
                expect(alternative).to_be_visible()
                self.assertLess(recommendation.bounding_box()["y"], alternative.bounding_box()["y"])
                expect(alternative.locator("svg.lucide-split")).to_be_visible()
                expect(recommendation.locator("svg.lucide-chevron-right")).to_be_visible()
                self.page.keyboard.press("ArrowDown")
                expect(recommendation).to_be_focused()
                self.page.keyboard.press("ArrowRight")
                expect(alternative).to_be_focused()
                self.page.keyboard.press(key)
                expect(self.part("feedback-text")).to_contain_text("你在青岛办了居家养老服务")

    def test_ending_disclosure_compares_unread_actions_and_keeps_the_original_result(self):
        self.page.set_viewport_size({"width": 320, "height": 680})
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.open_entry("安家与两地生活", "debt")
        self.choose(1)
        disclosure = self.action("ending-alternatives")
        alternatives = self.part("ending-alternatives")
        expect(disclosure).to_have_count(0)
        expect(alternatives).to_be_visible()
        expect(self.part("related-experience")).to_be_visible()
        alternatives.get_by_role("button", name="把欠款情况告诉父母").click()
        expect(self.part("feedback-text")).to_contain_text("帮你承担一部分")
        expect(disclosure).to_have_count(0)
        expect(self.part("continuation")).to_be_visible()
        self.page.reload()
        expect(self.part("feedback-text")).to_contain_text("帮你承担一部分")
        self.open_drawer_section("comparison")
        expect(self.part("comparison")).to_contain_text("做起了销售")

    def test_perspective_comparison_can_revisit_a_fork_in_the_previous_chapter(self):
        self.page.goto(PAGE)
        self.open_entry("大学与深造", "firstCampusTrip")
        self.choose(1)
        self.choose(0)
        self.advance()
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("你们一起吃了饭")
        self.action("compare-perspectives").press("Enter")
        compare = self.page.get_by_role("navigation", name="对照人物走法")
        compare.get_by_role("button", name=re.compile("去看和室友同车的新生")).click()
        self.choose(0)
        expect(self.part("question")).to_have_text("出了站，怎么去学校？")
        self.page.reload()
        expect(self.part("question")).to_have_text("出了站，怎么去学校？")
        self.open_records()
        expect(self.part("journal")).to_contain_text("和新同学一起去吃饭")

    def test_new_campus_actions_follow_their_reported_outcomes(self):
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.choose(2)
        expect(self.part("question")).to_have_text("报到第一晚，寄来的被褥还没拿到怎么办？")
        expect(self.part("context")).to_contain_text("寄来的被褥还没拿进宿舍")
        expect(self.part("options").get_by_role("button").first).to_contain_text("已经关门")
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("第一晚，你有了被子盖")
        self.open_tools()
        self.part("step-evidence").locator("summary").click()
        expect(self.part("step-links").get_by_role("link")).to_have_attribute("href", "https://news.xjtu.edu.cn/info/1033/186850.htm")
        self.action("entries").click()
        self.page.locator('[data-pack="campus"]').click()
        self.choose(0)
        self.part("options").get_by_role("button", name="跟迎上来的学长坐校车").click()
        expect(self.part("question")).to_have_text("到了体育馆，接待你的学姐就在报到点")
        expect(self.part("feedback-text")).to_contain_text("新体育馆")
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("约半小时")
        self.open_tools()
        self.part("step-evidence").locator("summary").click()
        expect(self.part("step-links").get_by_role("link")).to_have_attribute("href", "https://news.sjtu.edu.cn/mtjj/20180405/52624.html")

    def test_job_recommendation_opens_on_its_own_setting_and_keeps_text_near_the_art(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.emulate_media(reduced_motion="reduce")
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.open_entry("大学与深造", "graduateWork")
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("在北京做建筑设计")
        self.part("next-stories").get_by_role("button", name=re.compile("入职后，熟悉新团队")).click()
        expect(self.part("context")).to_contain_text("上海一个中台组")
        expect(self.part("previous-outcome")).to_have_count(0)
        self.expect_scene_image("learnNewJobFromRecords")
        image = self.part("scene-image").bounding_box()
        heading = self.page.locator(".story-heading").bounding_box()
        gap = heading["y"] - (image["y"] + image["height"])
        self.assertGreaterEqual(gap, 0)
        self.assertLess(gap, 48)
        self.page.reload()
        expect(self.part("context")).to_contain_text("上海一个中台组")

    def test_arriving_at_the_shanghai_dorm_offers_the_first_night_and_next_day(self):
        self.page.context.set_offline(True)
        self.page.set_viewport_size({"width": 320, "height": 844})
        self.page.goto(PAGE)
        self.open_entry("大学与深造", "campusCheckInWithVolunteers")
        self.choose(0)
        expect(self.part("question")).to_have_text("到了宿舍楼")
        expect(self.part("question")).to_have_class(re.compile(r"\bstory-title--caption\b"))
        expect(self.page.locator(".story-result-action")).to_have_count(0)
        options = self.part("next-stories")
        expect(options.get_by_role("button", name="报到第一晚，被褥还没拿到")).to_be_visible()
        expect(options.get_by_role("button", name="开学后，没课的时间怎么过")).to_be_visible()
        options.get_by_role("button", name="报到第二天，和新同学一起吃饭").click()
        expect(self.part("question")).to_have_text("哥哥走了，想起昨晚一起打扑克的同学")
        expect(self.part("context")).to_contain_text("第二天，哥哥走了")
        expect(self.part("previous-outcome")).to_have_count(0)
        self.page.reload()
        expect(self.part("options").get_by_role("button", name="和新同学一起去吃饭")).to_be_visible()
        toggle_map = self.page.locator('[data-canvas-action="toggle-map"]')
        toggle_map.click()
        flow_map = self.page.locator('[data-canvas="map"]')
        expect(flow_map.locator(".flow-node--visited")).to_have_count(1)
        expect(flow_map.locator(".flow-map-edge--walked")).to_have_count(1)
        toggle_map.click()
        self.open_records()
        saved = self.part("journal")
        saved.get_by_role("button", name="跟学姐去办手续，再去宿舍").click()
        expect(saved).to_contain_text("约半小时")

    def test_story_titles_are_quiet_and_do_not_announce_the_action_twice(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.goto(PAGE)
        heading = self.part("question")
        home_size = heading.evaluate("heading => parseFloat(getComputedStyle(heading).fontSize)")
        self.open_entry("工作与转向", "startBrand")
        expect(heading).to_have_text("想做自己的品牌，孩子还不能上托班")
        expect(heading).to_have_css("clip-path", "inset(50%)")
        expect(self.part("context")).to_contain_text("孩子还没有到能上托班的时候")
        button = self.part("options").get_by_role("button", name="等孩子能上托班再启动")
        expect(button).to_be_visible()
        button.click()
        expect(heading).to_have_css("clip-path", "inset(50%)")
        expect(self.part("feedback-text")).to_contain_text("到了面料市场")
        expect(self.page.locator(".story-result-action")).to_have_count(0)

        self.action("entries").click()
        self.open_entry("大学与深造", "campusRideFromStation")
        expect(heading).to_have_text("出了站，怎么去学校？")
        expect(heading).to_have_css("clip-path", "none")
        story_size = heading.evaluate("heading => parseFloat(getComputedStyle(heading).fontSize)")
        self.assertLess(story_size, home_size)
        prose = self.part("context").locator("p").first
        expect(prose).to_be_visible()
        self.assertLess(story_size, prose.evaluate("p => parseFloat(getComputedStyle(p).fontSize)"))

    def test_campus_free_time_connects_to_the_chosen_check_in_route(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        title = self.part("question")
        earlier = [self.scene_titles["firstCampusTrip"]]
        self.choose(0)
        earlier.append(title.inner_text())
        self.part("options").get_by_role("button", name="跟迎上来的学长坐校车").click()
        earlier.append(title.inner_text())
        self.choose(0)
        expect(title).to_have_text("到了宿舍楼")

        toggle_map = self.page.locator('[data-canvas-action="toggle-map"]')
        toggle_map.click()
        flow_map = self.page.locator('[data-canvas="map"]')
        flow_map.get_by_role("button", name="全图", exact=True).click()
        flow_map.locator(".flow-node--continuation", has_text="开学后，没课的时间怎么过").click()
        expect(flow_map.locator(".flow-node--current")).to_contain_text("没课的时候，你想做什么？")
        steps = flow_map.locator(".flow-node--visited .flow-node-title")
        expect(steps).to_have_text(earlier)
        expect(flow_map.locator(".flow-map-edge--walked")).to_have_count(3)
        expect(flow_map.get_by_role("button", name="回播本路线 · 4 幕")).to_be_visible()

        self.page.reload()
        expect(title).to_have_text("没课的时候，你想做什么？")
        toggle_map.click()
        expect(steps).to_have_text(earlier)
        expect(flow_map.locator(".flow-map-edge--walked")).to_have_count(3)

        toggle_map.click()
        self.quick("back").click()
        expect(title).to_have_text("到了宿舍楼")
        toggle_map.click()
        flow_map.get_by_role("button", name="当前路线", exact=True).click()
        linked = flow_map.locator(".flow-node--retained", has_text="没课的时候，你想做什么？")
        expect(linked).to_have_attribute("aria-description", "接在这幕之后 · 到了宿舍楼")
        expect(flow_map.locator(".flow-map-edge--related")).to_have_count(1)
        self.page.set_viewport_size({"width": 1280, "height": 1200})
        self.open_canvas_more(flow_map)
        flow_map.get_by_role("button", name="收起全部", exact=True).click()
        flow_map.get_by_role("button", name="展开全部", exact=True).click()
        expect(flow_map.locator(".flow-map-zoom")).to_have_text("100%")
        expect(flow_map.locator(".flow-node--current")).to_be_in_viewport(ratio=0.99)
        expect(flow_map.locator(".flow-node--continuation", has_text="报到第二天")).to_be_in_viewport(ratio=0.99)
        expanded = flow_map.get_by_role("navigation", name="刚展开的情境")
        expect(expanded).to_contain_text("和当前路线相连")
        expanded.get_by_role("button", name=re.compile("没课的时候")).click()
        expect(linked).to_be_in_viewport(ratio=0.99)

    def test_canvas_reopens_a_recorded_scene_with_its_earlier_chapters(self):
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        title = self.part("question")
        options = self.part("options").get_by_role("button")
        suggestions = self.part("next-stories")
        earlier = [self.scene_titles["firstCampusTrip"]]
        self.choose(0)
        earlier.append(title.inner_text())
        self.part("options").get_by_role("button", name="跟迎上来的学长坐校车").click()
        earlier.append(title.inner_text())
        options.first.click()
        suggestions.get_by_role("button", name="开学后，没课的时间怎么过？", exact=False).click()
        earlier.append(title.inner_text())
        options.first.click()
        earlier.append(title.inner_text())
        options.first.click()
        suggestions.get_by_role("button", name=self.scene_titles["retakeClasses"], exact=False).click()
        earlier.append(title.inner_text())
        options.first.click()
        revisited_title = title.inner_text()

        self.action("entries").click()
        self.open_entry("大学与深造", "retakeClasses")
        options.first.click()
        expect(title).to_have_text(revisited_title)
        self.page.reload()

        toggle_map = self.page.locator('[data-canvas-action="toggle-map"]')
        toggle_map.click()
        flow_map = self.page.locator('[data-canvas="map"]')
        steps = flow_map.locator(".flow-node--visited .flow-node-title")
        expect(steps).to_have_text(earlier[-1:])
        flow_map.get_by_role("button", name=re.compile(r"^经历记录 ·")).click()
        flow_map.get_by_role("button", name="全图", exact=True).click()
        flow_map.locator(".flow-node--record", has_text=revisited_title).first.click()
        expect(flow_map).to_have_count(0)
        expect(title).to_have_text(revisited_title)
        toggle_map.click()
        expect(steps).to_have_text(earlier)
        expect(flow_map.get_by_role("button", name="回播本路线 · 7 幕", exact=True)).to_be_visible()
        self.page.reload()
        toggle_map.click()
        expect(steps).to_have_text(earlier)

    def test_single_choice_hike_ending_offers_a_different_descent(self):
        self.page.goto(PAGE)
        self.open_entry("日常与关系", "mountainBusAfterWalking")
        self.choose(0)
        options = self.part("next-stories")
        expect(options.get_by_role("button")).to_have_count(2)
        expect(options.get_by_role("button", name="下山坐索道")).not_to_have_accessible_description("另一段亲历")
        expect(options.get_by_role("button", name="下山坐索道").locator(".story-chapter-icon")).to_have_count(0)
        options.get_by_role("button", name="下山坐索道").click()
        expect(self.part("feedback-text")).to_contain_text("索道")
        expect(self.part("previous-outcome")).to_have_count(0)

    def test_hike_ending_can_open_on_a_similar_route_disruption(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.open_entry("日常与关系", "mountain")
        self.part("options").get_by_role("button", name="索道要等两小时").click()
        self.choose(0)
        next_story = self.part("next-independent")
        expect(next_story).to_have_text("常坐的 9 号线停运，等叫车还是马上改线？")
        expect(next_story).to_have_accessible_description("另一段亲历")
        expect(next_story.locator(".story-chapter-icon")).to_be_visible()
        next_story.click()
        expect(self.part("context")).to_contain_text("上海松江的早高峰")
        expect(self.part("previous-outcome")).to_have_count(0)
        expect(self.part("options").get_by_role("button")).to_have_count(2)
        self.page.reload()
        expect(self.part("context")).to_contain_text("上海松江的早高峰")

    def test_followups_open_matching_situations_without_carrying_the_previous_result(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.context.set_offline(True)
        for stage, opening, next_title, first_line in (
            ("大学与深造", "filmScreenReaderWithRoommate", "博士开学，父亲要一起来陪读吗", "清华博士开学了"),
            ("伴侣与家庭", "leaveAfterWedding", "发薪日，房租和卡债都等着", "工资到账，先得留下一千八交房租"),
            ("伴侣与家庭", "settleNurseryRefundThroughMediation", "想退课，分期怎么办", "学费办的是分期"),
        ):
            with self.subTest(opening=opening):
                self.page.goto(PAGE)
                self.open_entry(stage, opening)
                self.choose(0)
                next_story = self.part("next-stories").get_by_role("button").first
                expect(next_story).to_contain_text(next_title)
                expect(next_story).to_have_accessible_description("另一段亲历")
                expect(next_story.locator(".story-chapter-icon")).to_be_visible()
                next_story.click()
                expect(self.part("context")).to_contain_text(first_line)
                expect(self.part("previous-outcome")).to_have_count(0)
                expect(self.part("chapter-handoff")).to_be_visible()
                if opening == "filmScreenReaderWithRoommate":
                    expect(self.part("question")).to_have_class(re.compile(r"\bstory-title--hidden\b"))
                    expect(self.part("context").locator('p:first-child [data-part="chapter-handoff"]')).to_be_visible()

    def test_related_scenario_is_available_even_after_it_has_been_played(self):
        self.page.goto(PAGE)
        self.open_entry("童年与小学", "uniform")
        self.choose(0)
        self.action("entries").click()
        self.open_entry("中学", "undercut")
        self.choose(0)
        option = self.part("next-stories").get_by_role("button", name="天冷了，去哪里换一套合身的校服")
        expect(option).not_to_contain_text("已走过")
        icon = option.get_by_role("img", name="已走过")
        expect(icon).to_be_visible()
        expect(icon).to_have_attribute("title", "已走过")
        option.click()
        expect(self.part("question")).to_have_text("校服穿小了，去哪里换一套？")
        expect(self.page.locator(".chapter-cut")).to_have_count(1)
        expect(self.part("previous-outcome")).to_have_count(0)
        self.page.reload()
        expect(self.part("question")).to_have_text("校服穿小了，去哪里换一套？")

    def test_related_scenario_remembers_a_choice_undone_before_leaving(self):
        self.page.goto(PAGE)
        self.open_entry("童年与小学", "uniform")
        self.choose(0)
        self.quick("back").click()
        self.close_stage_menu()
        self.action("entries").click()
        self.page.reload()
        self.open_entry("中学", "undercut")
        self.choose(0)
        option = self.part("next-stories").get_by_role("button", name="天冷了，去哪里换一套合身的校服")
        expect(option.get_by_role("img", name="已走过")).to_be_visible()

    def test_game_route_reaches_the_dorm_decision_before_retakes(self):
        self.page.context.set_offline(True)
        self.page.set_viewport_size({"width": 360, "height": 740})
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campusTime"]').click()
        self.part("options").get_by_role("button", name="回宿舍打游戏").click()
        expect(self.part("question")).to_have_text("学长们赶招聘会，你看着自己的简历")
        self.expect_scene_image("uninstallCollegeGames")
        expect(self.part("context")).to_contain_text("八门课没过")
        paragraphs = self.part("context").locator("p")
        expect(paragraphs).to_have_count(2)
        expect(paragraphs.first).to_contain_text("自己的简历")
        expect(paragraphs.first).to_be_visible()
        expect(paragraphs.last).to_be_visible()
        expect(self.part("feedback-text")).not_to_contain_text("手机上也只留下了音乐和新闻")
        self.page.reload()
        self.part("options").get_by_role("button", name="把电脑上的游戏都卸掉").click()
        expect(self.part("question")).to_contain_text("怎么安排")
        expect(self.part("feedback-text")).to_contain_text("手机上也只留下了音乐和新闻")
        self.open_tools()
        self.part("step-evidence").locator("summary").click()
        expect(self.part("step-links")).to_contain_text("幡然醒悟 大三一年提高绩点")
        expect(self.part("step-links")).to_contain_text("何颖")
        self.page.reload()
        expect(self.part("question")).to_contain_text("怎么安排")
        self.choose(0)
        options = self.part("options").get_by_role("button")
        expect(options).to_have_count(2)
        expect(options.first).not_to_contain_text("另一位当事人")
        expect(options.last).not_to_contain_text("另一位当事人")
        expect(options.last).not_to_contain_text("闻明帅")
        expect(options.last).to_contain_text("能帮忙的室友")

    def test_refund_ends_and_reconnect_continues_only_on_the_same_question(self):
        self.page.goto(PAGE)
        self.open_entry("日常与关系", "courseRefund")
        self.choose(0)
        expect(self.part("continuation")).to_have_count(0)
        self.action("close-ending").click()
        self.action("entries").click()
        self.open_entry("日常与关系", "reconnect")
        self.part("options").get_by_role("button", name="先发一句生日问候").click()
        expect(self.part("feedback-text")).to_contain_text("对方回你")
        related = self.part("related-experience")
        expect(related).to_have_text("重新聊过之后，还想保持联系吗？")
        related.click()
        expect(self.part("context")).to_contain_text("好久没联系的老同学，又聊上了")
        options = self.part("options").get_by_role("button")
        expect(options).to_have_count(2)
        options.nth(1).click()
        self.page.reload()
        expect(self.part("feedback-text")).to_contain_text("联系后来淡下去")
        self.open_records()
        expect(self.part("journal")).to_contain_text("2 条记录")
        expect(self.part("continuation")).to_have_count(0)

    def test_single_track_shows_its_last_result_and_can_pause_earlier(self):
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campusMoney"]').click()
        self.part("options").get_by_role("button", name="先在校内做兼职").click()
        self.choose(0)
        self.open_tools()
        self.action("finish").click()
        expect(self.part("continuation")).to_be_hidden()
        expect(self.part("ending").locator("p").first).to_be_visible()
        self.action("resume").click()
        self.part("options").get_by_role("button", name="辞掉食堂兼职，周末去发传单").click()
        expect(self.part("question")).to_contain_text("校园论坛有人需要帮忙做表格和排版")
        self.page.reload()
        expect(self.part("question")).to_contain_text("校园论坛有人需要帮忙做表格和排版")
        only_choice = self.part("options").get_by_role("button", name="发帖子，接第一批排版和表格的小单")
        expect(only_choice).to_have_attribute("aria-keyshortcuts", "Enter Space")
        self.action("stage-menu").focus()
        self.page.keyboard.press("Enter")
        expect(self.part("stage-drawer")).to_be_visible()
        self.close_stage_menu()
        self.part("question").focus()
        self.page.keyboard.press("Enter")
        expect(self.part("options").get_by_role("button")).to_have_count(0)
        expect(self.part("feedback-text")).to_contain_text("大二时月收入三千多元")

    def test_partial_host_restores_local_state(self):
        self.page.add_init_script("window.openai = {};")
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.choose(0)
        self.page.reload()
        expect(self.part("question")).to_have_text("出了站，怎么去学校？")

    def test_saved_terminal_action_reveals_the_scene_and_can_go_back(self):
        self.page.goto(PAGE)
        self.page.evaluate("""key => localStorage.setItem(key, JSON.stringify({
            modelContent: {
                choices: ["把室友同车的安排说清楚，和家里商量自己坐车", "出站按约定找室友，一起坐车去学校"]
            },
            privateContent: {
                version: 3,
                pack: 'campus',
                path: [{ jump: 'firstCampusTrip' }, { pick: 0 }, { pick: 0 }]
            }
        }))""", STORAGE_KEY)
        self.page.reload()
        self.action("return-to-story").click()
        self.expect_scene_image("campusRideFromStation")
        expect(self.part("feedback-text")).to_contain_text("室友就在出站口等你")
        self.open_tools()
        self.part("navigation").get_by_text("回看路线", exact=True).click()
        self.action("back").click()
        self.expect_scene_image("campusRideFromStation")
        expect(self.part("options").get_by_role("button")).to_have_count(2)
        expect(self.part("continuation")).to_be_hidden()

    def test_saved_journey_stops_when_its_recorded_followup_was_already_played(self):
        self.page.goto(PAGE)
        self.page.evaluate("""key => localStorage.setItem(key, JSON.stringify({
            privateContent: {
                version: 3, playerChoices: true,
                pack: 'college',
                path: [{ jump: 'delayCourse' }, { pick: 0 }],
                completed: [{ pack: 'college', path: [{ jump: 'askAboutDiscontinuedCourse' }, { pick: 0 }] }]
            }
        }))""", STORAGE_KEY)
        self.page.goto(PAGE + "?view=story")
        expect(self.part("feedback-text")).to_contain_text("老师已经退休")
        expect(self.part("continuation")).to_have_count(0)
        self.action("close-ending").click()
        expect(self.part("journal")).to_contain_text("1 条记录")

    def test_old_family_trip_keeps_the_housing_choice_in_the_journal(self):
        self.page.goto(PAGE)
        self.page.evaluate("""key => localStorage.setItem(key, JSON.stringify({
            privateContent: {
                version: 3, playerChoices: true,
                path: [{ jump: 'family' }, { pick: 0 }, { pick: 0 }, { pick: 0 }]
            }
        }))""", STORAGE_KEY)
        self.page.goto(PAGE + "?view=story")
        expect(self.part("feedback-text")).to_contain_text("每月再排一次一家人的自驾游")
        expect(self.part("continuation")).to_have_count(0)
        self.action("close-ending").click()
        expect(self.part("earned-pack")).to_contain_text("共 2 步。")
        self.page.reload()
        self.open_records()
        journal = self.part("journal")
        journal.get_by_role("button", name="这几年，要不要在工作城市另安个家？", exact=False).click()
        expect(journal.get_by_text("在工作城市买下小两居，让孩子住过来", exact=True)).to_be_visible()

    def test_obsolete_snapshot_opens_home(self):
        self.page.goto(PAGE)
        self.page.evaluate("""key => localStorage.setItem(key, JSON.stringify({
            privateContent: {
                version: 2,
                pack: 'campus',
                path: [{ jump: 'firstCampusTrip' }, { pick: 0 }]
            }
        }))""", STORAGE_KEY)
        self.page.goto(PAGE + "?view=story")
        expect(self.page.locator('[data-pack="campus"]')).to_be_visible()
        expect(self.part("question")).to_have_text("走进别人的生活")
        expect(self.page).to_have_url(PAGE)

    def test_full_host_restores_main_and_comparison(self):
        self.page.add_init_script("""
            const hostKey = 'test-host-state';
            window.openai = {
                widgetState: JSON.parse(sessionStorage.getItem(hostKey)),
                setWidgetState: state => sessionStorage.setItem(hostKey, JSON.stringify(state))
            };
        """)
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.choose(0)
        self.choose(0)
        self.revise_campus_route()
        self.assertIsNone(self.page.evaluate("key => localStorage.getItem(key)", STORAGE_KEY))
        self.page.reload()
        expect(self.part("question")).to_have_text("跟哥哥在校园转了一圈，认不出回宿舍的路")
        self.open_tools()
        self.part("comparison").locator("summary").click()
        self.action("switch-route").click()
        expect(self.part("feedback-text")).to_contain_text("室友就在出站口等你")
        expect(self.part("continuation")).to_have_count(0)
        self.action("close-ending").click()
        self.page.reload()
        self.open_tools()
        expect(self.part("journal")).to_contain_text("1 条记录")
        self.part("comparison").locator("summary").click()
        self.action("switch-route").click()
        expect(self.part("question")).to_have_text("跟哥哥在校园转了一圈，认不出回宿舍的路")

    def test_host_without_snapshot_starts_from_local_state(self):
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.choose(0)
        self.page.add_init_script("window.openai = { setWidgetState() {} };")
        self.page.reload()
        expect(self.part("question")).to_have_text("出了站，怎么去学校？")

    def test_directory_random_opens_an_unseen_scene_after_reload(self):
        self.page.context.set_offline(True)
        self.page.add_init_script("Math.random = () => 0")
        self.page.goto(PAGE)
        self.action("random").press("Enter")
        self.expect_scene_image("firstCampusTrip-selection")
        expect(self.part("question")).to_be_focused()
        self.action("entries").click()
        self.page.reload()
        self.action("random").click()
        self.expect_scene_image("quitForChild")

    def test_directory_previews_open_the_selected_scene_offline(self):
        self.page.set_viewport_size({"width": 320, "height": 700})
        self.page.emulate_media(reduced_motion="reduce")
        self.page.context.set_offline(True)
        self.page.add_init_script("Math.random = () => window.name === 'another-draw' ? 0.85 : 0.12")
        scripts = []
        self.page.on("request", lambda request: scripts.append(request.url) if request.resource_type == "script" else None)
        self.page.goto(PAGE)
        hero = self.part("directory-hero")
        thumbnails = hero.locator("[data-preview]")
        expect(thumbnails).to_have_count(3)
        self.assertTrue(any("/assets/offline-" in url for url in scripts), scripts)
        self.assertFalse(any("/assets/index-" in url or not url.startswith("file:") for url in scripts), scripts)
        expect(self.action("toggle-preview-rotation")).to_have_text("播放轮播")
        opening_ids = "buttons => buttons.map(button => button.dataset.preview)"
        first_draw = thumbnails.evaluate_all(opening_ids)
        self.page.evaluate("window.name = 'another-draw'")
        self.page.reload()
        expect(thumbnails).to_have_count(3)
        second_draw = thumbnails.evaluate_all(opening_ids)
        self.assertNotEqual(first_draw, second_draw)
        self.assertEqual(len(set(second_draw)), 3)
        self.assertEqual(len(set(thumbnails.all_inner_texts())), 3)
        icon = self.page.locator(".masthead .brand-icon")
        self.page.wait_for_function("icon => icon.complete && icon.naturalWidth > 0", arg=icon.element_handle())
        self.assertEqual(
            icon.evaluate("icon => icon.src"),
            self.page.locator('link[rel="icon"]').evaluate("icon => icon.href"),
        )
        expect(hero.get_by_role("heading", level=2)).to_have_text("走进别人的生活")
        expect(self.page.get_by_role("searchbox")).to_be_in_viewport(ratio=0.95)
        expect(hero.get_by_role("heading", level=3)).to_have_text(self.scene_titles[second_draw[0]])
        cover = hero.locator(".directory-shot img")
        first_cover = urljoin(PAGE, f"scenes/{self.scene_images[second_draw[0]].name}")
        expect(cover).to_have_attribute("src", first_cover)
        self.page.wait_for_function("img => img.complete && img.naturalWidth > 0", arg=cover.element_handle())
        preload = self.page.locator('link[rel="preload"][as="image"]')
        expect(preload).to_have_count(1)
        expected_compact = f"./scenes/{compact_scene_filename(self.scene_images[second_draw[0]].name)}"
        expect(preload).to_have_attribute("imagesrcset", re.compile(re.escape(expected_compact) + r" 832w, "))
        self.assertEqual(cover.evaluate("img => img.currentSrc"), urljoin(PAGE, expected_compact))
        expect(preload).to_have_attribute("fetchpriority", "high")
        preview = thumbnails.nth(1)
        selected = second_draw[1]
        preview.focus()
        self.page.keyboard.press("Enter")
        expect(preview).to_have_attribute("aria-pressed", "true")
        expect(hero.get_by_role("heading", level=3)).to_have_text(self.scene_titles[selected])
        expect(cover).to_have_count(1)
        expect(cover).to_have_attribute("src", urljoin(PAGE, f"scenes/{self.scene_images[selected].name}"))
        self.page.wait_for_function("img => img.complete && img.naturalWidth > 0", arg=cover.element_handle())
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        hero.get_by_role("button", name="浏览全部经历").click()
        expect(self.page.get_by_role("heading", name="浏览真实经历")).to_be_focused()
        self.action("enter-featured").click()
        expect(self.part("question")).to_have_text(self.scene_titles[selected])
        expect(hero).to_have_count(0)
        self.expect_scene_image(selected)

    def test_directory_rotation_pauses_for_hover_and_keyboard_entry(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.emulate_media(reduced_motion="no-preference")
        self.page.clock.install()
        self.page.goto(PAGE)
        hero = self.part("directory-hero")
        frame_bounds = hero.locator(".directory-frame").first.bounding_box()
        frame_x = frame_bounds["x"] + frame_bounds["width"] / 2
        frame_y = frame_bounds["y"] + frame_bounds["height"] / 2
        self.page.mouse.move(frame_x, frame_y)
        self.page.mouse.move(0, 0)
        preview = hero.locator(".directory-preview")
        selected = hero.locator('[data-preview][aria-pressed="true"]')
        light = hero.locator(".directory-light")
        toggle = self.action("toggle-preview-rotation")

        def light_state():
            return light.evaluate("el => getComputedStyle(el, '::after').animationPlayState")

        expect(preview).to_have_attribute("aria-live", "off")
        expect(selected.locator(".directory-frame-progress")).to_have_count(1)
        initial = selected.get_attribute("data-preview")
        hero_height = hero.evaluate("element => element.offsetHeight")
        self.page.mouse.move(frame_x, frame_y)
        expect(preview).to_have_attribute("aria-live", "polite")
        self.assertEqual(light_state(), "paused")
        self.page.clock.fast_forward(6_100)
        expect(selected).to_have_attribute("data-preview", initial)

        self.page.mouse.move(0, 0)
        expect(preview).to_have_attribute("aria-live", "off")
        self.assertEqual(light_state(), "running")
        self.page.clock.fast_forward(6_100)
        self.assertNotEqual(initial, selected.get_attribute("data-preview"))
        self.assertEqual(hero.evaluate("element => element.offsetHeight"), hero_height)

        library_heading = self.page.locator("#directory-library-title")
        library_heading.focus()
        self.page.keyboard.press("Shift+Tab")
        expect(toggle).to_be_focused()
        expect(toggle).to_have_text("播放轮播")
        self.assertEqual(light_state(), "paused")
        paused = selected.get_attribute("data-preview")
        self.page.clock.fast_forward(6_100)
        expect(selected).to_have_attribute("data-preview", paused)

        library_heading.focus()
        expect(preview).to_have_attribute("aria-live", "polite")
        self.page.clock.fast_forward(6_100)
        expect(selected).to_have_attribute("data-preview", paused)
        toggle.press("Enter")
        expect(preview).to_have_attribute("aria-live", "off")
        self.assertEqual(light_state(), "running")
        self.page.clock.fast_forward(6_100)
        self.assertNotEqual(paused, selected.get_attribute("data-preview"))

        toggle.press("Space")
        expect(toggle).to_have_text("播放轮播")
        self.assertEqual(light_state(), "paused")
        self.page.mouse.move(0, 0)
        paused = selected.get_attribute("data-preview")
        self.page.clock.fast_forward(6_100)
        expect(selected).to_have_attribute("data-preview", paused)

    def test_directory_loads_story_card_artwork_on_approach(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.emulate_media(reduced_motion="reduce")
        self.page.add_init_script("Math.random = () => 0")
        self.page.goto(PAGE)
        card = self.part("packages").locator('[data-pack="campus"]')
        expect(card.locator("img")).to_have_count(0)
        card.evaluate("element => element.scrollIntoView({ block: 'center' })")
        image = card.locator("img")
        expect(image).to_have_attribute("src", urljoin(PAGE, f"scenes/{self.scene_images['campusRideFromStation'].name}"))
        self.page.wait_for_function("image => image.complete && image.naturalWidth > 0", arg=image.element_handle())
        thumbnail = thumbnail_scene_filename(self.scene_images["campusRideFromStation"].name)
        self.assertEqual(image.evaluate("img => img.currentSrc"), urljoin(PAGE, f"scenes/{thumbnail}"))
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        card.press("Enter")
        expect(self.part("question")).to_have_text(CAMPUS_QUESTION)

    def test_pack_cards_use_cover_artwork_without_changing_the_opening(self):
        self.page.emulate_media(reduced_motion="reduce")
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        for pack, artwork in (
            ("campus", "campusRideFromStation"),
            ("retirement", "cubeRace"),
            ("commute", "rail-cover"),
            ("pet", "takeKitten-cover"),
            ("games", "signPublisher-cover"),
        ):
            card = self.part("packages").locator(f'[data-pack="{pack}"]')
            card.scroll_into_view_if_needed()
            cover = card.locator("img")
            expect(cover).to_have_attribute("src", urljoin(PAGE, f"scenes/{self.scene_images[artwork].name}"))
            cover.evaluate("image => image.decode()")
        card.click()
        self.part("options").get_by_role("button", name=re.compile("收到发行邀约，要不要签")).click()
        self.expect_scene_image("signPublisher")

    def test_search_uses_one_focus_ring_for_each_control(self):
        self.page.goto(PAGE)
        search = self.page.get_by_role("searchbox")
        field = self.part("search").locator(".search-field")
        idle_border = field.evaluate("(el) => getComputedStyle(el).borderColor")
        search.fill("带娃")
        expect(search).to_be_focused()
        expect(search).to_have_css("outline-style", "none")
        expect(field).not_to_have_css("border-color", idle_border)

        search.press("Tab")
        clear = self.action("clear-search")
        expect(clear).to_be_focused()
        expect(clear).to_have_css("outline-style", "solid")
        expect(field).to_have_css("border-color", idle_border)

    def test_directory_and_public_search_keep_their_own_input(self):
        page = self.page
        page.set_viewport_size({"width": 320, "height": 740})
        page.goto(PAGE)
        directory = page.locator("#directory-search")
        directory.fill("我想去火星种菜")
        page.get_by_role("button", name="用这句话找公开经历").click()
        situation = page.get_by_label("描述处境或输入关键词")
        expect(directory).to_be_hidden()
        expect(situation).to_have_value("我想去火星种菜")
        situation.fill("在外地工作时怎么照顾家里的老人")
        page.get_by_role("button", name="返回目录").click()
        expect(directory).to_have_value("我想去火星种菜")
        page.get_by_role("button", name="继续找公开经历").click()
        expect(situation).to_have_value("在外地工作时怎么照顾家里的老人")
        situation.fill("")
        page.get_by_role("button", name="返回目录").click()
        page.get_by_role("button", name="用这句话找公开经历").click()
        expect(situation).to_have_value("我想去火星种菜")
        page.get_by_role("button", name="搜索经历", exact=True).click()
        expect(directory).to_be_focused()
        directory.fill("转专业")
        expect(self.part("search-results")).to_be_visible()

    def test_static_zhihu_search_uses_the_visitors_credential(self):
        page = self.page
        calls = []
        excerpt = "背景记录。" * 90 + "<em>我在家接单工作</em>，回乡照护母亲。" + "这段时间由我照看。" * 300 + "后来弟弟开始轮着接班。"
        item = {"Title": "返乡照护记录", "AuthorName": "记录者", "Url": "https://example.org/interview",
                "ContentText": excerpt}

        def official(route):
            request = route.request
            url = urlsplit(request.url)
            calls.append(url.path)
            self.assertEqual(url.hostname, "developer.zhihu.com")
            self.assertEqual(request.method, "GET")
            self.assertEqual(parse_qs(url.query)["Query"], ["返乡 & 照护"])
            self.assertEqual(request.headers["authorization"], "Bearer visitor-test")
            self.assertRegex(request.headers["x-request-timestamp"], r"^\d+$")
            self.assertNotIn("content-type", request.headers)
            if len(calls) <= 2:
                route.fulfill(status=401, json={})
            else:
                short_item = dict(item, Title="交班记录", Url="https://www.zhihu.com/question/1/answer/2",
                                  AuthorName="", ContentText="周末见面。")
                route.fulfill(json={"Code": 0, "Data": {"Items": [item, short_item, dict(item, Url="javascript:void(0)")]}})

        page.route("https://developer.zhihu.com/**", official)
        page.set_viewport_size({"width": 320, "height": 740})
        page.goto(PAGE)
        page.evaluate("localStorage.setItem('if-lines:search-model', JSON.stringify({apiKey:'retired-key'}))")
        page.reload()
        self.assertIsNone(page.evaluate("localStorage.getItem('if-lines:search-model')"))
        page.get_by_role("searchbox").fill("返乡 & 照护")
        page.get_by_role("button", name="用这句话找公开经历").click()
        expect(page.get_by_label("描述处境或输入关键词")).to_have_value("返乡 & 照护")
        expect(page.locator("#experience-search-panel").get_by_role("radio")).to_have_count(0)
        expect(self.part("search-status")).to_be_hidden()
        submit = page.get_by_role("button", name="开始搜索")
        submit.click()
        credential = page.get_by_label("知乎 Access Secret")
        expect(credential).to_be_focused()
        expect(credential).to_have_attribute("type", "password")
        self.assertEqual(calls, [])
        credential.fill("visitor-test")
        page.get_by_role("button", name="显示凭证").click()
        expect(credential).to_have_attribute("type", "text")
        page.get_by_role("button", name="隐藏凭证").click()
        expect(credential).to_have_attribute("type", "password")
        submit.click()
        expect(page.get_by_role("status").filter(has_text="知乎凭证无效")).to_be_visible()
        expect(credential).to_be_visible()
        submit.click()
        link = page.get_by_role("link", name=item["Title"])
        expect(link).to_have_count(1)
        expect(link).to_have_attribute("href", item["Url"])
        article = page.get_by_role("article").filter(has=link)
        summary = article.locator(".source-summary")
        expect(page.get_by_role("heading", name="搜索来源（2 条）")).to_be_visible()
        expect(article).to_contain_text("记录者 · example.org")
        short_card = page.get_by_role("article").filter(has_text="交班记录")
        expect(short_card).to_contain_text("作者未识别 · 知乎")
        expect(short_card.get_by_role("button")).to_have_count(0)
        expected_text = excerpt.replace("<em>", "").replace("</em>", "")

        def verify_summary():
            expect(summary).not_to_contain_text("后来弟弟开始轮着接班")
            hit = summary.locator("mark").first
            expect(hit).to_have_text("我在家接单工作")
            self.assertLess(hit.bounding_box()["y"], summary.bounding_box()["y"] + summary.bounding_box()["height"])
            self.assertLessEqual(summary.bounding_box()["height"],
                                 summary.evaluate("el => parseFloat(getComputedStyle(el).lineHeight) * 3 + 1"))
            expect(summary.locator("mark").filter(has_text="照护")).to_have_count(1)
            article.get_by_role("button", name="展开完整摘要").click()
            expect(summary).to_have_text(expected_text)
            article.get_by_role("button", name="收起摘要").click()
            expect(article.get_by_role("button", name="展开完整摘要")).to_have_attribute("aria-expanded", "false")

        verify_summary()
        self.assertNotIn("visitor-test", page.evaluate("JSON.stringify(localStorage) + JSON.stringify(sessionStorage)"))
        page.get_by_role("button", name="保存到此浏览器").click()
        page.reload()
        page.get_by_role("button", name="找公开经历").click()
        page.get_by_label("描述处境或输入关键词").fill("返乡      &     照护")
        expect(page.get_by_text("关键词模式", exact=False)).to_be_visible()
        submit.click()
        expect(link).to_be_visible()
        expect(page.locator(".search-feedback")).not_to_contain_text("没有找到能核对处境和行动的亲历")
        self.assertTrue(page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), 320)
        page.set_viewport_size({"width": 1280, "height": 900})
        verify_summary()
        self.assertEqual([path.split("/")[-1] for path in calls], ["zhihu_search", "global_search"] * 3)
        page.get_by_role("button", name="知乎凭证", exact=True).click()
        page.get_by_role("button", name="清除凭证").click()
        page.reload()
        page.get_by_role("button", name="知乎凭证", exact=True).click()
        expect(credential).to_have_value("")
        credential.fill("directory-review-test")
        page.get_by_role("button", name="显示凭证", exact=True).click()
        expect(credential).to_have_attribute("type", "text")
        self.action("enter-featured").click()
        self.action("entries").click()
        expect(credential).to_have_count(0)
        page.get_by_role("button", name="知乎凭证", exact=True).click()
        expect(credential).to_have_value("directory-review-test")
        expect(credential).to_have_attribute("type", "password")

    def test_saved_search_credential_changes_across_tabs(self):
        with ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=DIST)) as server:
            worker = Thread(target=server.serve_forever)
            worker.start()
            try:
                with self.browser.new_context() as context:
                    requests = []
                    context.route("https://developer.zhihu.com/**", lambda route: requests.append(route))
                    url = f"http://127.0.0.1:{server.server_port}/"
                    owner = context.new_page()
                    owner.goto(url)
                    owner.get_by_role("button", name="知乎凭证", exact=True).click()
                    owner_key = owner.get_by_label("知乎 Access Secret")
                    save = owner.get_by_role("button", name="保存到此浏览器")
                    clear = owner.get_by_role("button", name="清除凭证")
                    owner_key.fill("first-test")
                    save.click()

                    peer = context.new_page()
                    peer.goto(url)
                    peer.get_by_role("button", name="知乎凭证", exact=True).click()
                    peer_key = peer.get_by_label("知乎 Access Secret")
                    expect(peer_key).to_have_value("first-test")
                    peer.get_by_role("button", name="显示凭证", exact=True).click()
                    expect(peer_key).to_have_attribute("type", "text")
                    owner_key.fill("replacement-test")
                    save.click()
                    expect(peer_key).to_have_value("replacement-test")
                    expect(peer_key).to_have_attribute("type", "password")

                    peer.get_by_role("button", name="找公开经历").click()
                    peer.get_by_label("描述处境或输入关键词").fill("在外地工作，周末回家照顾父母。")
                    with peer.expect_request("**/chat/completions"):
                        peer.get_by_role("button", name="开始搜索").click()
                    expect(peer.get_by_role("button", name="取消搜索")).to_be_visible()
                    peer.get_by_role("button", name="显示凭证", exact=True).click()
                    expect(peer_key).to_have_attribute("type", "text")
                    clear.click()
                    expect(peer_key).to_have_value("")
                    expect(peer_key).to_have_attribute("type", "password")
                    requests[0].fulfill(json={"choices": [{"message": {"content": '{"zhihu":"照护","web":"采访"}'}}]})
                    submit = peer.get_by_role("button", name="开始搜索")
                    expect(submit).to_be_enabled()
                    submit.click()
                    expect(peer_key).to_be_focused()
                    self.assertEqual(len(requests), 1)

                    peer_key.fill("temporary-test")
                    owner_key.fill("another-test")
                    save.click()
                    clear.click()
                    expect(peer_key).to_have_value("temporary-test")
            finally:
                server.shutdown()
                worker.join()

    def test_static_similar_experiences_use_zhida_and_grounded_sources(self):
        page = self.page
        calls = []
        situation = "在外地工作，父母刚出院需要人照顾。"
        action = "每周五下班坐晚车回家。"
        hypothetical = "家里的存款见底了，我爸的药断了，那时候你怎么办。"
        item = {"Title": "周末回家照顾父母", "AuthorName": "受访者", "Url": "https://example.org/interview",
                "ContentText": situation + action + "后来弟弟开始轮着接班。" + hypothetical}

        def official(route):
            request = route.request
            self.assertEqual(request.headers.get("authorization"), "Bearer visitor-test")
            path = urlsplit(request.url).path
            calls.append(path.split("/")[-1])
            if path.endswith("/chat/completions"):
                self.assertEqual(request.method, "POST")
                self.assertIn(situation, request.post_data_json["messages"][0]["content"])
                if len(calls) in (12, 13):
                    route.fulfill(status=429, json={})
                    return
                content = {"zhihu": "照护父母", "web": "照护 采访"}
                if len(calls) == 4:
                    content = {"experiences": [
                        {"id": "source-01", "situation": [1, 1], "action": [2, 2], "outcome": [4, 4]}]}
                elif len(calls) == 8:
                    content = {"experiences": []}
                route.fulfill(json={"choices": [{"message": {"content": json.dumps(content, ensure_ascii=False)}}]})
            else:
                if len(calls) in (14, 15):
                    self.assertEqual(parse_qs(urlsplit(request.url).query)["Query"], [situation])
                if path.endswith("/zhihu_search"):
                    route.fulfill(json={"Code": 0, "Data": {"Items": [item]}})
                else:
                    route.fulfill(status=429, json={})

        with ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=DIST)) as server:
            worker = Thread(target=server.serve_forever)
            worker.start()
            try:
                page.route("https://developer.zhihu.com/**", official)
                requests = []
                page.on("request", lambda req: requests.append(req.url))
                page.goto(f"http://127.0.0.1:{server.server_port}/")
                directory = page.get_by_role("searchbox")
                handoff = page.get_by_role("button", name="用这句话找公开经历")
                directory.fill(situation)
                handoff.click()
                expect(page.get_by_label("描述处境或输入关键词")).to_have_value(situation)
                self.assertEqual(calls, [])
                page.get_by_label("知乎 Access Secret").fill("visitor-test")
                page.get_by_role("button", name="开始搜索").click()
                link = page.get_by_role("link", name=item["Title"])
                expect(link).to_have_attribute("href", item["Url"])
                article = page.get_by_role("article").filter(has=link)
                for excerpt in [item["AuthorName"], situation, action, "本次未能从摘要中核实后续。"]:
                    expect(article).to_contain_text(excerpt)
                expect(article.locator("dd strong")).to_have_text(action)
                expect(article).not_to_contain_text(hypothetical)
                expect(page.get_by_role("heading", name="公开亲历（1 段）")).to_be_visible()
                expect(self.part("search-status")).to_be_hidden()
                expect(page.get_by_role("status").filter(has_text="部分来源暂时不可用")).to_be_visible()

                raw_source = page.locator("article.source-card")
                expect(raw_source).to_be_hidden()
                page.get_by_text("查看搜索来源（1 条）", exact=True).click()
                expect(raw_source).to_be_visible()
                expect(raw_source.locator("a")).to_have_attribute("href", item["Url"])
                self.assertEqual(calls, ["completions", "zhihu_search", "global_search", "completions"])

                page.get_by_role("button", name="返回目录").click()
                expect(self.part("search-status")).to_be_visible()
                handoff.click()
                expect(page.get_by_label("描述处境或输入关键词")).to_have_value(situation)
                page.get_by_role("button", name="返回目录").click()
                new_query = "想辞职照顾父母，但家里还需要我的收入"
                directory.fill(new_query)
                handoff.click()
                expect(page.get_by_label("描述处境或输入关键词")).to_have_value(new_query)
                expect(article).to_have_count(0)
                expect(self.part("search-status")).to_be_hidden()
                description = page.get_by_label("描述处境或输入关键词")
                description.fill(situation)
                submit = page.get_by_role("button", name="开始搜索")
                description.press("Enter")
                expect(page.get_by_role("heading", name="搜索来源（1 条）")).to_be_visible()
                expect(page.get_by_role("status").filter(has_text="没有找到能核对处境和行动的亲历")).to_be_visible()
                expect(raw_source).to_be_visible()
                expect(page.locator("article.public-experience")).to_have_count(0)

                submit.click()
                expect(page.get_by_role("status").filter(has_text="暂时无法整理亲历")).to_be_visible()
                expect(raw_source).to_be_visible()
                submit.click()
                expect(page.get_by_role("status").filter(has_text="暂时无法整理亲历")).to_be_visible()
                expect(raw_source).to_be_visible()
                self.assertEqual(calls, ["completions", "zhihu_search", "global_search", "completions"] * 3
                                 + ["completions", "zhihu_search", "global_search"])
                self.assertFalse(any("/api/similar-experiences" in url or "visitor-test" in url for url in requests))
            finally:
                server.shutdown()
                worker.join()

    def test_search_submit_prefers_unique_exact_title_and_leaves_ambiguous_results(self):
        self.page.goto(PAGE)
        search = self.page.get_by_role("searchbox")
        self.page.set_viewport_size({"width": 390, "height": 844})
        search.fill("辞职")
        results = self.part("search-results").get_by_role("button")
        packages = self.part("packages").locator("[data-pack]")
        expect(results).to_have_count(3)
        expect(self.part("search-status")).to_have_text("找到 14 个经验包，29 个抉择")
        self.assertLess(results.first.bounding_box()["y"] - search.bounding_box()["y"], 400)
        self.assertLess(results.last.bounding_box()["y"], packages.first.bounding_box()["y"])
        title = results.first.locator("strong").inner_text()
        expect(packages.filter(has_text="包含：" + title).first).to_be_visible()
        self.page.get_by_role("button", name="查看全部 29 个情境").click()
        expect(results).to_have_count(29)
        self.page.get_by_role("button", name="收起至 3 个情境").click()
        expect(results).to_have_count(3)
        search.fill("重修")
        search.press("Enter")
        expect(search).to_be_visible()
        expect(self.part("search-results").get_by_role("button").first).to_be_visible()
        title = "重修的课和新课撞在一起，怎么安排？"
        search.fill(title)
        expect(self.part("search-status")).to_have_text("找到 2 个经验包，1 个抉择")
        search.press("Enter")
        expect(self.part("question")).to_have_text(title)

        self.action("entries").click()
        pack_title = "原专业越读越不合适"
        search.fill(pack_title)
        exact = self.page.get_by_role("navigation", name="同名经验包").get_by_role("button")
        expect(exact).to_contain_text(pack_title)
        self.assertLess(exact.bounding_box()["y"], results.first.bounding_box()["y"])
        expect(self.page.locator("[data-pack]")).to_have_count(1)
        expect(self.part("search-status")).to_have_text("找到 1 个经验包，1 个抉择")
        search.press("Enter")
        expect(self.part("question")).to_have_text(pack_title)
        expect(self.part("options").get_by_role("button")).to_have_count(5)

    def test_search_finds_conditions_and_shows_why_they_match(self):
        self.page.goto(PAGE)
        search = self.page.get_by_role("searchbox")
        search.fill("带娃上班")
        expect(self.part("search-status")).to_contain_text("用空格分开关键词")
        search.fill("带娃 上班")
        expect(self.part("search-status")).to_have_text("找到 2 个经验包，3 个抉择")
        for query, scene, condition in [
            ("浙江民办寄宿", "migrantSchool", "家里能联系浙江民办寄宿学校。"),
            ("深圳车牌", "twoHomes", "已经摇到了深圳车牌，惠州的房子也能入住。"),
            ("地铁站 当年学校", "campusRideFromStation", "当年学校在那里安排了志愿者和校车。"),
        ]:
            with self.subTest(query=query):
                search.fill(query)
                result = self.part("search-results").locator(f'[data-entry="{scene}"]')
                expect(result).to_contain_text(condition)
        result.click()
        expect(self.part("question")).to_have_text("出了站，怎么去学校？")

    def test_search_finds_and_opens_the_displayed_story_title(self):
        self.page.goto(PAGE)
        search = self.page.get_by_role("searchbox")
        for id, title in [
            ("firstCampusTrip", "家里想送你到学校"),
            ("collegeTime", "没课的时候，你想做什么？"),
            ("askCampusDirections", "跟哥哥在校园转了一圈，认不出回宿舍的路"),
            ("campusRideFromStation", "出了站，怎么去学校？"),
        ]:
            with self.subTest(id=id):
                search.fill(title)
                result = self.part("search-results").get_by_role("button", include_hidden=True).first
                expect(result).to_have_attribute("data-entry", id)
                expect(result).to_contain_text(title)
                search.press("Enter")
                expect(self.part("question")).to_have_text(CAMPUS_QUESTION if id == "firstCampusTrip" else title)
                self.action("entries").click()

    def test_new_rescue_route_survives_reload_and_can_be_compared(self):
        self.page.goto(PAGE)
        self.page.locator('[data-pack="pet"]').click()
        self.choose(1)
        expect(self.part("feedback-text")).to_contain_text("五只小猫陆续被领走")
        self.page.reload()
        self.open_drawer_section("step-evidence")
        expect(self.part("step-links").get_by_role("link")).to_have_attribute(
            "href", "https://m.thepaper.cn/newsDetail_forward_7672065"
        )
        expect(self.page.locator('[data-quick="try-alt"]')).to_have_count(0)
        self.close_stage_menu()
        alternatives = self.part("ending-alternatives")
        expect(alternatives.get_by_role("heading")).to_have_count(0)
        expect(self.part("next-independent")).to_contain_text("小猫难产")
        alternatives.get_by_role("button", name="接下小猫").click()
        expect(self.part("question")).to_contain_text("难产")
        self.open_drawer_section("comparison")
        expect(self.part("comparison")).to_contain_text("五只小猫陆续被领走")

    def test_cat_recovery_keeps_fostering_available_and_defaults_to_an_independent_story(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.page.locator('[data-pack="pet"]').click()
        self.choose(0)
        self.choose(0)
        self.advance()
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("从给它喂奶到带它做手术")
        foster = self.part("ending-alternatives").get_by_role("button", name="先照看小猫，发帖帮它们找领养")
        expect(foster).to_be_hidden()
        self.action("ending-alternatives").click()
        expect(foster).to_be_visible()
        self.page.reload()
        self.action("ending-alternatives").click()
        foster.click()
        expect(self.part("feedback-text")).to_contain_text("五只小猫陆续被领走")
        self.action("entries").click()
        self.open_entry("日常与关系", "postAboutCatsRecovery")
        self.choose(0)
        expect(self.part("next-stories").get_by_role("button", name="先照看小猫，发帖帮它们找领养").get_by_role("img", name="已走过")).to_be_visible()
        expect(self.part("next-independent")).to_contain_text("多年没联系")
        self.page.keyboard.press("Space")
        expect(self.part("question")).to_contain_text("多年没联系")

    def test_new_alternatives_show_their_own_outcomes_and_sources(self):
        cases = [
            ("大学与深造", "leaveCollege", "被调剂到学前教育", "考取了电子科技大学",
             "https://news.cdu.edu.cn/info/1006/47061.htm"),
            ("工作与转向", "firstLayoff", "不相关的岗位", "一百八十天",
             "https://www.askamanager.org/2021/05/open-thread-may-14-15-2021.html"),
            ("工作与转向", "payInternRent", "从三千九提到四千五", "回到学校所在的武汉",
             "https://app.bjtitle.com/8816/newshow.php?did=867950049830928&mood=&newsid=6191347&typeid=13&uid=0"),
            ("伴侣与家庭", "flexShift", "有延时托管可用", "做了一个月，你又辞了职",
             "https://static.nfnews.com/content/202306/22/c7819459.html"),
            ("大学与深造", "sendGraduateAwardHome", "研究生国家奖学金", "几轮户外测试",
             "https://finance.sina.cn/2025-09-09/detail-infpvyaw0701396.d.html?wm=3049_0015"),
            ("大学与深造", "readHandout", "提前联系授课老师", "胡子彤帮你",
             "https://news.fudan.edu.cn/2023/0112/c1247a133737/page.htm"),
            ("工作与转向", "publishNextGameAlone", "只有早期原型", "项目暂停",
             "https://www.resetera.com/threads/surviving-2023-a-behind-the-scenes-look-at-the-state-of-the-industry-from-an-indie-studios-perspective.799461/"),
            ("伴侣与家庭", "sendBackAfterRent", "岳母农忙时要回老家", "下班再接回家",
             "https://paper.people.com.cn/rmrb/pc/content/202505/30/content_30076327.html"),
            ("工作与转向", "acceptQuickOffer", "低于广告的约 16 美元", "一周后，你收到另一份录用",
             "https://www.reddit.com/r/jobs/comments/11k5hj6/comment/jb8ga8g/"),
            ("安家与两地生活", "delayCommuteMove", "离入职还有五天", "在入职前搬进去了",
             "https://www.xiaoyuzhoufm.com/episode/69bcf7c43c625cc5ae48c5f6"),
            ("中学", "nearHighSchool", "你却想住校", "保持在班级前三",
             "https://edu.sina.com.cn/exam/2007-03-19/105975053.html"),
            ("照护家人", "communityWard", "希望留在家里", "每周上门三次",
             "https://paper.people.com.cn/rmrbhwb/pc/content/202510/14/content_30109121.html"),
            ("退休以后", "cubeRace", "老伴在社区教小朋友", "你能搭把手了",
             "https://www.icswb.com/h/151/20240318/862294.html"),
            ("伴侣与家庭", "unexpectedBaby", "你和男友原先有避孕", "先后去两家医院检查",
             "https://www.thepaper.cn/newsDetail_forward_4179955"),
            ("伴侣与家庭", "acceptPartnerSalary", "每月另交一部分家用", "把工资单交给你",
             "https://www.qingdaonews.com/content/2009-10/14/content_8169730.htm"),
            ("童年与小学", "mealAtSchool", "葵花籽酱", "还能另外拿个苹果",
             "https://www.reddit.com/r/Celiac/comments/1taj1cr/comment/olbdvhq/"),
            ("照护家人", "quitForCare", "四位子女可以轮班", "继续各自上班",
             "https://www.scribd.com/document/829530982/中国失能老年人家庭护理者支持政策研究-姜腊"),
            ("大学与深造", "clubRole", "社团常有活动", "开始准备考研",
             "https://news.sciencenet.cn/sbhtmlnews/2016/9/316334.shtm?id=316334"),
            ("大学与深造", "planMakeupStudyAfterSigning", "到第四轮面试", "录用并实际入职",
             "https://tidenews.com.cn/news.html?id=3000892"),
        ]
        for stage, scene, condition, outcome, source in cases:
            with self.subTest(scene=scene):
                self.page.goto(PAGE)
                self.open_entry(stage, scene)
                expect(self.part("options").get_by_role("button").nth(1)).to_contain_text(condition)
                self.choose(1)
                self.page.reload()
                expect(self.part("feedback-text")).to_contain_text(outcome)
                self.open_drawer_section("step-evidence")
                expect(self.part("step-links").get_by_role("link").first).to_have_attribute("href", source)
                self.action("entries").click()
                self.page.evaluate("key => localStorage.removeItem(key)", STORAGE_KEY)

    def test_deadline_offer_records_the_open_ended_job_search(self):
        self.page.goto(PAGE)
        self.open_entry("工作与转向", "searchAfterQuitting")
        self.choose(0)
        option = self.part("options").get_by_role("button", name="几天内回绝需要自费搬家的录用")
        expect(option).to_contain_text("待业超过一年")
        expect(option).not_to_contain_text("另一位当事人")
        option.click()
        self.page.reload()
        expect(self.part("feedback-text")).to_contain_text("你仍没有工作")
        self.open_drawer_section("step-evidence")
        expect(self.part("step-links").get_by_role("link")).to_have_attribute(
            "href", "https://www.reddit.com/r/careerguidance/comments/1tymtel/unsure_if_i_should_reach_out_again_after/")

    def test_same_day_offer_keeps_the_rejection_and_later_outcome_together(self):
        self.page.goto(PAGE)
        self.open_entry("工作与转向", "searchAfterQuitting")
        self.choose(0)
        option = self.part("options").get_by_role("button", name="谢绝当天发来的录用")
        expect(option).to_contain_text("最多给 24 小时考虑")
        expect(option).not_to_contain_text("另一位当事人")
        option.click()
        self.page.reload()
        expect(self.part("feedback-text")).to_contain_text("有一段时间，你没有收到新的录用")
        self.open_drawer_section("step-evidence")
        expect(self.part("step-links").get_by_role("link")).to_have_attribute(
            "href", "https://www.askamanager.org/2022/08/open-thread-august-26-27-2022.html#comment-3985781")

    def test_post_debt_engineering_route_shows_the_interview_and_followup(self):
        self.page.goto(PAGE)
        self.open_entry("工作与转向", "restartBusiness")
        self.choose(1)
        self.page.reload()
        expect(self.part("feedback-text")).to_contain_text("受访时你仍做工程工作")
        self.open_drawer_section("step-evidence")
        expect(self.part("step-links").get_by_role("link", name="还债后的回访")).to_have_attribute(
            "href", "https://sjb.qlwb.com.cn/qlwb/PDF/20230802/A16.pdf")

    def test_holiday_rotation_shows_what_changed_in_the_second_year(self):
        self.page.goto(PAGE)
        self.open_entry("伴侣与家庭", "firstHoliday")
        option = self.part("options").get_by_role("button", name="今年轮到我家")
        expect(option).to_contain_text("第一年去了他家")
        option.click()
        self.page.reload()
        expect(self.part("feedback-text")).to_contain_text("你也回了娘家")
        self.open_drawer_section("step-evidence")
        expect(self.part("step-links").get_by_role("link")).to_have_attribute(
            "href", "https://news.qingdaonews.com/zhongguo/2014-01/24/content_10247201.htm")
        self.close_stage_menu()
        self.part("next-independent").click()
        expect(self.part("context")).to_contain_text("石家庄的新房")
        expect(self.part("previous-outcome")).to_have_count(0)

    def test_reconnect_pack_has_a_choice_after_the_first_messages(self):
        self.page.goto(PAGE)
        self.page.locator('[data-pack="reconnect"]').click()
        self.choose(1)
        expect(self.part("question")).to_contain_text("还想保持联系吗")
        self.choose(1)
        self.page.reload()
        expect(self.part("feedback-text")).to_contain_text("联系后来淡下去")
        self.open_drawer_section("step-evidence")
        expect(self.part("step-links").get_by_role("link")).to_have_attribute(
            "href", "https://www.reddit.com/r/Millennials/comments/1i8ziu4/comment/m8ykbni/")

    def test_reading_on_after_a_reunion_keeps_moving_past_the_visit(self):
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.open_entry("日常与关系", "reconnect")
        self.choose(0)
        self.part("related-experience").click()
        self.choose(0)
        self.part("next-stories").get_by_role("button").first.click()
        expect(self.part("context")).to_contain_text("石家庄的新房")
        self.choose(0)
        self.part("next-stories").get_by_role("button").first.click()
        expect(self.part("context")).to_contain_text("张家口")
        self.choose(1)
        self.page.reload()
        self.part("next-stories").get_by_role("button").first.click()
        expect(self.part("context")).to_contain_text("石家庄换车")
        expect(self.part("previous-outcome")).to_have_count(0)

    def test_application_after_employment_stays_on_the_same_persons_route(self):
        self.page.goto(PAGE)
        self.open_entry("大学与深造", "extendStudy")
        self.choose(1)
        self.page.reload()
        expect(self.part("question")).to_contain_text("工作八年")
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("利物浦大学能源与电力系统硕士")
        self.open_drawer_section("step-evidence")
        expect(self.part("step-links").get_by_role("link")).to_have_attribute(
            "href", "https://www.sohu.com/a/666137572_121124020")

    def test_one_car_branch_shows_a_different_commuters_choice(self):
        self.page.goto(PAGE)
        self.open_entry("安家与两地生活", "daily")
        self.choose(1)
        option = self.part("options").get_by_role("button", name="周二周四骑车接公交")
        expect(option).not_to_contain_text("另一位当事人")
        expect(option).to_contain_text("只有一辆车")
        option.click()
        self.page.reload()
        expect(self.part("feedback-text")).to_contain_text("妻子要用车的时候")
        self.open_drawer_section("step-evidence")
        links = self.part("step-links")
        expect(links.get_by_role("link", name="通勤 · 骑车接公交的 MMACH")).to_have_attribute(
            "href", "https://www.bikeforums.net/16394116-post3.html")
        expect(links.get_by_role("link", name="论坛同帖全文")).to_have_attribute(
            "href", "https://www.bikeforums.net/commuting/929093-asking-too-much-just-matter-conditioning-printthread.html")

    def test_mountain_detour_continues_with_the_same_traveler(self):
        self.page.goto(PAGE)
        self.open_entry("日常与关系", "mountain")
        option = self.part("options").get_by_role("button", name="索道要等两小时")
        expect(option).to_contain_text("遇到修路走不通")
        option.click()
        expect(self.part("feedback-text")).to_contain_text("腿脚已经有点难受")
        self.page.reload()
        expect(self.part("context")).to_contain_text("中天门有下山的大巴")
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("坐车比接着走舒服")
        self.open_drawer_section("step-evidence")
        expect(self.part("step-links").get_by_role("link")).to_have_attribute(
            "href", "https://cniter.github.io/posts/abe58f8c.html")
        expect(self.part("next-stories")).to_have_count(0)
        self.close_stage_menu()
        self.action("ending-alternatives").click()
        alternatives = self.part("ending-alternatives")
        expect(alternatives.get_by_role("button")).to_have_count(2)
        expect(self.part("next-independent")).to_be_visible()
        alternatives.get_by_role("button", name="步行下去").click()
        expect(self.part("ending-alternatives").get_by_role("button", name="步行下去")).to_have_count(0)
        self.page.reload()
        self.open_drawer_section("comparison")
        expect(self.part("comparison-routes")).to_contain_text("坐车比接着走舒服")
        self.open_records()
        saved = self.part("journal")
        expect(saved.get_by_role("button", name="改乘大巴", exact=False)).to_be_visible()

    def test_next_game_can_follow_another_team_through_release(self):
        self.page.goto(PAGE)
        self.open_entry("工作与转向", "relistGame")
        self.choose(0)
        self.advance()
        option = self.part("options").get_by_role("button", name="为抢先体验中的新作换一家发行伙伴")
        expect(option).to_contain_text("《沙石镇时光》")
        option.click()
        self.page.reload()
        expect(self.part("feedback-text")).to_contain_text("11 月 2 日推出正式版")
        self.open_drawer_section("step-evidence")
        expect(self.part("step-links").get_by_role("link", name="正式版发售公告")).to_have_attribute(
            "href", "https://www.focus-entmt.com/en/news/my-time-at-sandrock-full-release-is-now-live-with-multiplayer-on-pc")

    def test_registration_travel_shows_the_person_change_and_its_own_source(self):
        self.page.goto(PAGE)
        self.open_entry("伴侣与家庭", "marriage")
        self.choose(0)
        option = self.part("options").get_by_role("button", name="省下婚宴，领证后去旅行")
        expect(option).not_to_contain_text("另一位当事人")
        expect(option).to_contain_text("装修和蜜月")
        option.click()
        self.page.reload()
        expect(self.part("feedback-text")).to_contain_text("第二天就飞往杭州")
        self.open_drawer_section("step-evidence")
        expect(self.part("step-links").get_by_role("link")).to_have_attribute(
            "href", "https://m.thepaper.cn/newsDetail_forward_20382169")

    def test_campus_bedding_alternative_is_playable_from_the_pack(self):
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.choose(2)
        option = self.part("options").get_by_role("button", name="问路过的阿姨")
        expect(option).not_to_contain_text("另一位当事人")
        expect(option).to_contain_text("当地还能取件")
        option.click()
        self.page.reload()
        expect(self.part("feedback-text")).to_contain_text("第一晚要用的东西终于拿到了")
        self.open_drawer_section("step-evidence")
        expect(self.part("step-links").get_by_role("link")).to_have_attribute(
            "href",
            "https://hqc.ujs.edu.cn/2025/czxx.jsp?b166995bc=10&b166995bt=241&urltype=tree.TreeTempUrl&wbtreeid=1332&b166995bp=3",
        )

    def test_pack_filters_include_all_stages_of_its_openings(self):
        self.page.goto(PAGE)
        packages = self.part("packages")
        expect(packages).not_to_contain_text(re.compile(r"个开局|含插图"))
        expect(packages.locator('[data-pack="campus"]')).to_contain_text("家里却想把你送到学校")
        filters = self.page.get_by_role("group", name="按人生阶段筛选经验包")
        access_pack = self.page.locator('[data-pack="access"]')
        for name in ["大学与深造", "中学"]:
            with self.subTest(stage=name):
                filters.get_by_role("button", name=name, exact=True).click()
                expect(access_pack).to_be_visible()
        search = self.page.get_by_role("searchbox")
        search.fill("重修")
        expect(filters).to_have_count(0)
        expect(self.part("search-results").get_by_role("button").first).to_be_visible()
        expect(packages.locator('[data-pack="college"]')).to_be_visible()
        search.press("Escape")
        expect(filters.get_by_role("button", name="中学", exact=True)).to_have_attribute("aria-pressed", "true")
        access_pack.click()
        expect(self.part("options").get_by_role("button", name="大学与深造")).to_have_count(2)
        expect(self.part("options").get_by_role("button", name="中学")).to_have_count(2)

    def test_route_evidence_keeps_both_people_from_the_same_article(self):
        self.page.goto(PAGE)
        self.open_entry("安家与两地生活", "shareSongjiangCar")
        self.choose(1)
        expect(self.part("context")).not_to_contain_text("艾猛")
        expect(self.part("options")).not_to_contain_text("艾猛")
        self.choose(1)
        self.choose(0)
        self.open_tools()
        self.part("step-evidence").locator("summary").click()
        expect(self.part("step-links")).to_contain_text("洞泾同事等不到车")
        self.part("evidence").locator("summary").click()
        sources = self.part("links")
        expect(sources.get_by_role("link")).to_have_count(1)
        expect(sources).to_contain_text("艾猛介绍从泗泾到陆家嘴")
        expect(sources).to_contain_text("洞泾同事等不到车")
        history = self.part("history")
        self.part("navigation").get_by_text("回看路线", exact=True).click()
        fork = history.locator(":scope > li").nth(1)
        fork.locator("details > summary").first.click()
        fork.get_by_text("这一步的出处", exact=True).click()
        expect(fork).to_contain_text("洞泾同事提醒艾猛后自己等车")
        fork.get_by_role("button", name="改选：请丈夫开车送到徐泾东站").click()
        self.choose(0)
        self.open_tools()
        expect(self.part("ending")).to_contain_text("艾猛")
        self.part("comparison").locator("summary").click()
        self.action("switch-route").click()
        self.open_tools()
        expect(self.part("ending")).to_contain_text("洞泾")

    def test_coding_perspectives_resume_before_the_first_action(self):
        self.page.set_viewport_size({"width": 320, "height": 720})
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.open_entry("童年与小学", "borrowPC")
        cards = self.part("perspectives").get_by_role("button")
        expect(cards.nth(0)).to_contain_text("周花卷")
        expect(cards.nth(1)).to_contain_text("肖婷")
        expect(self.part("options")).to_have_count(0)
        self.page.keyboard.press("1")
        expect(self.part("story-byline")).to_contain_text("周花卷 · 天津")
        expect(self.part("options").get_by_role("button")).to_have_text("把电脑借回家，跟着书学")
        self.page.get_by_role("button", name="重新选人").click()
        self.page.keyboard.press("ArrowLeft")
        expect(cards.nth(1)).to_be_focused()
        self.page.keyboard.press("Enter")
        self.page.reload()
        expect(self.part("story-byline")).to_have_text("肖婷 · 云南沧源 · 五年级")
        expect(self.part("context")).to_contain_text("2021 年 9 月")
        self.expect_scene_image("submitCodingCampGame")
        snapshot = self.page.evaluate("key => JSON.parse(localStorage.getItem(key))", STORAGE_KEY)
        self.assertEqual(snapshot["modelContent"]["choices"], [])
        self.part("options").get_by_role("button", name="报名学校的编程小组，去机房练习").click()
        self.page.reload()
        expect(self.part("feedback-text")).to_contain_text("伯母同意让你试一试")
        expect(self.part("feedback-text")).not_to_contain_text("中午")
        expect(self.part("story-byline")).to_contain_text("肖婷")
        self.action("step-evidence").click()
        expect(self.part("step-links").get_by_role("link").first).to_have_attribute(
            "href", "https://edu.cri.cn/2021-12-06/797d349d-8045-2d39-dac0-24d1947ff3ba.html")
        expect(self.part("ending")).to_contain_text("伯母同意让你试一试")
        expect(self.part("ending")).not_to_contain_text("一等奖")
        self.advance()
        expect(self.part("question")).to_have_text("午休时，机房也开门了")
        expect(self.part("context")).to_contain_text("为了备赛")
        expect(self.part("context")).to_contain_text("常在中午去练")
        self.choose(0)
        expect(self.part("question")).to_contain_text("爸妈也看到了")
        expect(self.part("feedback-text")).to_contain_text("云南分营一等奖")
        self.action("close-ending").click()
        pack = self.part("earned-pack")
        expect(pack).to_contain_text("共 2 步。")
        first_step = pack.locator("ol > li").first
        first_step.locator("summary").first.click()
        expect(first_step.locator(".earned-pack-context")).to_contain_text("2021 年 9 月")
        download = pack.get_by_role("link", name="下载经历记录（文本）")
        self.assertIn("2021 年 9 月", download.evaluate("link => decodeURIComponent(link.href)"))

    def test_coding_canvas_and_parked_routes_remember_the_person(self):
        self.page.goto(PAGE)
        self.open_entry("童年与小学", "borrowPC")
        toggle_map = self.page.locator('[data-canvas-action="toggle-map"]')
        toggle_map.click()
        self.page.locator(".flow-node--choice").filter(has_text="肖婷").click()
        expect(self.part("story-byline")).to_contain_text("肖婷")
        toggle_map.click()
        self.review_canvas_node(self.page.locator(".flow-node--current"))
        expect(self.part("scene-review-context")).to_contain_text("2021 年 9 月")
        expect(self.part("scene-review-choices").locator(":scope > li")).to_have_count(1)
        expect(self.part("scene-review-choices")).to_contain_text("报名学校的编程小组")
        self.part("scene-review").get_by_role("button", name="返回情境").click()
        self.action("entries").click()
        expect(self.action("return-to-story")).to_contain_text("肖婷")
        self.open_entry("中学", "tryContest")
        self.page.reload()
        toggle_map.click()
        parked = self.page.locator(".flow-node--resume").filter(has_text="肖婷")
        expect(parked).to_contain_text("云南沧源")
        self.assertIn(self.scene_images["submitCodingCampGame"].stem, parked.locator("img").get_attribute("src"))
        toggle_map.click()
        self.page.get_by_role("button", name="继续 · 肖婷").click()
        expect(self.part("options").get_by_role("button")).to_have_text("报名学校的编程小组，去机房练习")
        self.choose(0)
        toggle_map.click()
        expect(self.page.locator(".flow-node--branch")).to_contain_text("周花卷的走法")
        walked = self.page.locator(".flow-node--visited").first
        expect(walked).to_contain_text("肖婷")
        self.review_canvas_node(walked)
        expect(self.part("scene-review-context")).to_contain_text("2021 年 9 月")
        expect(self.part("scene-review-choices").locator(":scope > li")).to_have_count(1)

    def test_coding_finale_can_switch_person_and_resume_the_finished_story(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.goto(PAGE)
        self.open_entry("童年与小学", "borrowPC")
        self.part("perspectives").get_by_role("button", name=re.compile("肖婷")).click()
        self.choose(0)
        self.advance()
        self.choose(0)
        self.action("compare-perspectives").click()
        expect(self.page.locator(".flow-node--located")).to_contain_text("肖婷")
        expect(self.page.locator(".flow-map-edge--other-person")).to_have_count(1)
        compare = self.page.get_by_role("navigation", name="对照人物走法")
        compare.get_by_role("button", name=re.compile("去看周花卷的走法")).click()
        expect(self.part("story-byline")).to_contain_text("周花卷")
        expect(self.part("context")).to_contain_text("表哥")
        expect(self.part("options").get_by_role("button")).to_have_text("把电脑借回家，跟着书学")
        self.page.reload()
        self.page.locator(".flow-ribbon-resume").click()
        expect(self.part("question")).to_contain_text("爸妈也看到了")
        expect(self.part("story-byline")).to_contain_text("肖婷")
        self.action("close-ending").click()
        expect(self.part("earned-pack")).to_contain_text("共 2 步。")

    def test_programming_route_ends_at_the_recorded_life_stage(self):
        self.page.goto(PAGE)
        self.page.locator('[data-pack="learning"]').click()
        self.choose(0)
        self.part("perspectives").get_by_role("button", name=re.compile("周花卷")).click()
        self.choose(0)
        expect(self.part("story-byline")).to_have_text("周花卷 · 天津 · 初中")
        self.choose(0)
        self.open_tools()
        expect(self.part("ending")).to_contain_text("天津赛区普及组拿到第一")
        expect(self.part("ending")).not_to_contain_text("外婆")
        self.close_stage_menu()
        expect(self.part("continuation").get_by_role("button")).to_contain_text("学校没有理科班")
        self.advance()
        expect(self.part("question")).to_contain_text("学校没有理科班")
        expect(self.part("previous-outcome")).to_contain_text("没有进入标准组")
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("在咨询公司做软件开发")
        expect(self.part("feedback-text")).to_contain_text("2007 年")
        self.open_tools()
        expect(self.part("ending")).to_contain_text("从上海外国语大学毕业")
        self.advance()
        expect(self.part("context")).to_contain_text("外婆膝盖越来越难受")
        expect(self.part("previous-outcome")).to_contain_text("到了 2015 年")
        expect(self.part("previous-outcome")).to_contain_text("软件开发")
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("2015 年你辞职在家带娃")
        self.choose(0)
        self.open_tools()
        expect(self.part("ending")).to_contain_text("去了七八岁孩子的班")
        self.advance()
        expect(self.part("story-byline")).to_contain_text("2019 年夏")
        expect(self.part("context")).to_contain_text("小学一年级时，你和他商量后停了乐高课")
        expect(self.part("context")).not_to_contain_text("二年级")
        self.choose(0)
        expect(self.part("feedback-text")).to_contain_text("第一支编程教学视频")
        self.open_tools()
        expect(self.part("ending")).to_contain_text("编程教学视频发到了 B 站")
        self.close_stage_menu()
        self.action("compare-perspectives").click()
        expect(self.page.locator(".flow-node--located")).to_contain_text("周花卷")
        expect(self.page.locator(".flow-node--branch").filter(has_text="肖婷的走法")).to_have_count(1)
        self.page.locator('[data-canvas-action="toggle-map"]').click()
        self.action("close-ending").click()
        expect(self.part("earned-pack")).to_contain_text("共 6 步。")
        expect(self.part("earned-pack").locator(".earned-pack-context").first).to_contain_text("表哥")
        self.action("entries").click()
        self.open_entry("伴侣与家庭", "careWork")
        self.choose(0)
        self.open_tools()
        expect(self.part("ending")).to_contain_text("2015 年你辞职在家带娃")

    def test_blind_student_chapters_show_their_own_time_and_first_source(self):
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.open_entry("大学与深造", "accessibleGradExam")
        self.choose(0)
        for scene, source in (
            ("找不到盲文论文", "https://www.tsinghua.edu.cn/info/1182/112576.htm"),
            ("做了助盲培训后", "https://www.tsinghua.edu.cn/info/1182/127401.htm"),
            ("博士开学", "https://kandian.sina.cn/article_2810373291_a782e4ab01902xvvm.html?from=edu"),
        ):
            self.advance()
            expect(self.part("question")).to_contain_text(scene)
            self.choose(0)
            self.action("step-evidence").click()
            expect(self.part("step-links").get_by_role("link").first).to_have_attribute("href", source)
            self.close_stage_menu()
        self.action("entries").click()
        self.open_entry("大学与深造", "acceptDoctoralRoommate")
        self.choose(0)
        self.action("step-evidence").click()
        expect(self.part("step-links").get_by_role("link").first).to_have_attribute(
            "href", "https://www.whut.edu.cn/xxdt/202605/t20260522_1400198.shtm")
        expect(self.part("ending")).not_to_contain_text("高数考了九十七分")
        self.advance()
        expect(self.part("context")).to_contain_text("考博候考时")
        expect(self.part("context")).to_contain_text("2023 年 4 月")
        self.choose(0)
        self.action("step-evidence").click()
        expect(self.part("step-links").get_by_role("link").first).to_have_attribute(
            "href", "https://www.thepaper.cn/newsDetail_forward_29074543?commTag=true")

    def test_mobile_game_history_distinguishes_the_two_delistings(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.open_entry("工作与转向", "learnGame")
        self.choose(0)
        expect(self.part("question")).to_contain_text("早期 iOS 游戏下架了")
        self.page.reload()
        self.choose(0)
        expect(self.part("context")).to_contain_text("《中华一商》的手机版已经发行")
        self.choose(0)
        expect(self.part("context")).to_contain_text("发行方推广其他游戏违规")
        self.expect_immersive_heading()

    def test_both_holiday_openings_offer_the_same_documented_cases(self):
        self.page.goto(PAGE)
        self.open_entry("伴侣与家庭", "firstHoliday")
        expect(self.part("options").get_by_role("button")).to_have_count(4)
        self.choose(1)
        expect(self.part("feedback-text")).to_contain_text("初四回到天津")
        first_result = self.part("feedback-text").inner_text()
        self.action("entries").click()
        self.open_entry("伴侣与家庭", "holiday")
        expect(self.part("options").get_by_role("button")).to_have_count(4)
        self.choose(1)
        expect(self.part("feedback-text")).to_have_text(first_result)

    def test_holiday_choice_history_follows_the_person_across_openings(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.open_entry("伴侣与家庭", "firstHoliday")
        self.choose(0)
        outcome = self.part("feedback-text").inner_text()
        self.quick("back").click()
        self.close_stage_menu()
        self.action("entries").click()
        self.open_entry("伴侣与家庭", "holiday")
        self.page.reload()
        options = self.part("options")
        expect(options.get_by_role("button", name="我往泰州走，伴侣留在成都")).to_be_visible()
        seen = options.get_by_role("button").filter(has=self.page.get_by_role("img", name="已走过"))
        expect(seen).to_have_count(1)
        expect(seen).to_contain_text("我回青岛黄岛，伴侣回昆山")
        self.choose(0)
        alternatives = self.part("ending-alternatives").get_by_role("button")
        expect(alternatives).to_have_count(2)
        expect(alternatives.filter(has_text="我回青岛黄岛，伴侣回昆山")).to_have_count(0)
        self.open_drawer_section("navigation")
        step = self.part("history").locator(":scope > li").first
        step.locator("details > summary").first.click()
        replay = step.get_by_role("button", name="改选：我回青岛黄岛，伴侣回昆山")
        expect(replay.get_by_role("img", name="已走过")).to_be_visible()
        replay.click()
        expect(self.part("feedback-text")).to_have_text(outcome)

    def test_shared_action_history_from_either_directory_entry(self):
        pairs = json.loads(subprocess.check_output(
            ["node", "--input-type=module", "-e",
             "import {sharedActionResults} from './src/data.ts'; console.log(JSON.stringify(sharedActionResults))"],
            cwd=DIST.parent, text=True, encoding="utf-8",
        ))
        self.page.context.set_offline(True)
        for left, i, right, j in pairs:
            for source, pick, target, equivalent in ((left, i, right, j), (right, j, left, i)):
                with self.subTest(source=source, pick=pick, target=target):
                    self.page.goto(PAGE)
                    self.page.evaluate("localStorage.clear()")
                    self.page.reload()
                    self.open_entry(None, source)
                    self.choose(pick)
                    outcome = self.part("feedback-text").inner_text()
                    self.action("entries").click()
                    self.open_entry(None, target)
                    options = self.part("options")
                    expect(options.get_by_role("img", name="已走过")).to_have_count(1)
                    action = options.get_by_role("button").nth(equivalent)
                    expect(action.get_by_role("img", name="已走过")).to_be_visible()
                    action.click()
                    expect(self.part("feedback-text")).to_have_text(outcome)

    def test_return_weather_explains_the_two_trips_before_selecting(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.open_entry("安家与两地生活", "weekly")
        self.choose(1)
        expect(self.part("choice-context")).to_contain_text("大雪和暴雨是两次返程")
        choices = self.part("options").get_by_role("button")
        expect(choices.nth(0)).to_contain_text("原定车次停运")
        expect(choices.nth(1)).to_contain_text("途中陆续遇到停运")
        self.choose(1)
        expect(self.part("question")).to_have_text("暴雨耽搁，到北京已是下午四点")
        expect(self.part("feedback-text")).to_contain_text("下午四点")

    def test_commuter_read_through_two_openings_is_not_recommended_as_new(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.context.set_offline(True)
        self.page.goto(PAGE)
        self.open_entry("安家与两地生活", "settle")
        self.choose(1)
        expect(self.part("feedback-text")).to_contain_text("试行一周后开始天天往返")
        self.part("related-experience").click()
        self.choose(1)
        self.page.reload()
        options = self.part("next-stories").get_by_role("button")
        expect(options.first).to_contain_text("周末在家，哪天返程")
        options.first.click()
        expect(self.part("context")).to_contain_text("换车")
        expect(self.part("choice-context")).to_have_count(0)

    def test_keepsakes_offers_a_second_recorded_way_to_sort(self):
        self.page.goto(PAGE)
        self.open_entry("照护家人", "sortKeepsakes")
        options = self.part("options").get_by_role("button")
        expect(options).to_have_count(2)
        expect(options.nth(1)).not_to_contain_text("李晓梅")
        expect(options.nth(1)).to_contain_text("你和父亲都怕提起会让对方伤心")
        self.choose(1)
        expect(self.part("question")).to_have_text("大部分旧物处理了，留下部分首饰")
        self.page.reload()
        expect(self.part("feedback-text")).to_contain_text("一本记账的本子")
        self.open_drawer_section("step-evidence")
        expect(self.part("step-links").get_by_role("link", name="李晓梅")).to_have_attribute(
            "href", "https://m.bjnews.com.cn/detail/164926030514574.html")

    def test_flow_ribbon_titles_open_and_center_the_selected_scene(self):
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        expect(self.page.locator('[data-canvas="workspace"]')).to_be_visible()
        expect(self.page.locator('[data-canvas="stage"]')).to_be_visible()
        ribbon = self.page.locator(".flow-ribbon-trail")
        toggle = self.page.locator('[data-canvas-action="toggle-map"]')
        expect(toggle).to_have_text("流向画布")
        expect(ribbon.locator(".flow-ribbon-node")).to_have_count(1)
        expect(ribbon.get_by_role("button", name=CAMPUS_QUESTION)).to_be_visible()
        self.choose(0)
        expect(ribbon.locator(".flow-ribbon-node")).to_have_count(2)
        expect(ribbon.locator(".flow-ribbon-edge")).to_have_count(1)
        current = ribbon.get_by_role("button", name="出了站，怎么去学校？")
        expect(current).to_be_visible()
        ribbon.locator(".flow-ribbon-node--past").first.click()
        flow_map = self.page.locator('[data-canvas="map"]')
        expect(flow_map).to_be_visible()
        selected = flow_map.locator(".flow-node--located")
        expect(selected).to_have_class(re.compile(r"\bflow-node--visited\b"))
        expect(selected).to_contain_text("家里想送你到学校")
        viewport = flow_map.locator(".flow-map-viewport").bounding_box()
        past = selected.bounding_box()
        self.assertAlmostEqual(past["x"] + past["width"] / 2, viewport["x"] + viewport["width"] / 2, delta=2)
        snapshot = self.page.evaluate("key => localStorage.getItem(key)", STORAGE_KEY)
        self.review_canvas_node(selected)
        review = self.part("scene-review")
        expect(review).to_be_visible()
        expect(review.get_by_role("heading", name="家里想送你到学校")).to_be_visible()
        expect(self.part("scene-review-context")).to_contain_text("准室友和你坐同一趟高铁")
        options = self.part("scene-review-choices").get_by_role("listitem")
        expect(options).to_have_count(1)
        expect(review.locator(".flow-review-choice--chosen")).to_contain_text("把同车和进站的安排讲给爸妈听")
        results = review.locator('[data-part="scene-review-result"]:visible')
        expect(results).to_have_count(1)
        expect(results).to_contain_text("爸爸最终只送你到市区的高铁站")
        results.get_by_text("出处", exact=True).click()
        expect(results.get_by_role("link")).to_have_attribute("href", "https://www.zhihu.com/answer/2075699836956025497")
        expect(review.locator(".flow-review-choice--chosen")).to_have_count(1)
        self.page.keyboard.press("Escape")
        expect(review).not_to_be_visible()
        expect(flow_map).to_be_visible()

        current.click()
        expect(selected).to_have_class(re.compile(r"\bflow-node--current\b"))
        expect(selected).to_contain_text("出了站，怎么去学校？")
        expect(flow_map.locator(".flow-node--choice").first.locator(".scene-image--thumb")).to_have_count(0)
        active = selected.bounding_box()
        self.assertAlmostEqual(active["x"] + active["width"] / 2, viewport["x"] + viewport["width"] / 2, delta=2)
        self.review_canvas_node(selected)
        expect(review).to_be_visible()
        expect(self.part("scene-review-choices").get_by_role("listitem")).to_have_count(2)
        expect(results).to_have_count(0)
        review.get_by_role("button", name="返回情境").click()
        expect(flow_map).to_have_count(0)
        expect(ribbon.locator(".flow-ribbon-node")).to_have_count(2)
        expect(current).to_be_visible()
        expect(self.part("question")).to_have_text("出了站，怎么去学校？")
        self.assertEqual(self.page.evaluate("key => localStorage.getItem(key)", STORAGE_KEY), snapshot)

        self.action("entries").click()
        self.open_entry("大学与深造", "major")
        expect(self.page.locator("canvas.fluid-canvas")).to_be_visible()
        self.expect_scene_image("major")

    def test_flow_canvas_accent_traces_the_active_edge(self):
        self.page.emulate_media(reduced_motion="no-preference")
        self.page.goto(PAGE, wait_until="domcontentloaded")
        self.page.locator('[data-pack="campus"]').press("Enter")
        self.choose(0)
        self.choose(0)
        self.page.mouse.move(0, 0)
        self.page.locator('[data-canvas-action="toggle-map"]').dispatch_event("click")
        accent = self.page.locator(".flow-edge-accent").first
        expect(accent.locator(".flow-edge-accent-head")).to_have_css("animation-name", re.compile("flow-edge-travel"))
        early, moving, later, finished = accent.evaluate("""async group => {
            const [trail, head, echo] = group.children;
            const animations = group.getAnimations({ subtree: true });
            animations.forEach(animation => animation.pause());
            await Promise.all(animations.map(animation => animation.ready));
            return [40, 150, 400, 1200].map(time => {
                animations.forEach(animation => animation.currentTime = time);
                const headStyle = getComputedStyle(head);
                const echoStyle = getComputedStyle(echo);
                const progress = parseFloat(headStyle.offsetDistance);
                const point = trail.getPointAtLength(trail.getTotalLength() * progress / 100)
                    .matrixTransform(trail.getScreenCTM());
                const bounds = head.getBoundingClientRect();
                return {
                    progress,
                    echoProgress: parseFloat(echoStyle.offsetDistance),
                    headOpacity: Number(headStyle.opacity),
                    echoOpacity: Number(echoStyle.opacity),
                    trailOpacity: Number(getComputedStyle(trail).opacity),
                    pathError: Math.hypot(bounds.x + bounds.width / 2 - point.x,
                        bounds.y + bounds.height / 2 - point.y),
                };
            });
        }""")
        self.assertGreater(early["headOpacity"], 0)
        self.assertEqual(early["echoOpacity"], 0)
        self.assertGreater(moving["echoOpacity"], 0)
        self.assertGreater(moving["progress"], moving["echoProgress"])
        self.assertGreater(later["progress"], moving["progress"])
        self.assertLess(moving["pathError"], 2)
        self.assertLess(later["pathError"], 2)
        self.assertGreater(later["trailOpacity"], 0)
        for part in ("head", "echo", "trail"):
            self.assertEqual(finished[f"{part}Opacity"], 0)

        self.page.emulate_media(reduced_motion="reduce")
        expect(accent.locator(".flow-edge-accent-head")).to_have_css("animation-name", "none")
        self.assertEqual(accent.evaluate("group => group.getAnimations({ subtree: true }).length"), 0)

    def test_history_fork_respects_reduced_motion_and_keeps_focus(self):
        self.page.goto(PAGE, wait_until="domcontentloaded")
        self.page.emulate_media(reduced_motion="reduce")
        self.page.locator('[data-pack="campus"]').press("Enter")
        self.page.set_viewport_size({"width": 390, "height": 480})
        self.choose(0)
        self.choose(0)
        drawer_body = self.part("stage-drawer").locator(".stage-drawer-body")
        fork = self.part("history").locator("li > details").nth(1)
        for preference, behavior in (("reduce", "auto"), ("no-preference", "smooth")):
            with self.subTest(preference=preference):
                self.page.emulate_media(reduced_motion=preference)
                self.quick("try-alt").click()
                expect(drawer_body).to_have_css("scroll-behavior", behavior)
                expect(fork).to_have_js_property("open", True)
                summary = fork.locator(":scope > summary")
                expect(summary).to_be_focused()
                expect(summary).to_be_in_viewport(ratio=0.9)
                self.assertGreater(drawer_body.evaluate("body => body.scrollTop"), 0)
                self.close_stage_menu()

    def test_canvas_more_controls_dismiss_and_keep_keyboard_focus_on_short_screens(self):
        for native in (True, False):
            with self.subTest(native=native):
                page = self.browser.new_page(
                    viewport={"width": 667, "height": 320}, has_touch=True, reduced_motion="reduce"
                )
                self.addCleanup(page.close)
                if not native:
                    page.add_init_script("delete HTMLElement.prototype.popover")
                page.goto(PAGE, wait_until="domcontentloaded")
                page.locator('[data-pack="campus"]').press("Enter")
                page.locator('[data-part="perspectives"]').get_by_role("button").first.press("Enter")
                for _ in range(2):
                    page.locator('[data-part="options"]').get_by_role("button").first.press("Enter")
                page.locator('[data-canvas-action="toggle-map"]').press("Enter")
                flow_map = page.locator('[data-canvas="map"]')
                canvas = flow_map.locator(".flow-map-viewport")
                dock = flow_map.locator(".flow-map-dock")
                controls = flow_map.get_by_role("group", name="画布操作", exact=True)
                trigger = controls.get_by_role("button", name="更多画布操作", exact=True)
                overview = controls.get_by_role("button", name="全图", exact=True)
                panel = flow_map.locator(".flow-map-more-panel")
                expect(panel).to_be_hidden()
                current_route = controls.get_by_role("button", name="当前路线", exact=True)
                current_route.focus()
                expect(current_route).to_be_focused()
                for button in (
                    controls.get_by_role("button", name=re.compile(r"^经历记录 · \d+ 幕$")),
                    controls.get_by_role("button", name=re.compile(r"^回播本路线 · \d+ 幕$")),
                    overview,
                    trigger,
                ):
                    page.keyboard.press("Tab")
                    expect(button).to_be_focused()
                page.keyboard.press("Shift+Tab")
                expect(overview).to_be_focused()
                page.keyboard.press("Tab")
                expect(trigger).to_be_focused()
                page.keyboard.press("Enter")
                expect(trigger).to_have_attribute("aria-expanded", "true")
                expect(panel).to_be_visible()
                self.assertEqual(panel.evaluate("panel => panel.getAttribute('popover')"), "auto" if native else None)
                if native:
                    expect(flow_map.locator(".flow-map-more-panel:popover-open")).to_be_visible()

                for width, height in ((667, 320), (320, 480), (667, 280)):
                    page.set_viewport_size({"width": width, "height": height})
                    page.wait_for_function("""() => {
                        const bounds = selector => document.querySelector(selector).getBoundingClientRect();
                        const panel = bounds('.flow-map-more-panel');
                        const canvas = bounds('.flow-map-viewport');
                        const dock = bounds('.flow-map-dock');
                        return panel.width > 0 && panel.height > 0 && panel.left >= canvas.left
                            && panel.right <= canvas.right && panel.top >= canvas.top
                            && panel.bottom <= dock.top && dock.bottom <= canvas.bottom;
                    }""", polling=50, timeout=5000)

                expect(trigger).to_be_focused()
                page.keyboard.press("Tab")
                focused = panel.locator("button:focus")
                expect(focused).to_have_count(1)
                expect(focused).to_be_in_viewport()
                page.keyboard.press("Escape")
                expect(panel).to_be_hidden()
                expect(trigger).to_have_attribute("aria-expanded", "false")
                expect(trigger).to_be_focused()
                expect(flow_map).to_be_visible()
                page.keyboard.press("Escape")
                expect(flow_map).to_be_hidden()
                expect(page.locator("#story-title")).to_be_focused()

                page.locator('[data-canvas-action="toggle-map"]').press("Enter")
                trigger.press("Enter")
                expect(panel).to_be_visible()
                canvas_box = canvas.bounding_box()
                page.touchscreen.tap(canvas_box["x"] + 4, canvas_box["y"] + 4)
                expect(panel).to_be_hidden()
                expect(trigger).to_have_attribute("aria-expanded", "false")
                expect(flow_map).to_be_visible()
                trigger.press("Enter")
                expect(panel).to_be_visible()
                overview.click()
                expect(panel).to_be_hidden()
                expect(flow_map).to_be_visible()

    def test_canvas_preserves_page_zoom_and_pans_with_direction_buttons(self):
        page = self.browser.new_page(
            viewport={"width": 390, "height": 480}, has_touch=True, is_mobile=True, reduced_motion="reduce"
        )
        self.addCleanup(page.close)
        page.goto(PAGE, wait_until="domcontentloaded")
        page.locator('[data-pack="campus"]').press("Enter")
        page.locator('[data-canvas-action="toggle-map"]').press("Enter")
        canvas = page.locator(".flow-map-viewport")
        board = page.locator(".flow-map-board")
        expect(canvas).to_have_css("touch-action", "pinch-zoom")

        def transform():
            return board.evaluate("""el => {
                const matrix = new DOMMatrix(getComputedStyle(el).transform);
                return [matrix.e, matrix.f, matrix.a];
            }""")

        before = transform()
        for modifier in ("ctrlKey", "metaKey"):
            self.assertTrue(canvas.evaluate("""(el, modifier) => el.dispatchEvent(new WheelEvent('wheel', {
                deltaY: 100, [modifier]: true, bubbles: true, cancelable: true,
            }))""", modifier))
            self.assertEqual(transform(), before)
        self.assertFalse(canvas.evaluate("""el => el.dispatchEvent(new WheelEvent('wheel', {
            deltaY: 100, bubbles: true, cancelable: true,
        }))"""))
        self.assertLess(transform()[2], before[2])

        page.get_by_role("button", name="更多画布操作").tap()
        pan = page.get_by_role("group", name="平移画布")
        for direction, dx, dy in (("上", 0, 96), ("左", 96, 0), ("下", 0, -96), ("右", -96, 0)):
            before_x, before_y, zoom = transform()
            pan.get_by_role("button", name=f"向{direction}平移画布").tap()
            after_x, after_y, after_zoom = transform()
            self.assertEqual((after_x - before_x, after_y - before_y, after_zoom), (dx, dy, zoom))
            expect(pan).to_be_visible()

    def test_flow_canvas_map_displays_branches_and_switches_route(self):
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.choose(0)
        self.choose(0)
        toggle = self.page.locator('[data-canvas-action="toggle-map"]')
        toggle.click()
        flow_map = self.page.locator('[data-canvas="map"]')
        expect(flow_map).to_be_visible()
        expect(flow_map.locator(".flow-node--visited")).to_have_count(2)
        expect(flow_map.locator(".flow-node--current")).to_have_count(1)
        flow_map.get_by_role("button", name="全图", exact=True).click()
        branch_node = flow_map.locator(".flow-node--branch", has_text="让哥哥陪我到学校")
        expect(branch_node).to_be_visible()
        branch_node.click()
        expect(flow_map).to_have_count(0)
        self.expect_scene_image("askCampusDirections-brothers")
        self.choose(0)
        toggle.click()
        expect(flow_map).to_be_visible()
        expect(flow_map.locator(".flow-node--current")).to_contain_text("跟哥哥在校园转了一圈，认不出回宿舍的路")
        flow_map.get_by_role("button", name="全图", exact=True).click()
        original = flow_map.get_by_role("button", name="继续 · 到学校了", exact=True)
        expect(original).to_be_visible()
        original.click()
        expect(flow_map.locator(".flow-node--current")).to_contain_text("到学校了")
        expect(flow_map.get_by_role("button", name="继续 · 跟哥哥在校园转了一圈，认不出回宿舍的路", exact=True)).to_be_visible()
        toggle.click()
        expect(self.part("feedback-text")).to_contain_text("室友就在出站口等你")

    def test_rewind_keeps_both_routes_resumable_on_the_canvas(self):
        self.page.set_viewport_size({"width": 320, "height": 844})
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.choose(1)
        self.choose(0)
        self.advance()
        self.choose(0)
        title = self.part("question")
        expect(title).to_have_text("和新同学坐到一桌")
        read_progress = """key => {
            const { path, pack, closed, completed, alternateRoute } = JSON.parse(localStorage.getItem(key)).privateContent;
            return { path, pack, closed, completed, alternateRoute };
        }"""
        original = self.page.evaluate(read_progress, STORAGE_KEY)

        self.page.locator(".flow-ribbon").get_by_role("button", name="家里想送你到学校").click()
        self.page.locator(".flow-node--located").click()
        review = self.part("scene-review")
        expect(review).not_to_be_visible()
        expect(self.page.locator('[data-canvas="map"]')).to_have_count(0)
        expect(title).to_have_text(CAMPUS_QUESTION)
        expect(self.part("perspectives").get_by_role("button")).to_have_count(3)
        self.choose(0)
        expect(title).to_have_text("出了站，怎么去学校？")
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        replayed = self.page.evaluate(read_progress, STORAGE_KEY)

        self.page.reload()
        expect(title).to_have_text("出了站，怎么去学校？")
        original_button = self.page.get_by_role("button", name="继续 · 和新同学坐到一桌", exact=True)
        expect(original_button).to_be_visible()
        self.action("entries").click()

        resume = self.action("return-to-story")
        for width in (320, 641):
            self.page.set_viewport_size({"width": width, "height": 844})
            expect(self.page.locator(".masthead-actions .btn")).to_have_count(1)
            expect(resume).to_have_accessible_description("出了站，怎么去学校？")
            expect(resume).to_be_in_viewport(ratio=0.99)
            self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        self.page.set_viewport_size({"width": 320, "height": 844})
        resume.click()
        original_button.click()
        expect(title).to_have_text("和新同学坐到一桌")
        expect(self.part("feedback-text")).to_contain_text("你们一起吃了饭")
        self.assertEqual(self.page.evaluate(read_progress, STORAGE_KEY), original)
        expect(self.page.get_by_role("button", name="继续 · 出了站，怎么去学校？", exact=True)).to_be_visible()

        self.page.reload()
        expect(title).to_have_text("和新同学坐到一桌")
        toggle_map = self.page.locator('[data-canvas-action="toggle-map"]')
        flow_map = self.page.locator('[data-canvas="map"]')
        toggle_map.click()
        self.open_canvas_more(flow_map)
        zoom = flow_map.locator(".flow-map-zoom")
        expect(zoom).to_have_text("100%")
        expect(flow_map.get_by_role("button", name="查看当前情境 · 和新同学坐到一桌")).to_be_in_viewport(ratio=1)
        route_pair = flow_map.get_by_role("navigation", name="可继续的路线")
        expect(route_pair).to_be_in_viewport(ratio=0.99)
        expect(route_pair.get_by_role("button", name="家里想送你到学校")).to_be_visible()
        with_brother = route_pair.get_by_role("button", name=re.compile("让哥哥陪我到学校"))
        with_classmate = route_pair.get_by_role("button", name=re.compile("把同车和进站的安排讲给爸妈听"))
        summaries = route_pair.locator(".flow-map-scene-link")
        expect(summaries.first).to_contain_text("让哥哥陪我到学校")
        expect(with_brother).to_have_attribute("aria-current", "true")
        expect(with_brother).to_contain_text("和新同学坐到一桌")
        expect(with_classmate).to_contain_text("出了站，怎么去学校？")
        route_pair.get_by_role("button", name="家里想送你到学校").click()
        expect(flow_map.locator(".flow-node--located")).to_contain_text("家里想送你到学校")
        parked = flow_map.get_by_role("button", name="继续 · 出了站，怎么去学校？", exact=True)
        expect(flow_map.locator(".flow-map-edge--saved").first).to_be_visible()
        flow_map.get_by_role("button", name="全图", exact=True).click()
        self.assertLess(float(zoom.inner_text().removesuffix("%")), 100)
        expect(parked).to_be_in_viewport(ratio=0.99)
        with_classmate.click()
        expect(zoom).to_have_text("100%")
        expect(parked).to_be_in_viewport(ratio=1)
        parked.click()
        expect(flow_map.locator(".flow-node--current")).to_contain_text("出了站，怎么去学校？")
        expect(flow_map.locator(".flow-node--resume")).to_contain_text("和新同学坐到一桌")
        expect(summaries.first).to_contain_text("让哥哥陪我到学校")
        expect(with_classmate).to_have_attribute("aria-current", "true")
        expect(with_brother).to_contain_text("上次到这里")
        toggle_map.click()
        expect(title).to_have_text("出了站，怎么去学校？")
        self.assertEqual(self.page.evaluate(read_progress, STORAGE_KEY), replayed)

        self.choose(0)
        updated_title = title.inner_text()
        self.assertNotEqual(updated_title, "出了站，怎么去学校？")
        updated = self.page.evaluate(read_progress, STORAGE_KEY)
        toggle_map.click()
        with_brother.click()
        flow_map.get_by_role("button", name="继续 · 和新同学坐到一桌", exact=True).click()
        expect(flow_map.locator(".flow-node--current")).to_contain_text("和新同学坐到一桌")
        self.assertEqual(self.page.evaluate(read_progress, STORAGE_KEY), original)

        with_classmate.click()
        flow_map.get_by_role("button", name=f"继续 · {updated_title}", exact=True).click()
        expect(flow_map.locator(".flow-node--current")).to_contain_text(updated_title)
        self.assertEqual(self.page.evaluate(read_progress, STORAGE_KEY), updated)
        flow_map.get_by_role("button", name="全图", exact=True).click()
        flow_map.locator(".flow-node--saved", has_text="跟哥哥在校园转了一圈，认不出回宿舍的路").click()
        expect(flow_map).to_have_count(0)
        expect(title).to_have_text("跟哥哥在校园转了一圈，认不出回宿舍的路")
        expect(review).not_to_be_visible()
        self.page.get_by_role("button", name=f"继续 · {updated_title}", exact=True).click()
        self.assertEqual(self.page.evaluate(read_progress, STORAGE_KEY), updated)

    def test_three_routes_resume_independently_after_direct_changes(self):
        self.page.set_viewport_size({"width": 320, "height": 740})
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        title = self.part("question")
        actions = ["把同车和进站的安排讲给爸妈听", "让哥哥陪我到学校", "提前寄被褥，只带少量行李出发"]
        read = "key => JSON.parse(localStorage.getItem(key)).privateContent"
        endpoints = {}

        self.choose(0)
        self.choose(0)
        endpoints[0] = (title.inner_text(), self.page.evaluate(read, STORAGE_KEY)["path"])
        toggle = self.page.locator('[data-canvas-action="toggle-map"]')
        toggle.click()
        flow_map = self.page.locator('[data-canvas="map"]')

        for index in (1, 2):
            flow_map.get_by_role("button", name="全图", exact=True).click()
            flow_map.locator(".flow-node--branch", has_text=actions[index]).click()
            self.choose(0)
            if index == 1:
                self.choose(0)
            endpoints[index] = (title.inner_text(), self.page.evaluate(read, STORAGE_KEY)["path"])
            toggle.click()

        summary = flow_map.get_by_role("navigation", name="可继续的路线")
        route_tray = flow_map.get_by_role("button", name="路线进度 · 3 条", exact=True)
        expect(route_tray).to_have_attribute("aria-expanded", "false")
        self.open_canvas_more(flow_map)
        flow_map.get_by_role("button", name="定位当前幕").click()
        expect(flow_map.locator(".flow-map-zoom")).to_have_text("100%")
        flow_map.get_by_role("button", name="展开全部", exact=True).click()
        expect(route_tray).to_have_attribute("aria-expanded", "true")
        expect(flow_map.locator(".flow-map-zoom")).to_have_text("100%")
        flow_map.get_by_role("button", name="收起全部", exact=True).click()
        expect(route_tray).to_have_attribute("aria-expanded", "false")
        expect(flow_map.locator(".flow-node--current")).to_be_in_viewport(ratio=0.99)
        route_tray.click()
        expect(summary).to_be_in_viewport(ratio=0.99)
        expect(summary.locator(".flow-map-route-tile")).to_have_count(3)
        expect(flow_map.locator(".flow-node--resume")).to_have_count(2)
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))

        for index in (0, 1, 2, 1, 0, 2):
            label, path = endpoints[index]
            summary.get_by_role("button", name=f"继续 · {actions[index]} · {label}", exact=True).click()
            expect(flow_map.locator(".flow-node--current")).to_contain_text(label)
            expect(summary.locator('[aria-current="true"]')).to_contain_text(actions[index])
            snapshot = self.page.evaluate(read, STORAGE_KEY)
            self.assertEqual(snapshot["path"], path)
            self.assertEqual(len(snapshot["savedRoutes"]), 2)
            self.page.reload()
            expect(title).to_have_text(label)
            toggle.click()
            route_tray.click()
            expect(summary.locator(".flow-map-route-tile")).to_have_count(3)

        active_length = len(endpoints[2][1])
        flow_map.get_by_role("button", name=f"回播本路线 · {active_length} 幕", exact=True).click()
        expect(flow_map.get_by_role("article", name="回播情境")).to_be_visible()
        expect(summary).to_have_count(0)

    def test_comparison_route_can_resume_after_entering_the_next_experience(self):
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.choose(1)
        brother = self.part("question").inner_text()
        toggle = self.page.locator('[data-canvas-action="toggle-map"]')
        toggle.click()
        flow_map = self.page.locator('[data-canvas="map"]')
        flow_map.get_by_role("button", name="全图", exact=True).click()
        flow_map.locator(".flow-node--branch", has_text="把同车和进站的安排讲给爸妈听").click()
        self.choose(0)
        self.part("options").get_by_role("button", name="跟迎上来的学长坐校车").click()
        self.choose(0)
        self.part("next-stories").get_by_role("button", name="开学后，没课的时间怎么过？", exact=False).click()
        free_time = self.part("question").inner_text()

        self.page.reload()
        toggle.click()
        expect(flow_map.get_by_role("button", name="回播本路线 · 4 幕")).to_be_visible()
        flow_map.get_by_role("button", name="全图", exact=True).click()
        flow_map.get_by_role("button", name=f"继续 · {brother}", exact=True).click()
        expect(flow_map.locator(".flow-node--current")).to_contain_text(brother)
        flow_map.get_by_role("button", name="全图", exact=True).click()
        flow_map.get_by_role("button", name=f"继续 · {free_time}", exact=True).click()
        expect(flow_map.locator(".flow-node--current")).to_contain_text(free_time)
        expect(flow_map.get_by_role("button", name="回播本路线 · 4 幕")).to_be_visible()

    def test_routes_share_the_correct_nested_fork_after_rewind(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.choose(0)
        nested_title = self.part("question").inner_text()
        self.choose(0)

        def reopen(scene):
            self.page.locator(".flow-ribbon").get_by_role("button", name=scene, exact=True).click()
            self.page.locator(".flow-node--located").click()

        reopen(nested_title)
        self.part("options").get_by_role("button", name="跟迎上来的学长坐校车").click()
        storage = "key => JSON.parse(localStorage.getItem(key)).privateContent"
        self.page.evaluate("""key => {
            const snapshot = JSON.parse(localStorage.getItem(key));
            const data = snapshot.privateContent;
            data.returnPoint = data.savedRoutes[0].progress;
            data.replaying = true;
            delete data.savedRoutes;
            delete data.activeRouteId;
            delete data.lastRouteId;
            localStorage.setItem(key, JSON.stringify(snapshot));
        }""", STORAGE_KEY)
        self.page.reload()
        self.page.locator('[data-canvas-action="toggle-map"]').click()
        flow_map = self.page.locator('[data-canvas="map"]')
        expect(flow_map.locator(".flow-node--resume")).to_have_count(1)
        reopen("家里想送你到学校")
        self.choose(1)
        self.page.locator('[data-canvas-action="toggle-map"]').click()
        summary = flow_map.get_by_role("navigation", name="可继续的路线")
        nested = summary.locator(".flow-map-fork-group", has=self.page.get_by_role("button", name=nested_title, exact=True))
        expect(nested.locator(".flow-map-route-tile")).to_have_count(2)
        expect(nested.locator(".flow-map-scene-link").first).to_contain_text("跟着人群出站，到出口找室友")
        expect(nested.locator(".flow-map-scene-link").last).to_contain_text("跟迎上来的学长坐校车")
        expect(flow_map.locator(".flow-node--saved", has_text="把同车和进站的安排讲给爸妈听")).to_have_count(1)
        expect(summary.locator(".flow-map-route-tile")).to_have_count(3)
        self.assertEqual(len(self.page.evaluate(storage, STORAGE_KEY)["savedRoutes"]), 2)

        reopen("家里想送你到学校")
        self.choose(2)
        self.page.reload()
        self.page.locator('[data-canvas-action="toggle-map"]').click()
        expect(nested.locator(".flow-map-route-tile")).to_have_count(2)
        expect(summary.locator(".flow-map-route-tile")).to_have_count(4)
        expect(flow_map.locator(".flow-node--resume")).to_have_count(3)
        self.assertEqual(len(self.page.evaluate(storage, STORAGE_KEY)["savedRoutes"]), 3)

    def test_rewind_from_a_result_reopens_that_decision_before_the_action(self):
        self.page.set_viewport_size({"width": 320, "height": 680})
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto(PAGE)
        self.open_entry("日常与关系", "courseRefund")
        self.choose(0)
        result = self.part("question").inner_text()
        self.page.locator('[data-canvas-action="toggle-map"]').click()
        self.review_canvas_node(self.page.locator(".flow-node--current"))
        self.part("scene-review").get_by_role("button", name="从这里重新选").click()
        expect(self.part("question")).to_have_text("想退课，分期怎么办")
        options = self.part("options").get_by_role("button")
        expect(options).to_have_count(2)
        expect(options.nth(0).get_by_role("img", name="已走过")).to_be_visible()
        expect(options.nth(1).get_by_role("img", name="已走过")).to_have_count(0)
        self.assertGreaterEqual(options.nth(0).bounding_box()["height"], 48)
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        self.page.reload()
        expect(options.nth(0).get_by_role("img", name="已走过")).to_be_visible()
        expect(self.part("feedback-text")).to_have_count(0)
        self.page.get_by_role("button", name=f"继续 · {result}", exact=True).click()
        expect(self.part("question")).to_have_text(result)
        self.assertGreaterEqual(self.action("step-evidence").bounding_box()["height"], 44)

    def test_flow_canvas_and_map_have_no_horizontal_overflow_on_narrow_mobile(self):
        self.page.set_viewport_size({"width": 320, "height": 844})
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        expect(self.page.locator('[data-canvas="stage"]')).to_be_visible()
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        self.page.locator('[data-canvas-action="toggle-map"]').click()
        flow_map = self.page.locator('[data-canvas="map"]')
        expect(flow_map).to_be_visible()
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        self.review_canvas_node(flow_map.locator(".flow-node--current"))
        review = self.part("scene-review")
        expect(review).to_be_visible()
        self.assertLessEqual(review.bounding_box()["width"], 320)
        self.page.keyboard.press("Escape")
        expect(review).not_to_be_visible()
        expect(flow_map).to_be_visible()
        self.page.keyboard.press("Escape")
        expect(flow_map).to_have_count(0)
        expect(self.page.locator('[data-canvas="stage"]')).to_be_visible()

    def test_first_time_canvas_controls_keep_playing_and_reviewing_separate(self):
        self.page.set_viewport_size({"width": 360, "height": 844})
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        title = self.part("question")
        self.open_stage_menu()
        self.part("navigation").locator("summary").first.click()
        expect(self.action("back")).not_to_be_visible()
        expect(self.part("navigation")).to_contain_text("做出选择后")
        self.close_stage_menu()
        snapshot = self.page.evaluate("key => localStorage.getItem(key)", STORAGE_KEY)
        toggle = self.page.locator('[data-canvas-action="toggle-map"]')
        toggle.press("Enter")
        flow_map = self.page.locator('[data-canvas="map"]')
        viewport = flow_map.locator(".flow-map-viewport")
        expect(viewport).to_be_focused()
        self.open_canvas_more(flow_map)
        expect(flow_map.locator("#flow-map-guide")).to_have_text("拖动或点方向按钮平移 · 点卡片进入 · 点「回看」看结果")
        expect(self.part("tools")).not_to_be_visible()
        board = flow_map.locator(".flow-map-board")
        before = board.evaluate("element => element.style.transform")
        viewport.press("ArrowRight")
        self.assertNotEqual(board.evaluate("element => element.style.transform"), before)
        flow_map.get_by_role("button", name="定位当前幕", exact=True).click()
        current = flow_map.locator(".flow-node--current")
        card = current.bounding_box()
        x = card["x"] + card["width"] / 2
        y = card["y"] + card["height"] / 2
        self.page.mouse.move(x, y)
        self.page.mouse.down()
        self.page.mouse.move(x + 65, y, steps=5)
        self.page.mouse.up()
        expect(flow_map).to_be_visible()
        self.assertNotEqual(board.evaluate("element => element.style.transform"), before)

        flow_map.get_by_role("button", name="定位当前幕", exact=True).click()
        self.review_canvas_node(current)
        review = self.part("scene-review")
        expect(review).to_be_visible()
        review.get_by_role("button", name="返回画布").click()
        expect(review).not_to_be_visible()
        expect(flow_map).to_be_visible()
        toggle.click()
        expect(title).to_have_text(CAMPUS_QUESTION)
        expect(title).to_be_focused()
        self.assertEqual(self.page.evaluate("key => localStorage.getItem(key)", STORAGE_KEY), snapshot)

    def test_flow_canvas_start_is_reachable_from_the_overview_and_start_button(self):
        self.page.set_viewport_size({"width": 320, "height": 844})
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.choose(0)
        self.choose(0)
        self.page.locator('[data-canvas-action="toggle-map"]').click()
        flow_map = self.page.locator('[data-canvas="map"]')
        start = flow_map.locator(".flow-node--visited").first
        canvas = flow_map.locator(".flow-map-viewport").bounding_box()
        flow_map.get_by_role("button", name="全图", exact=True).click()
        start_box = start.bounding_box()
        self.assertGreaterEqual(start_box["x"], canvas["x"])
        self.assertLessEqual(start_box["x"] + start_box["width"], canvas["x"] + canvas["width"])
        self.review_canvas_node(start)
        review = self.part("scene-review")
        expect(review.get_by_role("heading", name="家里想送你到学校")).to_be_visible()
        review.get_by_role("button", name="关闭回看").click()
        self.open_canvas_more(flow_map)
        flow_map.get_by_role("button", name="定位到起点").click()
        expect(start).to_have_class(re.compile(r"\bflow-node--located\b"))
        start_box = start.bounding_box()
        self.assertAlmostEqual(start_box["x"] + start_box["width"] / 2, canvas["x"] + canvas["width"] / 2, delta=2)
        self.review_canvas_node(start)
        review.get_by_role("button", name="返回情境").click()
        expect(self.part("question")).to_have_text("到学校了")

    def test_flow_canvas_shows_neighboring_scenes_at_readable_size(self):
        self.page.set_viewport_size({"width": 320, "height": 844})
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.choose(1)
        self.choose(0)
        title = self.part("question").inner_text()
        next_title = self.part("continuation").get_by_role("button").inner_text()
        toggle_map = self.page.locator('[data-canvas-action="toggle-map"]')
        flow_map = self.page.locator('[data-canvas="map"]')
        toggle_map.click()
        nearby = flow_map.get_by_role("navigation", name="相邻情境")
        expect(nearby.get_by_role("button", name=re.compile("上一幕"))).to_be_visible()
        expect(nearby.get_by_role("button", name=f"当前一幕 {title}")).to_be_visible()
        next_link = nearby.get_by_role("button", name=f"定位下一幕 {next_title}")
        expect(next_link).to_be_visible()
        next_link.click()
        expect(flow_map.locator(".flow-node--continuation")).to_be_in_viewport(ratio=0.99)
        self.open_canvas_more(flow_map)
        expect(flow_map.locator(".flow-map-zoom")).to_have_text("100%")
        toggle_map.click()

        self.page.set_viewport_size({"width": 1080, "height": 844})
        toggle_map.click()
        self.open_canvas_more(flow_map)
        expect(flow_map.locator(".flow-map-zoom")).to_have_text("100%")
        expect(flow_map.locator(".flow-node--visited").last).to_be_in_viewport(ratio=0.99)
        expect(flow_map.locator(".flow-node--current")).to_be_in_viewport(ratio=0.99)
        thumbnail = flow_map.locator(".flow-node--visited .scene-image--thumb img").first
        expect(thumbnail).to_have_css("object-position", "50% 50%")
        thumb_box = thumbnail.bounding_box()
        self.assertAlmostEqual(thumb_box["width"] / thumb_box["height"], 16 / 9, delta=0.02)
        next_card = flow_map.locator(".flow-node--continuation")
        expect(next_card).to_contain_text(next_title)
        expect(next_card).to_be_in_viewport(ratio=0.99)
        next_card.click()
        expect(flow_map.locator(".flow-node--current")).to_contain_text(next_title)
        expect(flow_map.locator(".flow-node--visited")).to_have_count(2)
        toggle_map.click()
        expect(self.part("question")).to_have_text(next_title)

    def test_canvas_connects_separate_experiences_and_replays_actual_order(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto(PAGE)
        self.open_entry("日常与关系", "mountainBusAfterWalking")
        first_title = self.part("question").inner_text()
        toggle_map = self.page.locator('[data-canvas-action="toggle-map"]')
        toggle_map.click()
        flow_map = self.page.locator('[data-canvas="map"]')
        flow_map.get_by_role("button", name="全图", exact=True).click()
        flow_map.locator(".flow-node--choice").click()
        expect(flow_map.locator(".flow-node--continuation", has_text="下山坐索道")).to_be_visible()
        toggle_map.click()
        self.action("entries").click()
        self.open_entry("日常与关系", "mountain")
        self.part("options").get_by_role("button", name="下山坐索道", exact=False).click()
        toggle_map.click()
        timeline = flow_map.get_by_role("button", name="经历记录 · 2 幕", exact=True)
        expect(timeline).to_have_attribute("aria-pressed", "true")
        expect(flow_map.locator(".flow-node--record")).to_have_count(2)
        expect(flow_map.locator(".flow-node--current")).to_have_count(1)
        expect(flow_map.locator(".flow-map-edge--walked")).to_have_count(2)
        expect(flow_map.locator(".flow-node--record").first).to_contain_text(first_title)

        review = self.part("scene-review")
        flow_map.get_by_role("button", name="全图", exact=True).click()
        self.review_canvas_node(flow_map.locator(".flow-node--record").first)
        expect(review.get_by_role("heading", name=first_title)).to_be_visible()
        expect(review.locator(".flow-review-choice--chosen")).to_have_count(1)
        playback = review.get_by_role("navigation", name="逐幕回看")
        expect(playback.get_by_role("button", name="上一幕")).to_be_disabled()
        playback.get_by_role("button", name="下一幕").click()
        expect(review.locator(".flow-review-choice--chosen")).to_contain_text("索道")
        expect(playback.get_by_role("button", name="下一幕")).to_be_disabled()
        review.get_by_role("button", name="返回情境").click()
        current_title = self.part("question").inner_text()

        self.page.reload()
        expect(self.part("question")).to_have_text(current_title)
        toggle_map.click()
        expect(flow_map.locator(".flow-node--record")).to_have_count(2)
        expect(flow_map.locator(".flow-node--record").first).to_contain_text(first_title)
        flow_map.get_by_role("button", name="当前路线", exact=True).click()
        expect(flow_map.locator(".flow-node--retained")).to_contain_text(first_title)
        snapshot = self.page.evaluate("key => localStorage.getItem(key)", STORAGE_KEY)
        self.open_canvas_more(flow_map)
        flow_map.get_by_role("button", name="收起已点亮的情境 · 1 幕", exact=True).click()
        expect(flow_map.locator(".flow-node--retained")).to_have_count(0)
        expect(flow_map.locator(".flow-node--current")).to_have_count(1)
        toggle_map.click()
        toggle_map.click()
        flow_map.get_by_role("button", name="当前路线", exact=True).click()
        self.open_canvas_more(flow_map)
        expect(flow_map.get_by_role("button", name="展开已点亮的情境 · 1 幕", exact=True)).to_have_attribute("aria-expanded", "false")
        flow_map.get_by_role("button", name="展开已点亮的情境 · 1 幕", exact=True).click()
        expect(flow_map.locator(".flow-node--retained")).to_contain_text(first_title)
        self.assertEqual(self.page.evaluate("key => localStorage.getItem(key)", STORAGE_KEY), snapshot)
        flow_map.get_by_role("button", name="回播本路线 · 1 幕", exact=True).click()
        controls = flow_map.get_by_role("navigation", name="动态回播")
        expect(controls.get_by_role("status")).to_contain_text("本路线 · 1 / 1 幕")
        expect(flow_map.locator(".flow-node--record")).to_have_count(2)
        expect(flow_map.locator(".flow-node--current")).to_have_count(1)
        expect(flow_map.locator(".flow-node--retained")).to_contain_text(first_title)
        expect(self.part("replay-context")).to_be_visible()
        expect(flow_map.get_by_role("article", name="回播情境")).not_to_contain_text(first_title)
        controls.get_by_role("button", name="查看经历记录").click()
        expect(timeline).to_have_attribute("aria-pressed", "true")
        flow_map.get_by_role("button", name="按经历顺序回播 · 2 幕", exact=True).click()
        expect(controls.get_by_role("status")).to_contain_text("经历记录 · 1 / 2 幕")
        expect(flow_map.get_by_role("article", name="回播情境")).to_contain_text(first_title)
        for _ in range(3):
            controls.get_by_role("button", name=re.compile(r"^(看行动|看结果|下一幕)$")).click()
        expect(controls.get_by_role("status")).to_contain_text("经历记录 · 2 / 2 幕")
        expect(self.part("replay-context")).to_be_visible()
        expect(flow_map.get_by_role("article", name="回播情境")).not_to_contain_text(first_title)
        flow_map.get_by_role("button", name="退出回播").click()
        expect(flow_map.locator(".flow-node--record")).to_have_count(2)
        flow_map.get_by_role("button", name="全图", exact=True).click()
        flow_map.locator(".flow-node--record").first.click()
        expect(flow_map).to_have_count(0)
        expect(self.part("question")).to_have_text(first_title)
        expect(self.part("scene-review")).not_to_be_visible()
        self.page.get_by_role("button", name=f"继续 · {current_title}", exact=True).click()
        expect(self.part("question")).to_have_text(current_title)

    def test_canvas_replay_reveals_context_choice_and_outcome_in_route_order(self):
        self.page.set_viewport_size({"width": 320, "height": 680})
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        first = self.scene_titles["firstCampusTrip"]
        self.choose(1)
        second = self.part("question").inner_text()
        expect(self.part("options").get_by_role("button")).to_have_count(1)
        sole_action = self.part("options").get_by_role("button").inner_text()
        self.choose(0)
        self.advance()
        unfinished = self.part("question").inner_text()
        before = self.page.evaluate("key => localStorage.getItem(key)", STORAGE_KEY)
        self.page.locator('[data-canvas-action="toggle-map"]').click()
        self.page.clock.install()
        flow_map = self.page.locator('[data-canvas="map"]')
        flow_map.get_by_role("button", name="回播本路线 · 3 幕", exact=True).click()
        controls = flow_map.get_by_role("navigation", name="动态回播")
        frame = flow_map.locator(".flow-node--replay-current")
        expect(self.part("scene-review")).not_to_be_visible()
        expect(frame).to_contain_text(first)
        card_box = frame.bounding_box()
        ribbon_box = self.page.locator(".flow-top-bar").bounding_box()
        panel_box = flow_map.locator(".flow-map-replay-panel").bounding_box()
        self.assertGreater(card_box["y"], ribbon_box["y"] + ribbon_box["height"])
        self.assertLess(card_box["y"] + card_box["height"], panel_box["y"])
        expect(self.part("replay-context")).to_contain_text("你报的是外省的学校")
        expect(self.part("replay-action")).to_have_count(0)
        expect(self.part("replay-outcome")).to_have_count(0)
        controls.get_by_role("button", name="暂停").click()
        self.page.clock.fast_forward(60_000)
        expect(self.part("replay-action")).to_have_count(0)
        controls.get_by_role("button", name="继续回播").click()
        self.page.clock.fast_forward(60_000)
        expect(frame).to_contain_text(first)
        expect(self.part("replay-action")).to_contain_text("让哥哥陪我到学校")
        expect(self.part("replay-outcome")).to_have_count(0)
        self.page.clock.fast_forward(60_000)
        expect(self.part("replay-outcome")).to_contain_text("妈妈执意让哥哥送你")
        self.page.clock.fast_forward(60_000)
        expect(frame).to_contain_text(second)
        expect(flow_map.locator(".flow-map-edge--replay-arrival")).to_have_count(1)
        expect(self.part("replay-action")).to_have_count(0)
        skip = controls.get_by_role("button", name=re.compile(r"^(看行动|看结果|下一幕)$"))
        skip.click()
        expect(self.part("replay-action")).to_contain_text(sole_action)
        skip.click()
        expect(self.part("replay-outcome")).to_contain_text("学长给你们指出了回宿舍的路")
        skip.click()
        expect(frame).to_contain_text(unfinished)
        expect(self.part("replay-action")).to_have_count(0)
        expect(self.part("replay-outcome")).to_have_count(0)
        self.page.clock.fast_forward(60_000)
        expect(controls.get_by_role("button", name="从头回播")).to_be_visible()
        controls.get_by_role("button", name="从头回播").click()
        for name in ["看行动", "看结果", "下一幕"]:
            controls.get_by_role("button", name=name, exact=True).click()
        expect(frame).to_contain_text(second)
        flow_map.get_by_role("button", name="定位到起点").click()
        expect(frame).to_contain_text(first)
        expect(controls.get_by_role("button", name="继续回播")).to_be_visible()
        self.assertEqual(self.page.evaluate("key => localStorage.getItem(key)", STORAGE_KEY), before)

    def test_canvas_keeps_a_collapsed_section_for_long_visit_history(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.emulate_media(reduced_motion="reduce")
        self.page.goto(PAGE)
        self.page.locator('[data-pack="campus"]').click()
        self.page.evaluate("""key => {
            const snapshot = JSON.parse(localStorage.getItem(key));
            const scenes = ['collegeTime', 'graduateWork', 'major', 'mountain', 'hometownIncome'];
            snapshot.privateContent.visits.unshift(...scenes.map(jump => ({ path: [{ jump }] })));
            localStorage.setItem(key, JSON.stringify(snapshot));
        }""", STORAGE_KEY)
        self.page.reload()
        snapshot = self.page.evaluate("key => localStorage.getItem(key)", STORAGE_KEY)
        self.page.locator('[data-canvas-action="toggle-map"]').click()
        flow_map = self.page.locator('[data-canvas="map"]')
        self.open_canvas_more(flow_map)
        folded = flow_map.get_by_role("button", name="展开已点亮的情境 · 5 幕", exact=True)
        expect(folded).to_have_attribute("aria-expanded", "false")
        expect(flow_map.locator(".flow-node--retained")).to_have_count(0)
        current = flow_map.locator(".flow-node--current")
        zoom = flow_map.locator(".flow-map-zoom")
        expect(current).to_be_in_viewport(ratio=0.99)
        expand_all = flow_map.get_by_role("button", name="展开全部", exact=True)
        collapse_all = flow_map.get_by_role("button", name="收起全部", exact=True)
        overview = flow_map.get_by_role("button", name="全图", exact=True)
        overview.click()
        self.open_canvas_more(flow_map)
        expand_all.click()
        expect(collapse_all).to_have_attribute("aria-expanded", "true")
        expect(current).to_be_in_viewport(ratio=0.99)
        expect(zoom).to_have_text("100%")
        expect(flow_map.locator(".flow-node--retained")).to_have_count(5)
        expect(flow_map.get_by_text("其他经历记录", exact=True)).to_be_visible()
        expect(flow_map.locator(".flow-map-edge--retained")).to_have_count(0)
        preview = flow_map.get_by_role("navigation", name="刚展开的情境")
        expect(preview).to_be_in_viewport(ratio=0.99)
        expect(preview.get_by_text("附近的选择")).to_be_visible()
        retained = flow_map.locator(".flow-node--retained").first
        retained_title = retained.locator(".flow-node-title").inner_text()
        preview.get_by_role("button", name=re.compile(re.escape(retained_title))).click()
        expect(retained).to_be_in_viewport(ratio=0.99)
        expect(zoom).to_have_text("100%")
        overview.click()
        expect(flow_map.locator(".flow-node--retained").last).to_be_in_viewport(ratio=0.99)
        self.open_canvas_more(flow_map)
        collapse_all.click()
        expect(expand_all).to_have_attribute("aria-expanded", "false")
        expect(flow_map.locator(".flow-node--retained")).to_have_count(0)
        expect(preview).to_have_count(0)
        expect(current).to_be_in_viewport(ratio=0.99)
        expect(zoom).to_have_text("100%")
        flow_map.get_by_role("button", name="经历记录 · 6 幕", exact=True).click()
        self.open_canvas_more(flow_map)
        flow_map.get_by_role("button", name="收起经历记录 · 6 幕", exact=True).click()
        expect(flow_map.locator(".flow-node--record")).to_have_count(0)
        expect(current).to_be_in_viewport(ratio=0.99)
        flow_map.get_by_role("button", name="定位到起点").click()
        expect(flow_map.locator(".flow-node--record").first).to_be_in_viewport(ratio=0.99)
        collapse_all.click()
        expand_all.click()
        expect(flow_map.locator(".flow-node--record")).to_have_count(6)
        expect(current).to_be_in_viewport(ratio=0.99)
        expect(zoom).to_have_text("100%")
        expect(preview.get_by_text("经历记录", exact=True)).to_be_visible()
        overview.click()
        expect(flow_map.locator(".flow-node--record").last).to_be_in_viewport(ratio=0.99)
        self.assertEqual(self.page.evaluate("key => localStorage.getItem(key)", STORAGE_KEY), snapshot)

    def test_modern_web_platform_features(self):
        self.page.emulate_media(color_scheme="light", reduced_motion="reduce")
        self.page.goto(PAGE)
        self.assertEqual(self.page.title(), "人生 IF 线")
        color_meta = self.page.locator('meta[name="color-scheme"]')
        expect(color_meta).to_have_attribute("content", "light dark")

        expect(self.page.locator('search[data-part="search"]')).to_be_visible()
        expect(self.page.get_by_role("searchbox", name="搜索经验包和抉择")).to_be_visible()

        theme_btn = self.page.get_by_role("button", name="切到深色界面")
        theme_btn.click()
        expect(color_meta).to_have_attribute("content", "dark")
        self.assertEqual(self.page.evaluate("localStorage.getItem('ling-zou-yi-cheng:theme')"), "dark")

        self.page.get_by_role("button", name="切到浅色界面").click()
        expect(color_meta).to_have_attribute("content", "light dark")
        self.assertIsNone(self.page.evaluate("localStorage.getItem('ling-zou-yi-cheng:theme')"))

        self.page.locator('[data-pack="campus"]').click()
        self.assertIn(CAMPUS_QUESTION, self.page.title())
        stage_img = self.part("scene-image").get_by_role("img")
        expect(stage_img).to_have_attribute("fetchpriority", "high")
        self.assertIsNone(stage_img.get_attribute("loading"))

        stage_menu = self.action("stage-menu")
        stage_menu.click()
        drawer = self.part("stage-drawer")
        expect(drawer).to_be_visible()
        self.assertTrue(drawer.evaluate("el => el.tagName === 'DIALOG' && el.open"))
        self.page.keyboard.press("Escape")
        expect(drawer).to_have_count(0)
        expect(stage_menu).to_be_focused()

        stage_menu.click()
        expect(drawer).to_be_visible()
        self.page.mouse.click(20, 20)
        expect(drawer).to_have_count(0)

        self.page.locator('[data-canvas-action="toggle-map"]').click()
        self.assertTrue(self.page.title().startswith("流向画布 ·"))
        flow_map = self.page.locator('[data-canvas="map"]')
        thumb_img = flow_map.locator(".flow-node--current .scene-image--thumb img")
        expect(thumb_img).to_have_attribute("loading", "lazy")
        self.assertIsNone(thumb_img.get_attribute("fetchpriority"))

        self.review_canvas_node(flow_map.locator(".flow-node--current"))
        review = self.part("scene-review")
        expect(review).to_be_visible()
        self.page.mouse.click(10, 10)
        expect(review).not_to_be_visible()


if __name__ == "__main__":
    unittest.main()
