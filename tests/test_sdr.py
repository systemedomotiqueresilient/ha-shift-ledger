"""SDR conventions: shared admin_phone module, manifest, admin phone sensor."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
import sys

from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import entity_registry as er

from custom_components.shift_ledger import admin_phone

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from check_manifest import check  # noqa: E402

COMPONENT = ROOT / "custom_components" / "shift_ledger"
ADMIN_PHONE_VERSION = "1.3.0"
ADMIN_PHONE_SHA256 = "38f74609b319ceb0c56395ff13454d8bbdc72246b1dc02bcf6ad4babf768ddf8"


def test_admin_phone_is_an_exact_copy() -> None:
    assert admin_phone.MODULE_VERSION == ADMIN_PHONE_VERSION
    digest = hashlib.sha256((COMPONENT / "admin_phone.py").read_bytes()).hexdigest()
    assert digest == ADMIN_PHONE_SHA256


def test_manifest_follows_the_sdr_template() -> None:
    manifest = json.loads((COMPONENT / "manifest.json").read_text(encoding="utf-8"))
    assert check(manifest, (ROOT / "VERSION").read_text(encoding="utf-8")) == []
    assert (
        manifest["documentation"] == "https://github.com/systemedomotiqueresilient/ha-shift-ledger"
    )
    hacs = json.loads((ROOT / "hacs.json").read_text(encoding="utf-8"))
    assert hacs["zip_release"] is True and hacs["filename"] == "shift_ledger.zip"


async def test_admin_phone_sensor(hass: HomeAssistant, planner) -> None:
    hass.services.async_register("notify", "mobile_app_pixel", lambda call: None)
    hass.config_entries.async_update_entry(
        planner, data={**planner.data, "admin_notify_target": "notify.mobile_app_pixel"}
    )
    await hass.config_entries.async_reload(planner.entry_id)
    await hass.async_block_till_done()
    entity_id = er.async_get(hass).async_get_entity_id(
        "sensor", "shift_ledger", f"{planner.entry_id}_admin_notify_target"
    )
    state = hass.states.get(entity_id)
    assert state.state == "notify.mobile_app_pixel"
    assert state.attributes["notify_service"] == "notify.mobile_app_pixel"
    assert state.attributes["admin_phone_convention"] == 1
    assert er.async_get(hass).async_get(entity_id).entity_category == "diagnostic"
    # The other SDR integrations can find it (open recognition, 1.3.0)
    assert "notify.mobile_app_pixel" in admin_phone.find_admin_targets(hass)


async def test_admin_target_in_flows(hass: HomeAssistant, local_calendar) -> None:
    result = await hass.config_entries.flow.async_init("shift_ledger", context={"source": "user"})
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {"name": "Alex", "calendar_entity": local_calendar, "admin_notify_target": "pixel"},
    )
    assert result["errors"] == {"admin_notify_target": "invalid_target"}
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {"name": "Alex", "calendar_entity": local_calendar, "admin_notify_target": "notify.pixel"},
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["data"]["admin_notify_target"] == "notify.pixel"
    await hass.async_block_till_done()
    entry = hass.config_entries.async_entries("shift_ledger")[0]

    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "settings"}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"calendar_entity": local_calendar, "admin_notify_target": ""}
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    assert entry.data["admin_notify_target"] is None

    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"next_step_id": "notifications"}
    )
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {"notify_target": "bad", "reminder_time": "19:00:00", "tomorrow_mode": "changes"},
    )
    assert result["errors"] == {"notify_target": "invalid_target"}


async def test_admin_target_change_alone_reloads(hass: HomeAssistant, local_calendar) -> None:
    """Changing only the admin phone reloads the entry (review of hacs/default #16313)."""
    from unittest.mock import patch

    result = await hass.config_entries.flow.async_init("shift_ledger", context={"source": "user"})
    await hass.config_entries.flow.async_configure(
        result["flow_id"], {"name": "Alex", "calendar_entity": local_calendar}
    )
    await hass.async_block_till_done()
    entry = hass.config_entries.async_entries("shift_ledger")[0]

    async def settings(target: str):
        flow = await hass.config_entries.options.async_init(entry.entry_id)
        flow = await hass.config_entries.options.async_configure(
            flow["flow_id"], {"next_step_id": "settings"}
        )
        return await hass.config_entries.options.async_configure(
            flow["flow_id"], {"calendar_entity": local_calendar, "admin_notify_target": target}
        )

    await settings("")  # first save copies the calendar into the options
    await hass.async_block_till_done()

    with patch.object(
        hass.config_entries,
        "async_schedule_reload",
        wraps=hass.config_entries.async_schedule_reload,
    ) as reload:
        result = await settings("notify.pixel")
        await hass.async_block_till_done()
        assert result["type"] is FlowResultType.CREATE_ENTRY
        assert entry.data["admin_notify_target"] == "notify.pixel"
        reload.assert_called_once_with(entry.entry_id)

        reload.reset_mock()
        await settings("notify.pixel")  # nothing changed: no extra reload
        await hass.async_block_till_done()
        reload.assert_not_called()
    assert entry.state.value == "loaded"
