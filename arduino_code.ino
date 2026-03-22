/**
 * Paddy Bot - Arduino Hardware Interface
 * 
 * This sketch receives JSON data from the Web Serial API and displays
 * system statistics on an I2C LCD (16x2).
 * 
 * Required Libraries:
 * 1. ArduinoJson (by Benoit Blanchon)
 * 2. LiquidCrystal_I2C (by Frank de Brabander)
 * 
 * Hardware Connections:
 * - LCD VCC -> 5V
 * - LCD GND -> GND
 * - LCD SDA -> A4 (Uno) or SDA pin
 * - LCD SCL -> A5 (Uno) or SCL pin
 * - Relay/Motor -> Pin 13 (Brush Control)
 */

#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <ArduinoJson.h>

// Initialize LCD (Address 0x27 is common, change if necessary)
LiquidCrystal_I2C lcd(0x27, 16, 2);

// Pin for brush motor control
const int BRUSH_PIN = 13;

void setup() {
  // Start Serial at 115200 baud to match the web app
  Serial.begin(115200);
  
  // Initialize LCD
  lcd.init();
  lcd.backlight();
  
  // Initialize Brush Pin
  pinMode(BRUSH_PIN, OUTPUT);
  digitalWrite(BRUSH_PIN, LOW);
  
  // Welcome Message
  lcd.setCursor(0, 0);
  lcd.print("PADDY BOT v2.5");
  lcd.setCursor(0, 1);
  lcd.print("WAITING FOR LINK");
}

void loop() {
  // Check if data is available on Serial
  if (Serial.available() > 0) {
    // Read the incoming JSON string until newline
    String input = Serial.readStringUntil('\n');
    
    // Parse JSON
    StaticJsonDocument<200> doc;
    DeserializationError error = deserializeJson(doc, input);

    if (!error) {
      // Extract values from JSON
      int paddy = doc["paddy"];
      int weed = doc["weed"];
      int sessionWeeds = doc["sessionWeeds"];
      const char* brush = doc["brush"];

      // Update LCD Display
      lcd.clear();
      
      // Line 1: Stats
      lcd.setCursor(0, 0);
      lcd.print("P:");
      lcd.print(paddy);
      lcd.print(" W:");
      lcd.print(weed);
      lcd.print(" TOT:");
      lcd.print(sessionWeeds);

      // Line 2: Brush Status
      lcd.setCursor(0, 1);
      lcd.print("BRUSH: ");
      lcd.print(brush);

      // Control physical hardware (Motor/Relay)
      if (strcmp(brush, "ON") == 0) {
        digitalWrite(BRUSH_PIN, HIGH);
      } else {
        digitalWrite(BRUSH_PIN, LOW);
      }
    }
  }
}
