# mdns_patched

`mdns.c` of the ESP-IDF mDNS component that tasmota arduino-esp32 2.0.11 is
built from (`esp-idf` release/v4.4 @ `16f8b1bb34`, see
`framework-arduinoespressif32/tools/sdk/versions.txt`), with one fix:

`_mdns_remove_scheduled_answer()` dereferenced `q->answers` without a NULL
check. Incoming mDNS traffic from other hosts could crash the `mdns` task
(`LoadProhibited`, `EXCVADDR 0x00000004`), see codm/czc-fw#15 and
xyzroe/XZG#200. The check is taken from `espressif/mdns` >= 1.1.0 (upstream
commit `4fa3023`, "Fix deadly mdns crash"). ESP-IDF 4.4 never got this fix
(v4.4.8 is still affected).

`libArchive: false` links `mdns.c` directly into the firmware, so it always
takes precedence over `mdns.c.obj` in `libmdns.a` from the Arduino SDK. The
unchanged networking part (`mdns_networking_lwip.c.obj`) still comes from
`libmdns.a`; the two private headers here match that build. The unmodified
`mdns.c` is in the first commit that added this folder, so `git log -p` shows
the patch.

Remove this library when moving to arduino-esp32 3.x / ESP-IDF 5.x, which
bring a fixed mDNS component.
