"""Shift Ledger: fill a work roster from shift templates, in Home Assistant."""

from __future__ import annotations

import logging
from pathlib import Path

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType

from .const import CARD_URL, DOMAIN, VERSION
from .coordinator import ShiftLedgerCoordinator
from .notifications import NotificationManager
from .services import async_register_services
from .websocket import async_register_websocket

_LOGGER = logging.getLogger(__name__)

PLATFORMS = [Platform.BINARY_SENSOR, Platform.SENSOR]
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

type ShiftLedgerConfigEntry = ConfigEntry[ShiftLedgerCoordinator]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Set up services, websocket commands and the card (once)."""
    async_register_services(hass)
    async_register_websocket(hass)
    await _async_register_card(hass)
    if getattr(hass, "http", None) is not None:
        from .export import ShiftLedgerExportView

        hass.http.register_view(ShiftLedgerExportView())
    return True


async def _async_register_card(hass: HomeAssistant) -> None:
    """Serve the Lovelace card and load it in the frontend."""
    if getattr(hass, "http", None) is None or "frontend" not in hass.config.components:
        return
    path = Path(__file__).parent / "frontend" / "shift-ledger-card.js"
    try:
        from homeassistant.components.frontend import add_extra_js_url
        from homeassistant.components.http import StaticPathConfig

        await hass.http.async_register_static_paths([StaticPathConfig(CARD_URL, str(path), False)])
        add_extra_js_url(hass, f"{CARD_URL}?v={VERSION}")
    except (ImportError, RuntimeError, KeyError) as err:  # pragma: no cover - defensive
        _LOGGER.warning("Shift Ledger card could not be registered: %s", err)


async def async_setup_entry(hass: HomeAssistant, entry: ShiftLedgerConfigEntry) -> bool:
    """Set up a planning."""
    coordinator = ShiftLedgerCoordinator(hass, entry)
    await coordinator.async_config_entry_first_refresh()
    entry.runtime_data = coordinator
    notifications = NotificationManager(hass, coordinator)
    await notifications.async_setup()
    coordinator.notifications = notifications
    entry.async_on_unload(notifications.async_unload)
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ShiftLedgerConfigEntry) -> bool:
    """Unload a planning."""
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
