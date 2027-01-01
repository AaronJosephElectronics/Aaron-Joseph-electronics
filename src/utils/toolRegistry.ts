export type ToolAudienceMode = 'both' | 'beginner' | 'student' | 'pro';

export interface ToolRegistryItem {
  id: string;
  label: string;
  sectionId: string;
  sectionName: string;
  tabId?: string;
  mode: ToolAudienceMode;
  keywords: string[];
}

export const TOOL_REGISTRY: ToolRegistryItem[] = [
  // Student Mode Labs (#student-lab)
  { id: 'stu:solver', label: 'Step-by-Step Circuit Solver', sectionId: 'student-lab', sectionName: 'Student Mode Labs', tabId: 'solver', mode: 'student', keywords: ['student', 'school', 'step', 'solver', 'ohm', 'series', 'parallel', 'energy', 'kwh'] },
  { id: 'stu:quiz', label: 'Exam Quick Quiz (School & College)', sectionId: 'student-lab', sectionName: 'Student Mode Labs', tabId: 'quiz', mode: 'student', keywords: ['student', 'quiz', 'exam', 'test', 'mcq', 'practice'] },
  { id: 'stu:school_lab', label: 'School Lab Notebook Builder', sectionId: 'student-lab', sectionName: 'Student Mode Labs', tabId: 'school_lab', mode: 'student', keywords: ['student', 'school', 'lab', 'notebook', 'print', 'report'] },
  { id: 'stu:kmap', label: 'Digital Logic & K-Map Simplifier', sectionId: 'student-lab', sectionName: 'Student Mode Labs', tabId: 'kmap', mode: 'student', keywords: ['student', 'kmap', 'karnaugh', 'boolean', 'truth table', 'minterm', 'btech', 'mtech', 'digital'] },
  { id: 'stu:opamp_rlc', label: 'Op-Amp, RC Filter & RLC Bode Plot', sectionId: 'student-lab', sectionName: 'Student Mode Labs', tabId: 'opamp_rlc', mode: 'student', keywords: ['student', 'bode', 'opamp', 'rlc', 'filter', 'resonance', 'cutoff', 'btech', 'mtech'] },
  { id: 'stu:number_bitwise', label: 'Number System, IEEE-754 & Bitwise Lab', sectionId: 'student-lab', sectionName: 'Student Mode Labs', tabId: 'number_bitwise', mode: 'student', keywords: ['student', 'binary', 'hex', 'octal', 'ieee754', 'twos complement', 'bitwise', 'register'] },
  { id: 'stu:dsp_control', label: 'DSP Nyquist Aliasing & Control Step Response', sectionId: 'student-lab', sectionName: 'Student Mode Labs', tabId: 'dsp_control', mode: 'student', keywords: ['student', 'dsp', 'nyquist', 'aliasing', 'fft', 'sampling', 'control', 'overshoot', 'damping'] },
  { id: 'stu:college_lab', label: 'College Lab Record & Viva Prep', sectionId: 'student-lab', sectionName: 'Student Mode Labs', tabId: 'college_lab', mode: 'student', keywords: ['student', 'btech', 'mtech', 'viva', 'record', 'error percentage', 'print'] },
  { id: 'stu:mcu_regs', label: 'MCU Registers, Timers & Bit-Mask Lab', sectionId: 'student-lab', sectionName: 'Student Mode Labs', tabId: 'mcu_regs', mode: 'student', keywords: ['student', 'esp32', 'stm32', '8051', 'uno', 'timer', 'baud', 'interrupt', 'bitmask'] },
  { id: 'stu:formulas', label: 'Formula Sheet & Printable Cheat Card', sectionId: 'student-lab', sectionName: 'Student Mode Labs', tabId: 'formulas', mode: 'student', keywords: ['student', 'formula', 'cheat sheet', 'print', 'exam', 'revision'] },

  // Core Serial & Hardware Hubs
  { id: 'hub:usb', label: 'USB Serial Monitor & Plotter', sectionId: 'hubs', sectionName: 'Serial Hubs', mode: 'both', keywords: ['serial', 'usb', 'uart', 'monitor', 'plotter', 'graph', 'baud'] },
  { id: 'hub:ble', label: 'Bluetooth (BLE) Serial Hub', sectionId: 'hubs', sectionName: 'Serial Hubs', mode: 'both', keywords: ['bluetooth', 'ble', 'wireless', 'esp32'] },
  { id: 'hub:wifi', label: 'Wi-Fi WebSocket / HTTP Hub', sectionId: 'hubs', sectionName: 'Serial Hubs', mode: 'both', keywords: ['wifi', 'websocket', 'http', 'lan'] },

  // Safe Pin & Auto-Wiring Builder
  { id: 'wiring:builder', label: 'Safe Pin & Auto-Wiring Builder', sectionId: 'wiring-builder', sectionName: 'Safe Pin & Wiring', mode: 'both', keywords: ['esp32', 'uno', 'pico', 'wiring', 'gpio', 'pins', 'oled', 'servo', 'sensor', 'auto', 'strapping', 'adc2'] },

  // Basic Calculators (#calculators)
  { id: 'calc:voltage', label: 'Voltage Calculator (V = I × R)', sectionId: 'calculators', sectionName: 'Calculators', tabId: 'voltage', mode: 'both', keywords: ['volt', 'voltage', 'ohm'] },
  { id: 'calc:current', label: 'Current Calculator (I = V / R)', sectionId: 'calculators', sectionName: 'Calculators', tabId: 'current', mode: 'both', keywords: ['amp', 'current', 'ma'] },
  { id: 'calc:ohms', label: 'Ohm Finder (Ω) + Kit Resistor Snap', sectionId: 'calculators', sectionName: 'Calculators', tabId: 'ohms', mode: 'both', keywords: ['ohm', 'resistance', 'resistor', 'e12', 'e24'] },
  { id: 'calc:watts', label: 'Watt / Power Calculator', sectionId: 'calculators', sectionName: 'Calculators', tabId: 'watts', mode: 'both', keywords: ['watt', 'power', 'heat'] },
  { id: 'calc:converter', label: 'SI & Electronics Unit Converter', sectionId: 'calculators', sectionName: 'Calculators', tabId: 'converter', mode: 'pro', keywords: ['unit', 'convert', 'mv', 'uf', 'pf', 'nf', 'khz', 'mhz'] },
  { id: 'calc:timer555', label: '555 Timer Astable & Monostable', sectionId: 'calculators', sectionName: 'Calculators', tabId: 'timer555', mode: 'pro', keywords: ['555', 'timer', 'astable', 'duty', 'frequency'] },
  { id: 'calc:divider', label: 'Voltage Divider Calculator', sectionId: 'calculators', sectionName: 'Calculators', tabId: 'divider', mode: 'pro', keywords: ['divider', 'vout', 'r1', 'r2', 'level shift'] },
  { id: 'calc:lc', label: 'LC Resonance Calculator', sectionId: 'calculators', sectionName: 'Calculators', tabId: 'lc', mode: 'pro', keywords: ['lc', 'inductor', 'resonance', 'tank'] },
  { id: 'calc:rc_led', label: 'LED Resistor & RC Time Constant', sectionId: 'calculators', sectionName: 'Calculators', tabId: 'rc_led', mode: 'both', keywords: ['led', 'resistor', 'rc', 'time constant'] },

  // Part Finders (#part-finders)
  { id: 'part:resistor', label: '4/5-Band Resistor Color Decoder', sectionId: 'part-finders', sectionName: 'Part Finders', tabId: 'resistor', mode: 'both', keywords: ['resistor', 'color', 'bands', 'decoder'] },
  { id: 'part:smd', label: 'SMD Resistor & EIA-96 Decoder', sectionId: 'part-finders', sectionName: 'Part Finders', tabId: 'smd_resistor', mode: 'both', keywords: ['smd', 'eia96', '103', '104', 'resistor', 'code'] },
  { id: 'part:cap', label: 'Capacitor Code & Ceramic Decoder', sectionId: 'part-finders', sectionName: 'Part Finders', tabId: 'capacitor', mode: 'both', keywords: ['capacitor', '104', 'code', 'pf', 'nf', 'uf'] },
  { id: 'part:ic', label: 'IC, Transistor, Regulator & Diode Lookup', sectionId: 'part-finders', sectionName: 'Part Finders', tabId: 'ics', mode: 'both', keywords: ['lm7805', 'ams1117', '2n2222', 'irlz44n', '1n4007', 'mosfet', 'transistor'] },
  { id: 'part:i2c', label: 'I²C Address Scanner Reference', sectionId: 'part-finders', sectionName: 'Part Finders', tabId: 'i2c', mode: 'both', keywords: ['i2c', '0x3c', '0x76', '0x68', 'address', 'oled', 'bme280'] },

  // Board Pinouts (#pinouts)
  { id: 'pinout:esp32', label: 'ESP32 DevKit V1 Pinout', sectionId: 'pinouts', sectionName: 'Board Pinouts', mode: 'both', keywords: ['esp32', 'pinout', 'gpio', 'devkit', 'strapping'] },
  { id: 'pinout:uno', label: 'Arduino Uno / Nano / Pico Pinouts', sectionId: 'pinouts', sectionName: 'Board Pinouts', mode: 'both', keywords: ['arduino', 'uno', 'nano', 'pico', 'rp2040', 'esp32-s3'] },

  // Bench Tools (#bench-tools)
  { id: 'bench:ohm', label: "Bench Ohm's Law & E24 Resistor", sectionId: 'bench-tools', sectionName: 'Ohm, LED & Power', tabId: 'ohm', mode: 'both', keywords: ['ohm', 'bench', 'e24'] },
  { id: 'bench:led', label: 'Bench LED Series / Parallel Helper', sectionId: 'bench-tools', sectionName: 'Ohm, LED & Power', tabId: 'led', mode: 'both', keywords: ['led', 'series', 'parallel'] },
  { id: 'bench:wire', label: 'Wire Gauge (AWG) & Fuse Sizer', sectionId: 'bench-tools', sectionName: 'Ohm, LED & Power', tabId: 'wire', mode: 'both', keywords: ['awg', 'wire', 'fuse', 'voltage drop'] },
  { id: 'bench:battery', label: 'Battery Runtime Estimator', sectionId: 'bench-tools', sectionName: 'Ohm, LED & Power', tabId: 'battery', mode: 'both', keywords: ['battery', 'mah', 'runtime', 'hours'] },
  { id: 'bench:faults', label: 'Hardware Fault Troubleshooter', sectionId: 'bench-tools', sectionName: 'Ohm, LED & Power', tabId: 'faults', mode: 'both', keywords: ['debug', 'brownout', 'upload', 'flicker', 'fault'] },
  { id: 'bench:bom', label: 'Project BOM & Cost Sheet (CSV)', sectionId: 'bench-tools', sectionName: 'Ohm, LED & Power', tabId: 'bom', mode: 'both', keywords: ['bom', 'parts list', 'csv', 'cost'] },

  // Beginner Guides (#beginner-guide)
  { id: 'guide:builds', label: 'First 30-Minute Starter Builds', sectionId: 'beginner-guide', sectionName: 'Beginner Guides', tabId: 'builds', mode: 'beginner', keywords: ['starter', 'blink', 'first', 'tutorial'] },
  { id: 'guide:errors', label: 'Arduino / ESP32 Error Fixer', sectionId: 'beginner-guide', sectionName: 'Beginner Guides', tabId: 'errors', mode: 'beginner', keywords: ['error', 'compile', 'upload', 'com port'] },
  { id: 'guide:multimeter', label: 'Visual Multimeter Guide', sectionId: 'beginner-guide', sectionName: 'Beginner Guides', tabId: 'multimeter', mode: 'beginner', keywords: ['multimeter', 'probe', 'continuity', 'dmm'] },
  { id: 'guide:safety', label: 'Beginner Bench Safety Rules', sectionId: 'beginner-guide', sectionName: 'Beginner Guides', tabId: 'safety', mode: 'beginner', keywords: ['safety', 'short', 'polarity'] },

  // Section 3: Beginner LEDs, Audio & Motors (#leds-motors-tools)
  { id: 'media:ledgrid', label: 'LED Row Helper (Beginner)', sectionId: 'leds-motors-tools', sectionName: 'LEDs, Audio & Motors', tabId: 'ledgrid', mode: 'beginner', keywords: ['led', 'row', 'resistor'] },
  { id: 'media:rgb', label: 'RGB Color Picker → Arduino Code', sectionId: 'leds-motors-tools', sectionName: 'LEDs, Audio & Motors', tabId: 'rgb', mode: 'beginner', keywords: ['rgb', 'color', 'analogwrite', 'pwm'] },
  { id: 'media:speaker', label: 'Speaker Ohms Series/Parallel', sectionId: 'leds-motors-tools', sectionName: 'LEDs, Audio & Motors', tabId: 'speaker', mode: 'beginner', keywords: ['speaker', '8 ohm', '4 ohm', 'audio'] },
  { id: 'media:buzzer', label: 'Buzzer Piano & tone() Generator', sectionId: 'leds-motors-tools', sectionName: 'LEDs, Audio & Motors', tabId: 'buzzer', mode: 'beginner', keywords: ['buzzer', 'piano', 'tone', 'music', 'notes'] },
  { id: 'media:db', label: 'Volume (dB) Helper', sectionId: 'leds-motors-tools', sectionName: 'LEDs, Audio & Motors', tabId: 'db', mode: 'beginner', keywords: ['db', 'loudness', 'volume'] },
  { id: 'media:stepper', label: 'Stepper Speed & Delay µs', sectionId: 'leds-motors-tools', sectionName: 'LEDs, Audio & Motors', tabId: 'stepper', mode: 'beginner', keywords: ['stepper', 'nema17', 'rpm', 'microstep'] },
  { id: 'media:servo', label: 'Servo Angle Arm (0°–180°)', sectionId: 'leds-motors-tools', sectionName: 'LEDs, Audio & Motors', tabId: 'servo', mode: 'beginner', keywords: ['servo', 'sg90', 'angle', 'pulse'] },
  { id: 'media:gear', label: 'DC Motor Gears & Wheel Speed', sectionId: 'leds-motors-tools', sectionName: 'LEDs, Audio & Motors', tabId: 'gear', mode: 'beginner', keywords: ['dc motor', 'gear', 'wheel', 'torque', 'robot'] },
  { id: 'media:switch', label: 'Relay / Transistor Switch Picker', sectionId: 'leds-motors-tools', sectionName: 'LEDs, Audio & Motors', tabId: 'switch', mode: 'beginner', keywords: ['relay', 'transistor', 'mosfet', 'flyback'] },
  { id: 'media:heater', label: 'Heater Wire Ohms & Amps', sectionId: 'leds-motors-tools', sectionName: 'LEDs, Audio & Motors', tabId: 'heater', mode: 'beginner', keywords: ['heater', 'nichrome', 'coil', 'watts'] },

  // Pro Engineering Lab (#pro-tools)
  { id: 'pro:e24', label: 'E24 Series / Parallel Resistor Solver', sectionId: 'pro-tools', sectionName: 'Pro Engineering Lab', tabId: 'series', mode: 'pro', keywords: ['e24', 'series', 'parallel', 'exact'] },
  { id: 'pro:thermal', label: 'MOSFET & LDO Thermal Heatsink Math', sectionId: 'pro-tools', sectionName: 'Pro Engineering Lab', tabId: 'thermal', mode: 'pro', keywords: ['thermal', 'heatsink', 'junction', 'temp', 'ldo'] },
  { id: 'pro:crc', label: 'CRC-8 / CRC-16 / Checksum Lab', sectionId: 'pro-tools', sectionName: 'Pro Engineering Lab', tabId: 'protocol', mode: 'pro', keywords: ['crc', 'crc16', 'modbus', 'checksum', 'hex'] },
  { id: 'pro:bus_adc', label: 'I²C Pull-Up & ADC Resolution', sectionId: 'pro-tools', sectionName: 'Pro Engineering Lab', tabId: 'bus_adc', mode: 'pro', keywords: ['i2c', 'pullup', 'risetime', '400khz', 'adc', '12-bit'] },
  { id: 'pro:memory', label: 'ESP32 / MCU Flash & RAM Estimator', sectionId: 'pro-tools', sectionName: 'Pro Engineering Lab', tabId: 'memory', mode: 'pro', keywords: ['flash', 'sram', 'psram', 'memory', 'buffer'] },
  { id: 'pro:opamp', label: 'Op-Amp Gain & Comparator', sectionId: 'pro-tools', sectionName: 'Pro Engineering Lab', tabId: 'opamp', mode: 'pro', keywords: ['opamp', 'gain', 'inverting', 'non-inverting'] },

  // Pro Section 1: Power & Charging (#power-tools)
  { id: 'power:solar', label: 'Solar Panel + Battery Sizing', sectionId: 'power-tools', sectionName: 'Power & Charging', tabId: 'solar', mode: 'pro', keywords: ['solar', 'mppt', 'panel', 'sun'] },
  { id: 'power:lipo', label: 'LiPo / Li-Ion C-Rate & Charge Time', sectionId: 'power-tools', sectionName: 'Power & Charging', tabId: 'lipo', mode: 'pro', keywords: ['lipo', 'charge', 'c-rate', 'tp4056'] },
  { id: 'power:lm317', label: 'LM317 Adjustable Regulator + E24', sectionId: 'power-tools', sectionName: 'Power & Charging', tabId: 'regulator', mode: 'pro', keywords: ['lm317', 'vref', 'regulator', '1.25v'] },
  { id: 'power:buck', label: 'Buck / Boost Inductor & Ripple', sectionId: 'power-tools', sectionName: 'Power & Charging', tabId: 'buckboost', mode: 'pro', keywords: ['buck', 'boost', 'smps', 'inductor', 'ripple'] },
  { id: 'power:zener', label: 'Zener Diode Shunt Regulator', sectionId: 'power-tools', sectionName: 'Power & Charging', tabId: 'zener', mode: 'pro', keywords: ['zener', 'clamp', 'shunt'] },
  { id: 'power:shunt', label: 'Current Sense Shunt Resistor', sectionId: 'power-tools', sectionName: 'Power & Charging', tabId: 'shunt', mode: 'pro', keywords: ['shunt', 'ina219', 'current sense'] },
  { id: 'power:rectifier', label: 'Bridge Rectifier & Transformer', sectionId: 'power-tools', sectionName: 'Power & Charging', tabId: 'rectifier', mode: 'pro', keywords: ['rectifier', 'ac', 'dc', 'diode'] },
  { id: 'power:ripple', label: 'PSU Smoothing Capacitor & Ripple', sectionId: 'power-tools', sectionName: 'Power & Charging', tabId: 'ripple', mode: 'pro', keywords: ['ripple', 'capacitor', 'smoothing'] },
  { id: 'power:usbdrop', label: 'USB Cable Voltage Drop & Resistance', sectionId: 'power-tools', sectionName: 'Power & Charging', tabId: 'usbdrop', mode: 'pro', keywords: ['usb', 'cable', 'voltage drop'] },
  { id: 'power:energy', label: 'Battery mAh ↔ Wh ↔ Joules', sectionId: 'power-tools', sectionName: 'Power & Charging', tabId: 'energy', mode: 'pro', keywords: ['mah', 'wh', 'joule', 'energy'] },

  // Pro Section 2: Passives & Timing (#passives-tools)
  { id: 'passives:rcrlc', label: 'RC / RLC Filter & Resonance', sectionId: 'passives-tools', sectionName: 'Passives & Timing', tabId: 'rcrlc', mode: 'pro', keywords: ['rc', 'rlc', 'filter', 'cutoff', '-3db', 'q factor'] },
  { id: 'passives:capcharge', label: 'RC Charge / Discharge Curve', sectionId: 'passives-tools', sectionName: 'Passives & Timing', tabId: 'capcharge', mode: 'pro', keywords: ['tau', 'charge', 'discharge', 'rc'] },
  { id: 'passives:snubber', label: 'RC Snubber for Relays & Triacs', sectionId: 'passives-tools', sectionName: 'Passives & Timing', tabId: 'snubber', mode: 'pro', keywords: ['snubber', 'relay', 'spark', 'triac'] },
  { id: 'passives:wheatstone', label: 'Wheatstone Bridge Solver', sectionId: 'passives-tools', sectionName: 'Passives & Timing', tabId: 'wheatstone', mode: 'pro', keywords: ['wheatstone', 'bridge', 'strain gauge'] },
  { id: 'passives:debounce', label: 'Switch RC Debounce Calculator', sectionId: 'passives-tools', sectionName: 'Passives & Timing', tabId: 'debounce', mode: 'pro', keywords: ['debounce', 'switch', 'schmitt'] },
  { id: 'passives:crystal', label: 'Crystal Load Capacitors (CL1 / CL2)', sectionId: 'passives-tools', sectionName: 'Passives & Timing', tabId: 'crystal', mode: 'pro', keywords: ['crystal', 'oscillator', 'pf', '16mhz', '32khz'] },
  { id: 'passives:ntc', label: 'NTC Thermistor Beta Temp Curve', sectionId: 'passives-tools', sectionName: 'Passives & Timing', tabId: 'ntc', mode: 'pro', keywords: ['thermistor', 'ntc', 'beta', 'temperature'] },
  { id: 'passives:ldr', label: 'LDR Lux Divider & Threshold', sectionId: 'passives-tools', sectionName: 'Passives & Timing', tabId: 'ldr', mode: 'pro', keywords: ['ldr', 'lux', 'photoresistor', 'light'] },
  { id: 'passives:aircoil', label: 'Air-Core Coil Inductance (Wheeler)', sectionId: 'passives-tools', sectionName: 'Passives & Timing', tabId: 'aircoil', mode: 'pro', keywords: ['coil', 'inductor', 'turns', 'wheeler'] },
  { id: 'passives:reactance', label: 'Capacitive & Inductive Reactance (Xc / XL)', sectionId: 'passives-tools', sectionName: 'Passives & Timing', tabId: 'reactance', mode: 'pro', keywords: ['reactance', 'xc', 'xl', 'impedance'] },

  // Pro Section 4: MCU & Firmware (#firmware-tools)
  { id: 'fw:pwm', label: 'ESP32 LEDC PWM Resolution & Freq', sectionId: 'firmware-tools', sectionName: 'MCU & Firmware', tabId: 'ledc', mode: 'pro', keywords: ['esp32', 'ledc', 'pwm', '80mhz', 'bits'] },
  { id: 'fw:sleep', label: 'Deep Sleep Battery Life Planner', sectionId: 'firmware-tools', sectionName: 'MCU & Firmware', tabId: 'deepsleep', mode: 'pro', keywords: ['deep sleep', 'esp32', 'ua', 'battery life'] },
  { id: 'fw:espboot', label: 'ESP32 GPIO Boot & Strapping Matrix', sectionId: 'firmware-tools', sectionName: 'MCU & Firmware', tabId: 'pintrap', mode: 'pro', keywords: ['esp32', 'strapping', 'gpio0', 'gpio12', 'adc2'] },
  { id: 'fw:arduinomap', label: 'Arduino map() & constrain() Generator', sectionId: 'firmware-tools', sectionName: 'MCU & Firmware', tabId: 'arduinomap', mode: 'pro', keywords: ['map', 'constrain', 'arduino', 'c++'] },
  { id: 'fw:oled', label: 'OLED 128×64 Bitmap C-Array Drawer', sectionId: 'firmware-tools', sectionName: 'MCU & Firmware', tabId: 'oledbmp', mode: 'pro', keywords: ['oled', 'ssd1306', 'bitmap', 'xbm', 'u8g2', 'sprite'] },
  { id: 'fw:adc', label: '2-Point Sensor Calibration → C++', sectionId: 'firmware-tools', sectionName: 'MCU & Firmware', tabId: 'linearize', mode: 'pro', keywords: ['calibration', 'slope', 'offset', 'sensor'] },
  { id: 'fw:uart', label: 'UART Packet Frame & Baud Error', sectionId: 'firmware-tools', sectionName: 'MCU & Firmware', tabId: 'uart', mode: 'pro', keywords: ['uart', 'baud', '115200', '9600', 'frame'] },
  { id: 'fw:spi', label: 'SPI / I²C Clock & Bus Timing', sectionId: 'firmware-tools', sectionName: 'MCU & Firmware', tabId: 'spi', mode: 'pro', keywords: ['spi', 'i2c', 'mhz', 'clock'] },
  { id: 'fw:canrs485', label: 'CAN Bus & RS-485 Termination', sectionId: 'firmware-tools', sectionName: 'MCU & Firmware', tabId: 'canrs485', mode: 'pro', keywords: ['can', 'rs485', '120 ohm', 'termination'] },
  { id: 'fw:ieee', label: 'IEEE-754 Float32 ↔ Hex Bytes', sectionId: 'firmware-tools', sectionName: 'MCU & Firmware', tabId: 'ieee754', mode: 'pro', keywords: ['ieee754', 'float', 'endian', 'modbus'] },
  { id: 'fw:ascii', label: 'ASCII / Hex / Binary / Octal Table', sectionId: 'firmware-tools', sectionName: 'MCU & Firmware', tabId: 'ascii', mode: 'pro', keywords: ['ascii', 'hex', 'binary', 'char'] },
  { id: 'fw:millis', label: 'Non-Blocking millis() Timer Code', sectionId: 'firmware-tools', sectionName: 'MCU & Firmware', tabId: 'millis', mode: 'pro', keywords: ['millis', 'timer', 'non-blocking'] },

  // Pro Section 5: RF, Antennas & PCB (#rf-pcb-tools)
  { id: 'rf:trace', label: 'IPC-2221 PCB Trace Width & Amps', sectionId: 'rf-pcb-tools', sectionName: 'RF, Antennas & PCB', tabId: 'pcbtrace', mode: 'pro', keywords: ['pcb', 'trace', 'ipc2221', 'mils', 'mm', 'copper'] },
  { id: 'rf:via', label: 'PCB Via Current & Parallel Array', sectionId: 'rf-pcb-tools', sectionName: 'RF, Antennas & PCB', tabId: 'viacurr', mode: 'pro', keywords: ['via', 'drill', 'current'] },
  { id: 'rf:microstrip', label: '50Ω Microstrip Impedance (FR-4)', sectionId: 'rf-pcb-tools', sectionName: 'RF, Antennas & PCB', tabId: 'impedance', mode: 'pro', keywords: ['50 ohm', 'microstrip', 'fr4', 'impedance'] },
  { id: 'rf:antenna', label: 'λ/4 Whip & Dipole Antenna Length', sectionId: 'rf-pcb-tools', sectionName: 'RF, Antennas & PCB', tabId: 'antenna', mode: 'pro', keywords: ['antenna', '2.4ghz', '433mhz', '868mhz', '915mhz', 'lora'] },
  { id: 'rf:link', label: 'RF Link Budget & Free-Space Loss', sectionId: 'rf-pcb-tools', sectionName: 'RF, Antennas & PCB', tabId: 'linkbudget', mode: 'pro', keywords: ['fspl', 'rssi', 'lora', 'range', 'dbm'] },
  { id: 'rf:dbm', label: 'dBm ↔ mW ↔ RF Volts Converter', sectionId: 'rf-pcb-tools', sectionName: 'RF, Antennas & PCB', tabId: 'dbmmw', mode: 'pro', keywords: ['dbm', 'mw', 'vpp', 'rf'] },
  { id: 'rf:vswr', label: 'VSWR, Return Loss & Reflected %', sectionId: 'rf-pcb-tools', sectionName: 'RF, Antennas & PCB', tabId: 'swr', mode: 'pro', keywords: ['vswr', 'swr', 'return loss', 'antenna'] },
  { id: 'rf:filter', label: 'RF 50Ω LC Low-Pass Filter', sectionId: 'rf-pcb-tools', sectionName: 'RF, Antennas & PCB', tabId: 'lcfilter', mode: 'pro', keywords: ['rf', 'lc', 'lowpass', 'harmonic'] },

  // Section 6: Interactive Bench (#interactive-bench)
  { id: 'ib:tone', label: 'Live Audio Signal / Tone Generator', sectionId: 'interactive-bench', sectionName: 'Interactive Bench', tabId: 'tone', mode: 'both', keywords: ['signal generator', 'sine', 'square', 'triangle', 'hz', 'audio'] },
  { id: 'ib:pwmscope', label: 'PWM Waveform Scope & Vrms', sectionId: 'interactive-bench', sectionName: 'Interactive Bench', tabId: 'pwmscope', mode: 'both', keywords: ['pwm', 'scope', 'duty cycle', 'vavg'] },
  { id: 'ib:logictiming', label: '2-Channel SPI / Logic Timing', sectionId: 'interactive-bench', sectionName: 'Interactive Bench', tabId: 'logictiming', mode: 'both', keywords: ['spi', 'logic analyzer', 'msb', 'lsb', 'bits'] },
  { id: 'ib:reflow', label: 'Soldering & Hot-Air Reflow Timer', sectionId: 'interactive-bench', sectionName: 'Interactive Bench', tabId: 'reflow', mode: 'both', keywords: ['reflow', 'sac305', 'solder', 'hot air', 'timer'] },
  { id: 'ib:wiremap', label: 'Connector Wire Harness Pin Mapper', sectionId: 'interactive-bench', sectionName: 'Interactive Bench', tabId: 'wiremap', mode: 'both', keywords: ['connector', 'harness', 'pinout', 'wire colors'] },
  { id: 'ib:probecheck', label: 'Oscilloscope 1×/10× Probe Scaler', sectionId: 'interactive-bench', sectionName: 'Interactive Bench', tabId: 'probecheck', mode: 'both', keywords: ['oscilloscope', 'probe', '10x', 'vpp', 'rms'] },
  { id: 'ib:binstock', label: 'Offline Bench Parts Stock Counter', sectionId: 'interactive-bench', sectionName: 'Interactive Bench', tabId: 'binstock', mode: 'both', keywords: ['inventory', 'stock', 'parts', 'drawer'] },
  { id: 'ib:stopwatch', label: 'Millisecond Bench Lap Stopwatch', sectionId: 'interactive-bench', sectionName: 'Interactive Bench', tabId: 'stopwatch', mode: 'both', keywords: ['stopwatch', 'lap', 'timer', 'ms'] },
  { id: 'ib:capcode', label: 'Capacitor 3-Digit & Voltage Decoder', sectionId: 'interactive-bench', sectionName: 'Interactive Bench', tabId: 'capcode', mode: 'both', keywords: ['104', '473', '102', 'capacitor', 'pf', 'nf'] },
  { id: 'ib:railcheck', label: '5V USB & Rail Load Budget Check', sectionId: 'interactive-bench', sectionName: 'Interactive Bench', tabId: 'railcheck', mode: 'both', keywords: ['usb', '500ma', 'rail', 'load', 'budget'] },

  // Section 7: Beginner Wiring & Setup Helpers (#beginner-helpers)
  { id: 'bh:breadboard', label: 'Interactive Breadboard Map', sectionId: 'beginner-helpers', sectionName: 'Wiring & Setup Helpers', tabId: 'breadboard', mode: 'beginner', keywords: ['breadboard', 'rails', 'holes', 'wiring'] },
  { id: 'bh:buttonwiring', label: 'Button INPUT_PULLUP Simulator', sectionId: 'beginner-helpers', sectionName: 'Wiring & Setup Helpers', tabId: 'buttonwiring', mode: 'beginner', keywords: ['button', 'pullup', 'pulldown', 'switch'] },
  { id: 'bh:polarity', label: 'LED, Capacitor & Diode Polarity Guide', sectionId: 'beginner-helpers', sectionName: 'Wiring & Setup Helpers', tabId: 'polarity', mode: 'beginner', keywords: ['polarity', 'anode', 'cathode', 'plus', 'minus'] },
  { id: 'bh:knobmap', label: 'Potentiometer & Arduino map() Builder', sectionId: 'beginner-helpers', sectionName: 'Wiring & Setup Helpers', tabId: 'knobmap', mode: 'beginner', keywords: ['potentiometer', 'knob', 'analogread', 'map'] },
  { id: 'bh:logiccheck', label: '3.3V vs 5V Logic Safety Checker', sectionId: 'beginner-helpers', sectionName: 'Wiring & Setup Helpers', tabId: 'logiccheck', mode: 'beginner', keywords: ['3.3v', '5v', 'level shifter', 'safe'] },
  { id: 'bh:batterypick', label: '9V vs AA / USB / Li-Ion Picker', sectionId: 'beginner-helpers', sectionName: 'Wiring & Setup Helpers', tabId: 'batterypick', mode: 'beginner', keywords: ['9v', 'aa', 'battery', 'usb bank'] },
  { id: 'bh:soldertip', label: 'Soldering Iron Temp & Tip Guide', sectionId: 'beginner-helpers', sectionName: 'Wiring & Setup Helpers', tabId: 'soldertip', mode: 'beginner', keywords: ['solder', 'iron', 'temperature', 'chisel'] },
  { id: 'bh:sensorpick', label: 'Which Sensor Should I Use?', sectionId: 'beginner-helpers', sectionName: 'Wiring & Setup Helpers', tabId: 'sensorpick', mode: 'beginner', keywords: ['sensor', 'hcsr04', 'dht22', 'pir', 'bme280'] },
  { id: 'bh:wirepick', label: 'Dupont Jumper Wire Thickness Check', sectionId: 'beginner-helpers', sectionName: 'Wiring & Setup Helpers', tabId: 'wirepick', mode: 'beginner', keywords: ['dupont', 'wire', 'amps', 'awg'] },
  { id: 'bh:smoketest', label: 'First Power-On Smoke Test Checklist', sectionId: 'beginner-helpers', sectionName: 'Wiring & Setup Helpers', tabId: 'smoketest', mode: 'beginner', keywords: ['smoke test', 'checklist', 'first power'] },

  // Code, Upload & Standalone Apps
  { id: 'extra:codes', label: 'Example Arduino & ESP32 Sketches', sectionId: 'codes', sectionName: 'Example Codes', mode: 'both', keywords: ['sketch', 'code', 'blink', 'wifi', 'ble'] },
  { id: 'extra:uploader', label: 'Arduino IDE Verify & Upload (USB)', sectionId: 'uploader', sectionName: 'Upload Your Code', tabId: 'ide', mode: 'both', keywords: ['upload', 'arduino ide', 'arduinodroid', 'verify', 'sketch', 'ino'] },
  { id: 'extra:mpython', label: 'MicroPython Studio (main.py / boot.py)', sectionId: 'uploader', sectionName: 'Upload Your Code · More', tabId: 'converter', mode: 'pro', keywords: ['micropython', 'main.py', 'boot.py', 'repl', 'tft', 'converter'] },
  { id: 'extra:flasher', label: 'ESP32 .bin Firmware Flasher (esptool)', sectionId: 'uploader', sectionName: 'Upload Your Code · More', tabId: 'flasher', mode: 'pro', keywords: ['flash', 'bin', 'esptool', '0x1000', 'bootloader', 'partitions'] },
  { id: 'extra:idelinks', label: 'External Compilers & Setup Guides', sectionId: 'uploader', sectionName: 'Upload Your Code · More', tabId: 'links', mode: 'pro', keywords: ['arduinodroid', 'wokwi', 'arduino cloud', 'download micropython'] },
  { id: 'extra:weather', label: 'Live ESP32 Weather Station', sectionId: 'weather-station', sectionName: 'Weather Station', mode: 'both', keywords: ['weather', 'temp', 'humidity', 'forecast'] },
  { id: 'extra:apps', label: 'St. Joseph ESP, LED & St. Joseph Code', sectionId: 'apps', sectionName: 'Standalone Apps', mode: 'both', keywords: ['st joseph', 'esp', 'led', 'code', 'ide', 'pwa', 'no ads'] },
];

export const DEFAULT_FAVORITE_TOOL_IDS: string[] = [
  'wiring:builder',
  'calc:ohms',
  'pinout:esp32',
  'hub:usb',
];
