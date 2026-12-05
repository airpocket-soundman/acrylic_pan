import re
import unittest
from pathlib import Path

HEROES = Path(__file__).resolve().parents[1] / "web" / "heroes"
ASSETS = HEROES.parent / "assets"


class HeroesPresentationTests(unittest.TestCase):
    def setUp(self):
        self.slides = (HEROES / "slides.js").read_text(encoding="utf-8")

    def test_every_slide_has_speaker_notes(self):
        self.assertEqual(self.slides.count("notes: ["), self.slides.count("seconds: "))

    def test_steps_fill_their_slide_time(self):
        blocks = re.split(r"\n    \{\n      id: ", self.slides)[1:]
        self.assertTrue(blocks)
        for block in blocks:
            scenes = re.search(r"scenes: (\d+)", block)
            if not scenes:
                continue
            steps = [int(value) for value in re.findall(r"sec: (\d+)", block)]
            self.assertEqual(len(steps), int(scenes.group(1)), block[:20])
            self.assertEqual(sum(steps), int(re.search(r"seconds: (\d+)", block).group(1)), block[:20])
            self.assertEqual(block.count("say: "), len(steps), block[:20])

    def test_referenced_assets_exist(self):
        paths = re.findall(r"\$\{A\}([^\"'`$]+)", self.slides)
        self.assertTrue(paths)
        for path in paths:
            if path.endswith("-"):   # numbered files (`...mode-${n}.svg`), one per shown plate mode
                for n in range(1, 7):
                    self.assertTrue((ASSETS / f"{path}{n}.svg").is_file(), path)
                continue
            self.assertTrue((ASSETS / path).is_file(), path)

    def test_pages_load_the_shared_scripts(self):
        for page, scripts in (("index.html", ("sync.js", "deck.js", "main.js")),
                              ("presenter.html", ("sync.js", "deck.js", "presenter.js"))):
            html = (HEROES / page).read_text(encoding="utf-8")
            self.assertIn('src="slides.js', html)
            self.assertIn('src="anim.js', html)
            for script in scripts:
                self.assertIn(f'src="../presentation/{script}', html, (page, script))
                self.assertTrue((HEROES.parent / "presentation" / script).is_file(), script)

    def test_deck_keeps_its_own_state(self):
        self.assertIn("storageKey: 'solistpan-heroes-deck-state-v3'", self.slides)


if __name__ == "__main__":
    unittest.main()
