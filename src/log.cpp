#include <Arduino.h>

#include "log.h"
#include "config.h"

LogConsoleType logConsole;
// System and connection events only, without the socket traffic dump (/api?action=9&events=1).
CircularBuffer<char, 4096> eventLog;

void logPush(char c)
{
  logConsole.push(c);
}

void eventPush(char c)
{
  eventLog.push(c);
}

String eventPrint()
{
  String buff;
  buff.reserve(eventLog.size());
  for (decltype(eventLog)::index_t i = 0; i < eventLog.size(); i++)
    buff += eventLog[i];
  return buff;
}

String logPrint()
{

  String buff = "";

  if (logConsole.isEmpty()) {
    return "";
  } else {
    for (decltype(logConsole)::index_t i = 0; i < logConsole.size() - 1; i++) {
      buff += logConsole[i];
    }
    return buff;
  }
}

void logClear()
{
  if (!logConsole.isEmpty()) {
    logConsole.clear();
  }
}
