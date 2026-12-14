#include <Arduino.h>
#include <ArduinoJson.h>
#include <WiFi.h>
#include <FS.h>
#include <LittleFS.h>
#include <ETH.h>
#include <HTTPClient.h>

#include <CCTools.h>

#include "config.h"
#include "web.h"
#include "log.h"
#include "etc.h"
#include "zb.h"
#include "mqtt.h"
#include "const/keys.h"
#include <string.h>
#include <esp_rom_crc.h>

extern struct SysVarsStruct vars;
extern struct HwConfigStruct hwConfig;
extern HwBrdConfigStruct brdConfigs[BOARD_CFG_CNT];

extern struct SystemConfigStruct systemCfg;
extern struct NetworkConfigStruct networkCfg;
extern struct VpnConfigStruct vpnCfg;
extern struct MqttConfigStruct mqttCfg;

extern LEDControl ledControl;

extern const char *tempFile;

size_t lastSize = 0;

String tag_ZB = "[ZB]";

extern CCTools CCTool;

bool zbFwCheck()
{
    // As long as the ROUTER Version doesn't work with this check this manual override will guarantee a return true in non COORDINATOR mode
    if(systemCfg.zbRole != COORDINATOR) return true;

    // Z-Stack needs a few seconds after a reset before it answers (20250321: ~2 s,
    // 20261207: ~6 s). Reset once if the first try fails, then poll without
    // resetting again: every reset would restart that wait.
    if (CCTool.checkFirmwareVersion()) // resets once itself if the CC was left in BSL
    {
        printLogMsg(tag_ZB + " FW: " + String(CCTool.chip.fwRev));
        return true;
    }
    CCTool.restart();
    const unsigned long timeoutMs = 15000;
    unsigned long start = millis();
    while (millis() - start < timeoutMs)
    {
        if (CCTool.checkFirmwareVersion()) // one try takes up to 1 s
        {
            printLogMsg(tag_ZB + " FW: " + String(CCTool.chip.fwRev) + " (answered after " +
                        String((millis() - start + 500) / 1000) + " s)");
            return true;
        }
    }
    printLogMsg(tag_ZB + " FW: Unknown! Check serial speed!");
    return false;
}

void zbHwCheck()
{
    ledControl.modeLED.mode = LED_BLINK_1Hz;

    if (CCTool.detectChipInfo())
    {
        printLogMsg(tag_ZB + " Chip: " + CCTool.chip.hwRev);
        printLogMsg(tag_ZB + " IEEE: " + CCTool.chip.ieee);
        LOGI("modeCfg %s", String((CCTool.chip.modeCfg), HEX));
        LOGI("bslCfg %s", String((CCTool.chip.bslCfg), HEX));
        printLogMsg(tag_ZB + " Flash size: " + String(CCTool.chip.flashSize / 1024) + " KB");

        vars.hwZigbeeIs = true;
        ledControl.modeLED.mode = LED_OFF;
    }
    else
    {
        printLogMsg(tag_ZB + " No Zigbee chip!");
        vars.hwZigbeeIs = false;
        ledControl.modeLED.mode = LED_BLINK_3Hz;
    }
    CCTool.restart();
}

bool zbLedToggle()
{
    if (CCTool.ledToggle())
    {
        if (CCTool.ledState == 1)
        {
            printLogMsg("[ZB] LED toggle ON");
            // vars.zbLedState = 1;
        }
        else
        {
            printLogMsg("[ZB] LED toggle OFF");
            // vars.zbLedState = 0;
        }
        return true;
    }
    else
    {
        printLogMsg("[ZB] LED toggle ERROR");
        return false;
    }
}

bool zigbeeErase()
{
    if (CCTool.eraseFlash())
    {
        LOGD("magic");
        return true;
    }
    return false;
}
void nvPrgs(const String &inputMsg)
{
    String msg = inputMsg;
    if (msg.length() > 25)
    {
        msg = msg.substring(0, 25);
    }
    sendEventSafe(tagZB_NV_prgs, msg);
    LOGD("%s", msg.c_str());
}

