export type RainState = 'dry' | 'light' | 'heavy';
export type WeatherPresetId = 'clear' | 'heat' | 'storm' | 'frost';

export interface WeatherReadings {
  tempC: number;
  humidityPct: number;
  pressureHpa: number;
  windKmh: number;
  rain: RainState;
  lightLux: number;
}

export interface WeatherSensorModule {
  id: string;
  name: string;
  interfaceType: string;
  pins: string;
  imageUrl: string;
  purpose: string;
}

export interface WeatherPreset {
  id: WeatherPresetId;
  label: string;
  readings: WeatherReadings;
}

export const WEATHER_MODULES: WeatherSensorModule[] = [
  {
    id: 'bme280',
    name: 'BME280 Environmental Sensor',
    interfaceType: 'I2C (3.3V · Addr 0x76)',
    pins: 'SDA GPIO 21 · SCL GPIO 22',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/01/SparkFun_Atmospheric_Sensor_Breakout_-_BME280_13676.jpg',
    purpose: 'Measures temperature, humidity, and barometric pressure to spot incoming storms.',
  },
  {
    id: 'dht22',
    name: 'DHT22 / AM2302 Probe',
    interfaceType: '1-Wire Digital (3.3V–5V)',
    pins: 'DATA GPIO 4 (+ 10kΩ pull-up)',
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/61/AM2302_%28DHT22%29_digital_temperature_and_humidity_sensor_module.jpg/960px-AM2302_%28DHT22%29_digital_temperature_and_humidity_sensor_module.jpg',
    purpose: 'Optional outdoor-shielded probe for redundant shaded air temperature & humidity.',
  },
  {
    id: 'oled',
    name: 'SSD1306 0.96" OLED Display',
    interfaceType: 'I2C (3.3V · Addr 0x3C)',
    pins: 'Shares SDA GPIO 21 · SCL GPIO 22',
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/14/OLED_display.jpg/960px-OLED_display.jpg',
    purpose: 'Crisp monochrome 128×64 status screen showing live local readings right on the box.',
  },
  {
    id: 'anemometer',
    name: 'Cup Anemometer (Wind)',
    interfaceType: 'Hall / Reed Pulse',
    pins: 'PULSE GPIO 14 (Input Pull-up)',
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Anemometer.jpg/960px-Anemometer.jpg',
    purpose: 'Counts shaft rotations per second over interrupt pin to calculate wind speed.',
  },
];

export const WEATHER_PRESETS: WeatherPreset[] = [
  {
    id: 'clear',
    label: 'Clear Morning',
    readings: {
      tempC: 22.4,
      humidityPct: 54,
      pressureHpa: 1016,
      windKmh: 9,
      rain: 'dry',
      lightLux: 42000,
    },
  },
  {
    id: 'heat',
    label: 'Sunny Heat',
    readings: {
      tempC: 35.2,
      humidityPct: 36,
      pressureHpa: 1009,
      windKmh: 14,
      rain: 'dry',
      lightLux: 84000,
    },
  },
  {
    id: 'storm',
    label: 'Rainstorm',
    readings: {
      tempC: 17.6,
      humidityPct: 92,
      pressureHpa: 996,
      windKmh: 44,
      rain: 'heavy',
      lightLux: 4200,
    },
  },
  {
    id: 'frost',
    label: 'Cold Dawn',
    readings: {
      tempC: 1.8,
      humidityPct: 83,
      pressureHpa: 1023,
      windKmh: 6,
      rain: 'light',
      lightLux: 6500,
    },
  },
];

