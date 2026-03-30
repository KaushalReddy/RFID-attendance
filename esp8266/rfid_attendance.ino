/**
 * RFID Smart Attendance System
 * Hardware: ESP8266 (NodeMCU) + MFRC522 RC522
 *
 * Libraries required (install via Arduino Library Manager):
 *   - MFRC522 by GithubCommunity
 *   - ESP8266WiFi (built-in with ESP8266 board package)
 *   - ESP8266HTTPClient (built-in)
 *   - ArduinoJson by Benoit Blanchon
 */

#include <ArduinoJson.h>
#include <ESP8266HTTPClient.h>
#include <ESP8266WiFi.h>
#include <MFRC522.h>
#include <SPI.h>
#include <WiFiClient.h>

// ─── WiFi Configuration ─────────────────────────────────────────────────────
const char *WIFI_SSID = "KISHORE_WIFI";
const char *WIFI_PASSWORD = "01101974";

// ─── Backend Server Configuration ───────────────────────────────────────────
// Replace with your server's local IP or domain
const char *SERVER_URL = "http://192.168.68.111:3001/attendance";

// ─── Pin Definitions (NodeMCU ESP8266) ──────────────────────────────────────
#define SS_PIN D8    // SDA/CS   → GPIO15
#define RST_PIN D3   // RST      → GPIO0
#define LED_GREEN D4 // Optional green LED → GPIO2

// ─── Constants ───────────────────────────────────────────────────────────────
#define WIFI_TIMEOUT_MS 15000 // 15 seconds to connect
#define HTTP_TIMEOUT_MS 5000  // 5 seconds HTTP timeout
#define SCAN_COOLDOWN_MS 2000 // Ignore re-scan within 2 seconds
#define WIFI_RETRY_DELAY_MS 500

// ─── MFRC522 Instance ────────────────────────────────────────────────────────
MFRC522 rfid(SS_PIN, RST_PIN);

// ─── State
// ────────────────────────────────────────────────────────────────────
String lastUID = "";
unsigned long lastScanTime = 0;

// ─────────────────────────────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  delay(100);

  pinMode(LED_GREEN, OUTPUT);
  digitalWrite(LED_GREEN, LOW);

  Serial.println("\n=== RFID Smart Attendance System ===");

  // Init SPI and RFID
  SPI.begin();
  rfid.PCD_Init();
  Serial.println("[RFID] RC522 initialized.");
  rfid.PCD_DumpVersionToSerial(); // Print firmware version

  // Connect to WiFi
  connectWiFi();
}

// ─────────────────────────────────────────────────────────────────────────────
void loop() {
  // Ensure WiFi is connected
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[WiFi] Connection lost. Reconnecting...");
    connectWiFi();
  }

  // Wait for a new card
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) {
    return;
  }

  String uid = getUID();
  unsigned long now = millis();

  // Debounce: ignore same card scanned within cooldown period
  if (uid == lastUID && (now - lastScanTime) < SCAN_COOLDOWN_MS) {
    Serial.println("[RFID] Duplicate scan ignored (cooldown).");
    rfid.PICC_HaltA();
    rfid.PCD_StopCrypto1();
    return;
  }

  lastUID = uid;
  lastScanTime = now;

  Serial.print("[RFID] Card detected! UID: ");
  Serial.println(uid);

  // Visual feedback
  blinkLED(1, 100);

  // Send to server
  bool success = sendAttendance(uid);

  if (success) {
    Serial.println("[HTTP] Attendance logged successfully.");
    blinkLED(2, 150); // 2 blinks = success
  } else {
    Serial.println("[HTTP] Failed to log attendance.");
    blinkLED(5, 80); // 5 rapid blinks = error
  }

  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
}

// ─── WiFi Connection ─────────────────────────────────────────────────────────
void connectWiFi() {
  Serial.print("[WiFi] Connecting to ");
  Serial.print(WIFI_SSID);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  unsigned long startTime = millis();

  while (WiFi.status() != WL_CONNECTED) {
    if (millis() - startTime > WIFI_TIMEOUT_MS) {
      Serial.println("\n[WiFi] Connection timed out! Will retry in next loop.");
      return;
    }
    delay(WIFI_RETRY_DELAY_MS);
    Serial.print(".");
  }

  Serial.println("\n[WiFi] Connected!");
  Serial.print("[WiFi] IP Address: ");
  Serial.println(WiFi.localIP());
  Serial.print("[WiFi] Signal strength (RSSI): ");
  Serial.print(WiFi.RSSI());
  Serial.println(" dBm");
}

// ─── Read UID from Card
// ───────────────────────────────────────────────────────
String getUID() {
  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10)
      uid += "0";
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  uid.toUpperCase();
  return uid;
}

// ─── HTTP POST to Backend
// ─────────────────────────────────────────────────────
bool sendAttendance(String uid) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[HTTP] No WiFi, cannot send.");
    return false;
  }

  WiFiClient client;
  HTTPClient http;

  http.begin(client, SERVER_URL);
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(HTTP_TIMEOUT_MS);

  // Build JSON payload
  StaticJsonDocument<128> doc;
  doc["uid"] = uid;
  String payload;
  serializeJson(doc, payload);

  Serial.print("[HTTP] POST → ");
  Serial.println(SERVER_URL);
  Serial.print("[HTTP] Payload: ");
  Serial.println(payload);

  int httpCode = http.POST(payload);

  Serial.print("[HTTP] Response code: ");
  Serial.println(httpCode);

  if (httpCode > 0) {
    String response = http.getString();
    Serial.print("[HTTP] Response body: ");
    Serial.println(response);
  }

  http.end();

  // 200 or 201 = success
  return (httpCode == 200 || httpCode == 201);
}

// ─── LED Blink Helper
// ─────────────────────────────────────────────────────────
void blinkLED(int times, int delayMs) {
  for (int i = 0; i < times; i++) {
    digitalWrite(LED_GREEN, HIGH);
    delay(delayMs);
    digitalWrite(LED_GREEN, LOW);
    delay(delayMs);
  }
}