void zbEraseNV(void *pvParameters)
{
    vars.zbFlashing = true;
    CCTool.nvram_reset(nvPrgs);
    logClear();
    printLogMsg("NVRAM erase finish! Restart CC2652!");
    vars.zbFlashing = false;
    vTaskDelete(NULL);
}

// Reports a failed CC update to the log and the web UI. code: dl (download), fs (file
// system), er (erase), wr (write), vf (verify); the UI translates it, detail stays as is.
static void zbFlashError(const char *code, const String &detail)
{
    printLogMsg(String("[ZB] Update failed (") + code + "): " + detail);
    sendEventSafe(tagZB_FW_err, String(code) + "|" + detail);
}

bool flashZigbeefromURL(const char *url, const char *zigbee_firmware_path, CCTools &CCTool) {
    ledControl.modeLED.mode = LED_BLINK_3Hz;
    vars.zbFlashing = true;

    // Remove first if the previous firmware download had an error and the file was not deleted
    removeFileFromFS(zigbee_firmware_path);
    const char *file = downloadFirmwareFromGithub(url);
    bool update_successful = file != nullptr && eraseWriteZbFile(file, CCTool);
    removeFileFromFS(zigbee_firmware_path);

    ledControl.modeLED.mode = LED_OFF;
    vars.zbFlashing = false;

    if (update_successful)
    {
        // Example URL:
        // https://raw.githubusercontent.com/xyzroe/XZG/zb_fws/ti/router/zr_genericapp_LP_CC1352P7_4_tirtos7_ticlang_20231201.bin?b=115200
        const char *binIndex = strstr(url, ".bin");
        if (binIndex != nullptr && binIndex - url >= 8)
        {
            systemCfg.zigBeeFwVersion = (int)strtol(binIndex - 8, NULL, 10);
            saveSystemConfig(systemCfg);
        }
    }
    return update_successful;
}

const char* downloadFirmwareFromGithub(const char *url) {
    sendEventSafe(tagZB_FW_info, String("startDownload"));
    const char* zigbee_firmware_path = "/zigbee/firmware.bin";

    HTTPClient http;
    WiFiClientSecure secure_client;
    secure_client.setInsecure();
    http.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);
    http.begin(secure_client, url);
    http.addHeader("Content-Type", "application/octet-stream");
    http.addHeader("Connection", "close");

    int code = http.GET();
    if (code != HTTP_CODE_OK)
    {
        zbFlashError("dl", code > 0 ? "HTTP " + String(code) : http.errorToString(code));
        http.end();
        return nullptr;
    }

    int total = http.getSize(); // -1 if the server sends no Content-Length
    if (total > 0 && !hasEnoughLittleFsSpaceLeft(total))
    {
        zbFlashError("fs", "not enough space for " + String(total) + " bytes");
        http.end();
        return nullptr;
    }

    LittleFS.mkdir("/zigbee");
    File f = LittleFS.open(zigbee_firmware_path, "w");
    if (!f)
    {
        zbFlashError("fs", "cannot create file");
        http.end();
        return nullptr;
    }

    WiFiClient *stream = http.getStreamPtr();
    uint8_t buf[128];
    int received = 0;
    float previousPercent = 0;
    unsigned long lastData = millis();
    String error;
    while ((total < 0 || received < total) && (http.connected() || stream->available()))
    {
        size_t avail = stream->available();
        if (avail == 0)
        {
            if (millis() - lastData > 15000)
            {
                error = "no data for 15 s";
                break;
            }
            delay(1);
            continue;
        }
        int n = stream->readBytes(buf, avail > sizeof(buf) ? sizeof(buf) : avail);
        if (f.write(buf, n) != (size_t)n)
        {
            error = "write to file system failed";
            break;
        }
        received += n;
        lastData = millis();
        if (total > 0)
            previousPercent = sendPercentageToFrontend((float)received / total * 100.0f, previousPercent, tagZB_FW_DW_prgs);
        delay(1); // yield to other applications
    }
    f.close();
    http.end();

    if (error.isEmpty() && total > 0 && received != total)
        error = "incomplete, " + String(received) + " of " + String(total) + " bytes";
    if (!error.isEmpty())
    {
        zbFlashError(error.startsWith("write") ? "fs" : "dl", error);
        removeFileFromFS(zigbee_firmware_path);
        return nullptr;
    }
    return zigbee_firmware_path;
}

