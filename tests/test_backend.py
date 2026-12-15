"""Backend contract tests for comfyui-magik-big-buttons.

Runnable with plain Python (no ComfyUI runtime needed):

    python3 comfyui-magik-big-buttons/tests/test_backend.py
    # or
    python3 -m unittest discover -s comfyui-magik-big-buttons/tests

Covers: registration mappings, INPUT_TYPES/RETURN contracts, pass-through
behaviour, and static frontend consistency guards (shared module, bundled
font, no debug logs, serialization widget names).
"""

import importlib.util
import sys
import unittest
from pathlib import Path

PACK_ROOT = Path(__file__).resolve().parents[1]
JS_DIR = PACK_ROOT / "js"


def load_pack():
    """Import the pack's __init__ as a package despite the hyphenated dir name."""
    name = "comfyui_magik_big_buttons"
    if name in sys.modules:
        return sys.modules[name]
    spec = importlib.util.spec_from_file_location(
        name,
        PACK_ROOT / "__init__.py",
        submodule_search_locations=[str(PACK_ROOT)],
    )
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


pack = load_pack()


class TestRegistration(unittest.TestCase):
    def test_class_mappings(self):
        self.assertEqual(
            set(pack.NODE_CLASS_MAPPINGS),
            {"MagikBigIntegerNode", "Magik.Toggle"},
        )
        from comfyui_magik_big_buttons.magik_big_integer import MagikBigIntegerNode
        from comfyui_magik_big_buttons.magik_toggle import MagikToggleNode
        self.assertIs(pack.NODE_CLASS_MAPPINGS["MagikBigIntegerNode"], MagikBigIntegerNode)
        self.assertIs(pack.NODE_CLASS_MAPPINGS["Magik.Toggle"], MagikToggleNode)

    def test_display_name_mappings_match(self):
        self.assertEqual(
            set(pack.NODE_DISPLAY_NAME_MAPPINGS),
            set(pack.NODE_CLASS_MAPPINGS),
        )
        self.assertEqual(pack.NODE_DISPLAY_NAME_MAPPINGS["MagikBigIntegerNode"], "Magik Big Integer")
        self.assertEqual(pack.NODE_DISPLAY_NAME_MAPPINGS["Magik.Toggle"], "Magik Toggle")

    def test_web_directory(self):
        self.assertEqual(pack.WEB_DIRECTORY, "js")
        self.assertTrue((PACK_ROOT / "js").is_dir())


class TestBigIntegerNode(unittest.TestCase):
    def setUp(self):
        self.node = pack.NODE_CLASS_MAPPINGS["MagikBigIntegerNode"]()

    def test_input_types_contract(self):
        required = self.node.INPUT_TYPES()["required"]
        self.assertEqual(list(required), ["bigIntegerValue"])
        type_name, options = required["bigIntegerValue"]
        self.assertEqual(type_name, "INT")
        self.assertEqual(options["default"], 1)
        self.assertEqual(options["min"], 1)
        self.assertEqual(options["max"], 999999)

    def test_output_contract(self):
        self.assertEqual(self.node.RETURN_TYPES, ("INT",))
        self.assertEqual(self.node.RETURN_NAMES, (" ",))
        self.assertEqual(self.node.FUNCTION, "get_value")

    def test_category(self):
        self.assertEqual(self.node.CATEGORY, "Magik/Widget")

    def test_pass_through(self):
        for value in (1, 42, 999999, 0, -5):
            self.assertEqual(self.node.get_value(value), (value,))


class TestToggleNode(unittest.TestCase):
    def setUp(self):
        self.node = pack.NODE_CLASS_MAPPINGS["Magik.Toggle"]()

    def test_input_types_contract(self):
        required = self.node.INPUT_TYPES()["required"]
        self.assertEqual(list(required), ["value"])
        type_name, options = required["value"]
        self.assertEqual(type_name, "BOOLEAN")
        self.assertIs(options["default"], False)

    def test_output_contract(self):
        self.assertEqual(self.node.RETURN_TYPES, ("BOOLEAN",))
        self.assertEqual(self.node.RETURN_NAMES, (" ",))
        self.assertEqual(self.node.FUNCTION, "get_value")

    def test_category(self):
        self.assertEqual(self.node.CATEGORY, "Magik/Widget")

    def test_pass_through(self):
        self.assertEqual(self.node.get_value(True), (True,))
        self.assertEqual(self.node.get_value(False), (False,))


class TestFrontendGuards(unittest.TestCase):
    """Static consistency guards — catch regressions without a browser."""

    def _read(self, name):
        return (JS_DIR / name).read_text(encoding="utf-8")

    def test_shared_module_exists_and_is_imported(self):
        self.assertTrue((JS_DIR / "magik_shared.js").is_file())
        for widget in ("magik_big_integer_widget.js", "magik_toggle_widget.js"):
            self.assertIn('from "./magik_shared.js"', self._read(widget), widget)

    def test_no_google_fonts_references(self):
        for name in ("magik_big_integer_widget.js", "magik_toggle_widget.js",
                     "magik_big_integer_widget.css", "magik_toggle_widget.css",
                     "magik_shared.js"):
            self.assertNotIn("googleapis", self._read(name), name)

    def test_bundled_font_and_css_reference(self):
        font = JS_DIR / "fonts" / "orbitron-latin-var.woff2"
        self.assertTrue(font.is_file(), "bundled Orbitron font missing")
        self.assertGreater(font.stat().st_size, 0)
        self.assertTrue((JS_DIR / "fonts" / "LICENSE-Orbitron.txt").is_file())
        for css in ("magik_big_integer_widget.css", "magik_toggle_widget.css"):
            self.assertIn("./fonts/orbitron-latin-var.woff2", self._read(css), css)

    def test_no_debug_console_logs(self):
        for widget in ("magik_big_integer_widget.js", "magik_toggle_widget.js"):
            self.assertNotIn("console.log", self._read(widget), widget)

    def test_serialization_widget_names_present(self):
        bi = self._read("magik_big_integer_widget.js")
        for widget_name in ('"bigIntegerValue"', '"theme"', '"shape"'):
            self.assertIn(widget_name, bi)
        self.assertIn('w.name === "value"', self._read("magik_toggle_widget.js"))

    def test_extensions_registered(self):
        for widget in ("magik_big_integer_widget.js", "magik_toggle_widget.js"):
            self.assertIn("app.registerExtension(", self._read(widget), widget)


if __name__ == "__main__":
    unittest.main(verbosity=2)
