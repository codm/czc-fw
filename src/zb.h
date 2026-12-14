#pragma once
#include <Arduino.h>
#include <FS.h>
#include <CCTools.h>

bool zbFwCheck();
void zbHwCheck();
bool zbLedToggle();
bool zigbeeErase();
void nvPrgs(const String &inputMsg);
void zbEraseNV(void *pvParameters);

bool flashZigbeefromURL(const char *url, const char *filePath, CCTools &CCTool);
bool flashZigbeeFile(const char *path, const char *name, CCTools &CCTool);
void zbFlashError(const char *code, const String &detail);

// Writes an uploaded CC image to LittleFS: .bin as is, Intel .hex converted while it arrives
// (a .hex for a 704 KiB chip is about 2 MB and does not fit the file system).
class ZbImageWriter
{
public:
    bool begin(const char *path, bool isHex);
    bool write(const uint8_t *buf, size_t len);
    bool end();
    void abort(const String &why);
    const String &error() const { return err; }

private:
    bool record();
    bool put(const uint8_t *data, size_t len);
    File f;
    bool hex = false, eof = false;
    String line, err;
    uint32_t base = 0, written = 0;
};
const char* downloadFirmwareFromGithub(const char *url);
bool eraseWriteZbFile(const char *filePath, CCTools &CCTool);
float sendPercentageToFrontend(float percent, float previousPercent, const char* eventType);
bool hasEnoughLittleFsSpaceLeft(size_t firmwareSize);
bool removeFileFromFS(const char *filePath);