bool eraseWriteZbFile(const char *filePath, CCTools &CCTool)
{
    File file = LittleFS.open(filePath, "r");
    if (!file)
    {
        zbFlashError("fs", String("cannot open ") + filePath);
        return false;
    }
    int totalSize = file.size();
    if (totalSize == 0 || totalSize % 4 != 0 || (CCTool.chip.flashSize > 0 && totalSize > (int)CCTool.chip.flashSize))
    {
        file.close();
        zbFlashError("fs", "invalid image size " + String(totalSize));
        return false;
    }

    sendEventSafe(tagZB_FW_info, String("startFlash"));
    if (!CCTool.eraseFlash())
    {
        file.close();
        zbFlashError("er", "bootloader did not confirm the erase");
        CCTool.restart();
        return false;
    }
    printLogMsg("Erase completed!");

    if (!CCTool.beginFlash(BEGIN_ZB_ADDR, totalSize))
    {
        file.close();
        zbFlashError("wr", "bootloader rejected the download command");
        CCTool.restart();
        return false;
    }

    byte buffer[CCTool.TRANSFER_SIZE];
    int loadedSize = 0;
    uint32_t fileCrc = 0;
    float previousPercent = 0;
    while (file.available() && loadedSize < totalSize)
    {
        int c = file.readBytes(reinterpret_cast<char *>(buffer), std::min((size_t)file.available(), sizeof(buffer)));
        if (!CCTool.processFlash(buffer, c))
        {
            file.close();
            zbFlashError("wr", "write failed at 0x" + String(BEGIN_ZB_ADDR + loadedSize, HEX));
            CCTool.restart();
            return false;
        }
        fileCrc = esp_rom_crc32_le(fileCrc, buffer, c);
        loadedSize += c;
        previousPercent = sendPercentageToFrontend((float)loadedSize / totalSize * 100.0f, previousPercent, tagZB_FW_prgs);
        delay(1); // Yield to allow other processes
    }
    file.close();

    // Read the flash back as CRC32 from the ROM bootloader and compare with the file
    uint32_t chipCrc = 0;
    if (!CCTool.flashCrc32(BEGIN_ZB_ADDR, totalSize, chipCrc) || chipCrc != fileCrc)
    {
        zbFlashError("vf", "CRC chip 0x" + String(chipCrc, HEX) + ", file 0x" + String(fileCrc, HEX));
        CCTool.restart();
        return false;
    }
    printLogMsg("[ZB] Flash verified, CRC 0x" + String(chipCrc, HEX) + ", free heap " + String(ESP.getFreeHeap()));

    sendEventSafe(tagZB_FW_info, String("finishFlash"));
    CCTool.restart();
    return true;
}

float sendPercentageToFrontend(float percent, float previousPercent, const char* eventType) {
    if ((percent - previousPercent) > 1 || percent < 0.1 || percent == 100) {
        sendEventSafe(eventType, String(percent));  
        DEBUG_PRINT("[DOWNLOAD/FLASH] in progress: ");
        DEBUG_PRINTLN(percent);  
        return percent;
    }
    return previousPercent;
}

bool hasEnoughLittleFsSpaceLeft(size_t firmwareSize) {
    size_t remainingBytes = LittleFS.totalBytes() - LittleFS.usedBytes();
    return remainingBytes > firmwareSize;
}

bool removeFileFromFS(const char *filePath) {
    DEBUG_PRINTLN("[LITTLEFS] removing file");
    return LittleFS.remove(filePath);
}