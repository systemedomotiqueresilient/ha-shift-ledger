"""Taking over a Shift Planner planning (the integration's former name)."""

from __future__ import annotations

from homeassistant import config_entries
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.shift_ledger.const import (
    CONF_CALENDAR,
    CONF_LEGACY_ENTRY,
    CONF_MODELS,
    CONF_PERSON,
    DOMAIN,
)

from .conftest import CAL, DAY, OFF

LEGACY_ID = "01LEGACYPLANNER"
NOW = "2026-12-01 09:00:00+01:00"


def _legacy(hass: HomeAssistant, calendar: str = CAL) -> MockConfigEntry:
    """A Shift Planner entry: only registered, never set up (not installed here)."""
    entry = MockConfigEntry(
        domain="shift_planner",
        entry_id=LEGACY_ID,
        title="Alex",
        data={CONF_CALENDAR: calendar, CONF_PERSON: None, "admin_notify_target": None},
        options={CONF_MODELS: [DAY, OFF], "remind_mode": "always"},
    )
    entry.add_to_hass(hass)
    return entry


async def _start(hass: HomeAssistant):
    return await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )


async def test_import_copies_planning(hass: HomeAssistant, local_calendar) -> None:
    old = _legacy(hass)
    result = await _start(hass)
    assert result["type"] is FlowResultType.MENU
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"next_step_id": "import_planner"}
    )
    assert result["step_id"] == "import_planner"
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {CONF_LEGACY_ENTRY: LEGACY_ID}
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Alex"
    assert result["data"][CONF_CALENDAR] == local_calendar
    assert result["data"][CONF_LEGACY_ENTRY] == LEGACY_ID
    assert result["options"][CONF_MODELS] == [DAY, OFF]
    assert result["options"]["remind_mode"] == "always"
    # The Shift Planner entry is left untouched.
    assert old.data[CONF_CALENDAR] == local_calendar

    # Already imported: the menu is no longer offered, a new planning is asked.
    result = await _start(hass)
    assert result["type"] is FlowResultType.FORM
    assert result["step_id"] == "new"
    # Same calendar as an existing planning: refused.
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"name": "Bis", CONF_CALENDAR: local_calendar}
    )
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "already_configured"


async def test_import_errors(hass: HomeAssistant, local_calendar) -> None:
    _legacy(hass, calendar="calendar.missing")
    result = await _start(hass)
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"next_step_id": "import_planner"}
    )
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {CONF_LEGACY_ENTRY: LEGACY_ID}
    )
    assert result["errors"] == {"base": "calendar_not_writable"}

    # Choosing "new" from the menu still works.
    result = await _start(hass)
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"next_step_id": "new"}
    )
    assert result["step_id"] == "new"


async def test_import_nothing_left(hass: HomeAssistant, local_calendar) -> None:
    _legacy(hass)
    flow = await _start(hass)
    MockConfigEntry(
        domain=DOMAIN, data={CONF_CALENDAR: "calendar.other", CONF_LEGACY_ENTRY: LEGACY_ID}
    ).add_to_hass(hass)
    result = await hass.config_entries.flow.async_configure(
        flow["flow_id"], {"next_step_id": "import_planner"}
    )
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "nothing_to_import"


@pytest.mark.freeze_time(NOW)
async def test_legacy_events_are_kept_and_replaced(hass: HomeAssistant, local_calendar) -> None:
    """Days written by Shift Planner stay part of the planning."""
    await hass.services.async_call(
        "calendar",
        "create_event",
        {
            "entity_id": CAL,
            "summary": "Repos",
            "description": f"[shift_planner:{LEGACY_ID}:repos:2026-12-01]\nday_type: rest",
            "start_date": "2026-12-01",
            "end_date": "2026-12-02",
        },
        blocking=True,
    )
    # An event of another Shift Planner planning is never touched.
    await hass.services.async_call(
        "calendar",
        "create_event",
        {
            "entity_id": CAL,
            "summary": "Repos",
            "description": "[shift_planner:01OTHER:repos:2026-12-02]\nday_type: rest",
            "start_date": "2026-12-02",
            "end_date": "2026-12-03",
        },
        blocking=True,
    )
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Alex",
        data={CONF_CALENDAR: local_calendar, CONF_PERSON: None, CONF_LEGACY_ENTRY: LEGACY_ID},
        options={CONF_MODELS: [DAY, OFF]},
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()

    state = entry.runtime_data.data
    assert state is not None
    types = [s for s in hass.states.async_all("sensor") if s.attributes.get("options")]
    assert "rest" in {s.state for s in types}

    await hass.services.async_call(
        DOMAIN,
        "apply_model",
        {
            "config_entry_id": entry.entry_id,
            "model": "J",
            "start_date": "2026-12-01",
            "end_date": "2026-12-02",
        },
        blocking=True,
    )
    resp = await hass.services.async_call(
        "calendar",
        "get_events",
        {
            "entity_id": CAL,
            "start_date_time": "2026-12-01 00:00:00",
            "end_date_time": "2026-12-03 00:00:00",
        },
        blocking=True,
        return_response=True,
    )
    events = resp[CAL]["events"]
    descriptions = [e.get("description", "") for e in events]
    assert not any(LEGACY_ID in d for d in descriptions)  # legacy day replaced
    assert any("01OTHER" in d for d in descriptions)  # other planning kept
    assert sum("[shift_ledger:" in d for d in descriptions) == 4
