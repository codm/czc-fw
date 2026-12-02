# Changelog

## [V2.1.4] - 02-12-2026
- Fixed a security issue in the mDNS stack: a single crafted mDNS packet from the local network could reboot the coordinator (GHSA-7fpr-vjw5-2c86). The mDNS component is now replaced by [esp-mdns-fix](https://github.com/codm/esp-mdns-fix), which also fixes further crashes on malformed packets and when mDNS is stopped and restarted.

## [V2.1.3] - 30-11-2026
- Fixed spontaneous reboots caused by a bug in the mDNS stack of ESP-IDF 4.4: mDNS traffic from other devices (e.g. Fire TV Sticks) could crash the coordinator. mDNS can safely be enabled again (#15).
- Fixed a TCP client that connects right after another one closed being accepted but never served (e.g. ioBroker.zigbee reconnects after a coordinator reboot) (#14).

## [V2.1.2] - 24-11-2026
- Add option to disable mdns (this could help with recurring device reboots).

## [V2.1.1] - 11-09-2026
- Add restart Modal on Zigbee-Settings change.

## [V2.1.0] - 11-12-2025
- Fixed project versioning: the last release should have been a minor update, not a patch.
- The power LED now remains permanently on in router mode. 
- Fixed a bug where incorrect information was displayed during CC update.

## [V2.0.4] - 09-12-2025
- Fixed issue that prevented Router mode from being usable.
- Added LED indicators to provide visual feedback during ZigBee updates.
- Disallowed ZigBee chip updates while hosts are connected to avoid undefined states in host applications.
- Applied several web-interface adjustments when not operating in Coordinator mode.

## [V2.0.3] - 30-10-2025
- Fixed a bug where you were unable to successfully update the ZigBee firmware.
- Added a push restart-notification to the Zigbee/Serial setting tab.

## [V2.0.2] - 11-07-2025
- Adapted the versioning within the coordinator to that of the Github releases.
- Added a line to the configuration generator for the zStack adapter.
- Changed the text in the update-available window.
- Adapted the device model name on the status page.