export const WEATHER_WIRING_ROWS = [
  { module: 'BME280 Sensor', pin: 'VCC / GND / SDA / SCL', esp32: '3V3 / GND / GPIO 21 / GPIO 22', note: 'Main temperature, humidity & hPa pressure' },
  { module: 'SSD1306 OLED', pin: 'VCC / GND / SDA / SCL', esp32: '3V3 / GND / GPIO 21 / GPIO 22', note: 'Shares the same I2C bus on 0x3C' },
  { module: 'DHT22 Backup', pin: 'VCC / DATA / GND', esp32: '3V3 / GPIO 4 / GND', note: 'Use 10kΩ resistor from DATA to 3V3' },
  { module: 'Wind Anemometer', pin: 'SIG / GND', esp32: 'GPIO 14 / GND', note: 'Triggers falling-edge pulse interrupt' },
  { module: 'Rain Plate Sensor', pin: 'AO / VCC / GND', esp32: 'GPIO 34 / 3V3 / GND', note: 'Read via 12-bit ADC (wet < 1800)' },
];

export const WEATHER_ARDUINO_SKETCH = `#include <Wire.h>
#include <Adafruit_BME280.h>
#include <Adafruit_SSD1306.h>

Adafruit_BME280 bme;
Adafruit_SSD1306 display(128, 64, &Wire, -1);

const int RAIN_ADC_PIN = 34;
const int WIND_PIN = 14;
volatile unsigned long windPulses = 0;

void IRAM_ATTR onWindPulse() { windPulses++; }

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
  bme.begin(0x76);
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  pinMode(WIND_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(WIND_PIN), onWindPulse, FALLING);
}

void loop() {
  float tempC = bme.readTemperature();
  float hum = bme.readHumidity();
  float hpa = bme.readPressure() / 100.0F;
  int rainAdc = analogRead(RAIN_ADC_PIN);
  const char* rainState = rainAdc < 1400 ? "heavy" : (rainAdc < 2600 ? "light" : "dry");

  unsigned long pulses = windPulses;
  windPulses = 0;
  float windKmh = pulses * 2.4;

  // Send JSON packet to Aaron Joseph Electronics Serial Hub
  Serial.printf("{\\"temp\\":%.1f,\\"hum\\":%.0f,\\"hpa\\":%.0f,\\"wind\\":%.1f,\\"rain\\":\\"%s\\"}\\n",
                tempC, hum, hpa, windKmh, rainState);

  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 0);
  display.printf("ST JOSEPH WEATHER\\nT: %.1f C  H: %.0f%%\\nP: %.0f hPa\\nWind: %.1f km/h (%s)",
                 tempC, hum, hpa, windKmh, rainState);
  display.display();

  delay(2000);
}`;

export function cToF(tempC: number): number {
  return +(tempC * 1.8 + 32).toFixed(1);
}

export function calcDewPointC(tempC: number, humidityPct: number): number {
  const rh = Math.max(5, Math.min(100, humidityPct));
  const a = 17.27;
  const b = 237.7;
  const alpha = (a * tempC) / (b + tempC) + Math.log(rh / 100);
  return +((b * alpha) / (a - alpha)).toFixed(1);
}

export function describeForecast(r: WeatherReadings): {
  status: string;
  tone: 'ok' | 'warn' | 'alert';
  advice: string;
} {
  if (r.rain === 'heavy' || r.pressureHpa <= 1000 || r.windKmh >= 38) {
    return {
      status: 'Storm Alert',
      tone: 'alert',
      advice: 'Falling pressure and high wind/rain detected—bring outdoor sensors or LiPo packs under cover.',
    };
  }
  if (r.tempC <= 3) {
    return {
      status: 'Frost Risk',
      tone: 'warn',
      advice: 'Near-freezing air temperature—check battery voltage sag outdoors.',
    };
  }
  if (r.tempC >= 33) {
    return {
      status: 'High Heat',
      tone: 'warn',
      advice: 'Use a ventilated white Stevenson shield so sunlight does not bias BME280 readings.',
    };
  }
  if (r.rain === 'light') {
    return {
      status: 'Light Rain',
      tone: 'warn',
      advice: 'Rain plate wet; conformal-coat solder joints on exposed boards.',
    };
  }
  return {
    status: 'Nominal Clear',
    tone: 'ok',
    advice: 'Steady barometric pressure and healthy sensor telemetry.',
  };
}
