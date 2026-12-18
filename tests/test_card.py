"""The Lovelace card never parses text as HTML and never reloads the page."""

from __future__ import annotations

from pathlib import Path
import re

CARD = (
    Path(__file__).parent.parent
    / "custom_components"
    / "shift_ledger"
    / "frontend"
    / "shift-ledger-card.js"
)


def test_card_builds_dom_without_html_parsing() -> None:
    source = CARD.read_text(encoding="utf-8")
    for forbidden in (
        "innerHTML",
        "outerHTML",
        "insertAdjacentHTML",
        "document.write",
        "location.reload",
        "sessionStorage",
    ):
        assert forbidden not in source, forbidden


def test_card_version_matches_manifest() -> None:
    source = CARD.read_text(encoding="utf-8")
    version = (CARD.parents[3] / "VERSION").read_text(encoding="utf-8").strip()
    assert re.search(rf'CARD_VERSION = "{re.escape(version)}"', source)
