# CZC Firmware

<div align="center">
<a href="https://github.com/codm/czc-fw/releases"><img src="https://img.shields.io/github/release/codm/czc-fw.svg" alt="GitHub release"></a>
<a href="https://github.com/codm/czc-fw/actions/workflows/build_release_from_tag.yml"><img src="https://img.shields.io/github/actions/workflow/status/codm/czc-fw/build_release_from_tag.yml" alt="Build status"></a>
<a href="https://github.com/codm/czc-fw/issues"><img src="https://img.shields.io/github/issues/codm/czc-fw" alt="GitHub issues"></a>
<a href="LICENSE"><img src="https://img.shields.io/github/license/codm/czc-fw.svg" alt="License"></a>
</div>

<div align="center">
<br>
<a href="https://docs.codm.de/en/zigbee/coordinator/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/websrc/img/logo.svg">
    <img src="src/websrc/img/logo-dark.svg" width="320" alt="cod.m logo">
  </picture>
</a>
<br><br>
ESP32 firmware for the <b>cod.m ZigBee Coordinator (CZC)</b>,<br>
a network Zigbee coordinator with Ethernet and PoE. Made in Germany.
</div>
<br>

## 🐝 The CZC

The CZC connects your Zigbee network to Zigbee2MQTT, Home Assistant (ZHA), ioBroker and
other hosts over the network, so the coordinator can sit where the radio coverage is best
instead of next to your server.

- TI [CC2652P7](https://www.ti.com/product/CC2652P7) multiprotocol radio with Z-Stack
  firmware by [Koenkk](https://github.com/Koenkk/Z-Stack-firmware), external antenna
- Operation over LAN or USB (USB mode at the press of a button)
- Power over PoE (802.3af, PoE version) or USB-C, less than 1 W
- Web interface for network, Zigbee, MQTT and LED settings
- ESP32 firmware updates from the web interface or over USB-C (auto BSL)
- 3D-printed case, also for wall mounting ([print files](https://www.printables.com/model/1336051-codm-zigbee-coordinator-case-czc-12))

> [!WARNING]
> The ESP32 can also connect over Wi-Fi, but we strongly advise against it for Zigbee.
> The serial link to the host has no error correction, so a flaky connection or lost
> packets break the Zigbee network. The same applies to WAN and VPN connections. See
> [Zigbee2MQTT](https://www.zigbee2mqtt.io/advanced/remote-adapter/connect_to_a_remote_adapter.html#connect-to-a-remote-adapter)
> and [Home Assistant](https://www.home-assistant.io/integrations/zha#warning-about-using-zigbee-coordinator-over-wi-fiwanvpn).

**🛒 Buy it in the [cod.m shop](https://shop.codm.de/automation/zigbee/40/zigbee-coordinator-cc2652p7-PoE).**

## 📔 Documentation

The [cod.m knowledge base](https://docs.codm.de/en/zigbee/coordinator/) ([German](https://docs.codm.de/zigbee/coordinator/)) covers
setup, LEDs, the button, power supply, data sheets and the setup in
[Zigbee2MQTT](https://docs.codm.de/en/zigbee/tutorials/setup-zigbee2mqtt/),
[Home Assistant](https://docs.codm.de/en/zigbee/tutorials/setup-home-assistant/) and
[ioBroker](https://docs.codm.de/en/zigbee/tutorials/setup-iobroker/).

Changes per version are listed in the [Changelog](Changelog.md).

## 🚀 Updating

The CZC checks for new releases itself and offers them in the web interface under
**System → Firmware**. You can also download the `.bin` files from the
[releases page](https://github.com/codm/czc-fw/releases) and upload them there by hand.

## 🍴 Based on XZG

This firmware is a fork of [XZG Firmware](https://github.com/xyzroe/XZG) by
[xyzroe](https://github.com/xyzroe). It is adapted to the CZC hardware and maintained by
[cod.m GmbH](https://www.codm.de). Many thanks to xyzroe and all XZG contributors, whose
work this firmware builds on.

Bugs in this firmware please report [here](https://github.com/codm/czc-fw/issues), not in
the XZG project.

## 🛠️ Compiling from source

You need npm and Python. The web interface is built and embedded during the build.

### VS Code
- Install Visual Studio Code and the PlatformIO extension
- Clone this repository:
  `git clone --recurse-submodules https://github.com/codm/czc-fw.git`
- Open `XZG.code-workspace` in VS Code
- Run "PlatformIO: Build"

### CLI
- Install PlatformIO Core
- Clone this repository:
  `git clone --recurse-submodules https://github.com/codm/czc-fw.git`
- `pio run` builds the default environment `prod`; binaries end up in `.pio/build/prod/`
- `pio run -t upload` builds and flashes over USB
- LSP users (e.g. clangd): `pio run -t compiledb` creates `compile_commands.json`

## 🖥️ Contribute

Issues and pull requests are welcome, see the [contribution guidelines](CONTRIBUTING.md).
Fixes that also apply to XZG are worth reporting upstream too.

## 🎉 Credits

Thanks to all [XZG contributors](https://github.com/xyzroe/XZG/graphs/contributors), and
to [@mercenaruss](https://github.com/mercenaruss/) for the Zig Star devices.

Special thanks to all third-party library authors:

- [espressif / arduino-esp32](https://github.com/espressif/arduino-esp32)
- [esprfid / esp-rfid](https://github.com/esprfid/esp-rfid)
- [fairecasoimeme / zigate-ethernet](https://github.com/fairecasoimeme/ZiGate-Ethernet)
- [bblanchon / arduinojson](https://github.com/bblanchon/ArduinoJson)
- [rLOGDacco / circularbuffer](https://github.com/rLOGDacco/CircularBuffer)
- [sstaub / ticker](https://github.com/sstaub/Ticker)
- [vurtun / lib](https://github.com/vurtun/lib)
- [Tinkerforge / WireGuard-ESP32-Arduino](https://github.com/Tinkerforge/WireGuard-ESP32-Arduino)
- [Martin-Laclaustra / CronAlarms](https://github.com/Martin-Laclaustra/CronAlarms)
- [xreef / WebServer-Esp8266-ESP32-Tutorial](https://github.com/xreef/WebServer-Esp8266-ESP32-Tutorial)
- [marvinroger / async-mqtt-client](https://github.com/marvinroger/async-mqtt-client)

## 📄 License

Like XZG, this firmware is released under the **GNU General Public License v3.0**. See the
[LICENSE](LICENSE) file for details. Third-party libraries are under their own licenses.

---

<div align="center">Maintained by <a href="https://www.codm.de">cod.m GmbH</a> · based on <a href="https://github.com/xyzroe/XZG">XZG</a> by <a href="https://xyzroe.cc/">xyzroe</a></div>
