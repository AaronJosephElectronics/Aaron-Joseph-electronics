import type { LedColorName } from './circuitSimulator';

export type AnalogCategory =
  | 'all'
  | 'sources'
  | 'resistors'
  | 'reactive'
  | 'diodes_leds'
  | 'transistors'
  | 'switches_prot'
  | 'modules_loads';

export interface AnalogCatalogItem {
  type: string;
  name: string;
  category: Exclude<AnalogCategory, 'all'>;
  shortSpec: string;
  prefix: string;
  ledColor?: LedColorName;
  voltage?: number;
  resistanceOhms?: number;
  capacitanceUf?: number;
  inductanceUh?: number;
  zenerVolts?: number;
  motorOhms?: number;
  maxCurrentMa?: number;
  closed?: boolean;
  wiper?: number;
  lightPercent?: number;
  tempC?: number;
}

export const ANALOG_CATEGORY_TABS: { id: AnalogCategory; label: string }[] = [
  { id: 'all', label: 'All Parts' },
  { id: 'sources', label: 'Sources & GND' },
  { id: 'resistors', label: 'Resistors & Pots' },
  { id: 'reactive', label: 'Caps & Inductors' },
  { id: 'diodes_leds', label: 'Diodes & LEDs' },
  { id: 'transistors', label: 'Transistors & FETs' },
  { id: 'switches_prot', label: 'Switches & Fuses' },
  { id: 'modules_loads', label: 'Modules & Loads' },
];

export const ANALOG_COMPONENT_CATALOG: AnalogCatalogItem[] = [
  // 1. Sources & Ground (8)
  { type: 'dc_source', name: 'Lab DC Power Supply', category: 'sources', shortSpec: '0–30V', prefix: 'PS', voltage: 12 },
  { type: 'battery_aa', name: '1.5V AA Battery Cell', category: 'sources', shortSpec: '1.5V DC', prefix: 'BT', voltage: 1.5 },
  { type: 'battery_9v', name: '9V Alkaline Battery', category: 'sources', shortSpec: '9V PP3', prefix: 'BT', voltage: 9 },
  { type: 'battery_18650', name: '18650 Li-Ion Cell', category: 'sources', shortSpec: '3.7V DC', prefix: 'BT', voltage: 3.7 },
  { type: 'battery_12v', name: '12V SLA Battery', category: 'sources', shortSpec: '12.6V', prefix: 'BT', voltage: 12 },
  { type: 'ac_source', name: 'AC Transformer Source', category: 'sources', shortSpec: '12V RMS', prefix: 'AC', voltage: 12 },
  { type: 'solar_cell', name: '6V Solar PV Panel', category: 'sources', shortSpec: '6V PV', prefix: 'PV', voltage: 6 },
  { type: 'ground', name: 'Earth Ground (0V)', category: 'sources', shortSpec: 'GND', prefix: 'GND' },

  // 2. Resistors & Variable Resistive (12)
  { type: 'resistor', name: 'Variable Bench Resistor', category: 'resistors', shortSpec: '10Ω–1MΩ', prefix: 'R', resistanceOhms: 220 },
  { type: 'resistor_100', name: '100 Ω Resistor (1/4W)', category: 'resistors', shortSpec: '100 Ω', prefix: 'R', resistanceOhms: 100 },
  { type: 'resistor_220', name: '220 Ω Resistor (1/4W)', category: 'resistors', shortSpec: '220 Ω', prefix: 'R', resistanceOhms: 220 },
  { type: 'resistor_1k', name: '1 kΩ Resistor (1/4W)', category: 'resistors', shortSpec: '1 kΩ', prefix: 'R', resistanceOhms: 1000 },
  { type: 'resistor_4k7', name: '4.7 kΩ Resistor (1/4W)', category: 'resistors', shortSpec: '4.7 kΩ', prefix: 'R', resistanceOhms: 4700 },
  { type: 'resistor_10k', name: '10 kΩ Resistor (1/4W)', category: 'resistors', shortSpec: '10 kΩ', prefix: 'R', resistanceOhms: 10000 },
  { type: 'resistor_100k', name: '100 kΩ Resistor (1/4W)', category: 'resistors', shortSpec: '100 kΩ', prefix: 'R', resistanceOhms: 100000 },
  { type: 'resistor_power', name: '5W Ceramic Resistor', category: 'resistors', shortSpec: '10 Ω 5W', prefix: 'R', resistanceOhms: 10 },
  { type: 'potentiometer', name: '10 kΩ Rotary Potentiometer', category: 'resistors', shortSpec: '3-Pin', prefix: 'RV', resistanceOhms: 10000, wiper: 0.5 },
  { type: 'trimpot', name: '5 kΩ PCB Trimpot', category: 'resistors', shortSpec: 'Trim', prefix: 'RV', resistanceOhms: 5000, wiper: 0.5 },
  { type: 'ldr', name: 'LDR Photoresistor', category: 'resistors', shortSpec: 'Light Ω', prefix: 'LDR', lightPercent: 50 },
  { type: 'thermistor_ntc', name: '10 kΩ NTC Thermistor', category: 'resistors', shortSpec: 'Temp Ω', prefix: 'TH', tempC: 25 },

  // 3. Capacitors & Inductors (11)
  { type: 'capacitor', name: '470 µF Electrolytic Cap', category: 'reactive', shortSpec: '25V Pol', prefix: 'C', capacitanceUf: 470 },
  { type: 'cap_ceramic', name: '100 nF Ceramic Cap (104)', category: 'reactive', shortSpec: '0.1 µF', prefix: 'C', capacitanceUf: 0.1 },
  { type: 'cap_film', name: '1 µF Mylar Film Cap', category: 'reactive', shortSpec: '100V', prefix: 'C', capacitanceUf: 1 },
  { type: 'cap_super', name: '1 F Supercapacitor', category: 'reactive', shortSpec: '5.5V 1F', prefix: 'C', capacitanceUf: 1000000 },
  { type: 'cap_variable', name: 'Variable Tuning Cap', category: 'reactive', shortSpec: '10–500pF', prefix: 'VC', capacitanceUf: 0.0005 },
  { type: 'inductor', name: '470 µH Axial Inductor', category: 'reactive', shortSpec: '470 µH', prefix: 'L', inductanceUh: 470 },
  { type: 'inductor_toroid', name: '10 mH Toroidal Choke', category: 'reactive', shortSpec: '10 mH', prefix: 'L', inductanceUh: 10000 },
  { type: 'inductor_air', name: '10 µH Air-Core RF Coil', category: 'reactive', shortSpec: '10 µH', prefix: 'L', inductanceUh: 10 },
  { type: 'ferrite_bead', name: 'EMI Ferrite Bead', category: 'reactive', shortSpec: 'EMI', prefix: 'FB', inductanceUh: 50 },
  { type: 'transformer', name: 'Step-Down Transformer', category: 'reactive', shortSpec: '230→12V', prefix: 'T' },
  { type: 'crystal', name: '16 MHz Quartz Crystal', category: 'reactive', shortSpec: 'XTAL', prefix: 'Y' },

  // 4. Diodes, LEDs & Opto (12)
  { type: 'diode', name: '1N4007 Rectifier Diode', category: 'diodes_leds', shortSpec: '1A 0.7V', prefix: 'D' },
  { type: 'diode_schottky', name: '1N5819 Schottky Diode', category: 'diodes_leds', shortSpec: '0.3V Vf', prefix: 'D' },
  { type: 'diode_1n4148', name: '1N4148 Fast Signal Diode', category: 'diodes_leds', shortSpec: '200mA', prefix: 'D' },
  { type: 'diode_zener', name: '5.1V Zener Diode', category: 'diodes_leds', shortSpec: 'Vz 5.1V', prefix: 'DZ', zenerVolts: 5.1 },
  { type: 'bridge_rectifier', name: 'DB107 Bridge Rectifier', category: 'diodes_leds', shortSpec: '4-Pin AC→DC', prefix: 'BR' },
  { type: 'led', name: 'Red 5mm LED', category: 'diodes_leds', shortSpec: '2.0V Red', prefix: 'LED', ledColor: 'red' },
  { type: 'led_green', name: 'Green 5mm LED', category: 'diodes_leds', shortSpec: '2.8V Grn', prefix: 'LED', ledColor: 'green' },
  { type: 'led_blue', name: 'Blue 5mm LED', category: 'diodes_leds', shortSpec: '3.0V Blu', prefix: 'LED', ledColor: 'blue' },
  { type: 'led_amber', name: 'Amber/Yellow 5mm LED', category: 'diodes_leds', shortSpec: '2.1V Amb', prefix: 'LED', ledColor: 'amber' },
  { type: 'led_white', name: 'Warm White 5mm LED', category: 'diodes_leds', shortSpec: '3.1V Wht', prefix: 'LED', ledColor: 'white' },
  { type: 'led_rgb', name: 'RGB 4-Pin Common-Cathode LED', category: 'diodes_leds', shortSpec: 'R/G/B/K', prefix: 'RGB' },
  { type: 'photodiode', name: 'BPW34 Photodiode', category: 'diodes_leds', shortSpec: 'Opto RX', prefix: 'PD', lightPercent: 60 },

  // 5. Transistors & Thyristors (10)
  { type: 'npn_bjt', name: '2N2222 NPN Transistor', category: 'transistors', shortSpec: 'NPN BJT', prefix: 'Q' },
  { type: 'npn_bc547', name: 'BC547 NPN Transistor', category: 'transistors', shortSpec: 'NPN 100mA', prefix: 'Q' },
  { type: 'npn_tip122', name: 'TIP122 NPN Darlington', category: 'transistors', shortSpec: '5A TO-220', prefix: 'Q' },
  { type: 'pnp_bjt', name: '2N2907 PNP Transistor', category: 'transistors', shortSpec: 'PNP BJT', prefix: 'Q' },
  { type: 'nmos_fet', name: 'IRFZ44N N-MOSFET', category: 'transistors', shortSpec: '49A FET', prefix: 'M' },
  { type: 'nmos_2n7000', name: '2N7000 N-Channel FET', category: 'transistors', shortSpec: '200mA', prefix: 'M' },
  { type: 'pmos_fet', name: 'IRF9540 P-MOSFET', category: 'transistors', shortSpec: 'High-Side', prefix: 'M' },
  { type: 'scr_thyristor', name: 'BT151 SCR Thyristor', category: 'transistors', shortSpec: 'A/G/K', prefix: 'SCR' },
  { type: 'triac', name: 'BT136 AC TRIAC', category: 'transistors', shortSpec: 'MT1/G/MT2', prefix: 'TR' },
  { type: 'optocoupler', name: 'PC817 Analog Optocoupler', category: 'transistors', shortSpec: '4-Pin Iso', prefix: 'U' },

  // 6. Switches, Protection & Connectors (9)
  { type: 'switch', name: 'SPST Toggle Switch', category: 'switches_prot', shortSpec: 'ON/OFF', prefix: 'SW', closed: true },
  { type: 'push_button_no', name: 'Push Button (NO)', category: 'switches_prot', shortSpec: 'Tactile', prefix: 'PB', closed: false },
  { type: 'push_button_nc', name: 'Push Button (NC)', category: 'switches_prot', shortSpec: 'Break', prefix: 'PB', closed: true },
  { type: 'spdt_switch', name: 'SPDT Slide Switch', category: 'switches_prot', shortSpec: '3-Pin A/B', prefix: 'SW', closed: true },
  { type: 'dpdt_switch', name: 'Selector Slide Switch', category: 'switches_prot', shortSpec: 'Dual Pole', prefix: 'SW', closed: true },
  { type: 'fuse', name: '500 mA Glass Fuse', category: 'switches_prot', shortSpec: '500mA', prefix: 'F', maxCurrentMa: 500 },
  { type: 'ptc_polyfuse', name: 'PTC Resettable Fuse', category: 'switches_prot', shortSpec: '300mA', prefix: 'PTC', maxCurrentMa: 300 },
  { type: 'varistor_mov', name: 'MOV Surge Varistor', category: 'switches_prot', shortSpec: 'Clamp 24V', prefix: 'RV' },
  { type: 'terminal_2pin', name: '2-Pin Screw Terminal', category: 'switches_prot', shortSpec: '5mm Pitch', prefix: 'J' },

  // 7. Analog ICs, Regulators & Modules/Loads (14)
  { type: 'lm317_module', name: 'LM317 Variable Regulator', category: 'modules_loads', shortSpec: '1.25–28V', prefix: 'U' },
  { type: 'lm7805', name: 'L7805 +5V Regulator IC', category: 'modules_loads', shortSpec: '5.0V 1A', prefix: 'U' },
  { type: 'lm7812', name: 'L7812 +12V Regulator IC', category: 'modules_loads', shortSpec: '12V 1A', prefix: 'U' },
  { type: 'ams1117_33', name: 'AMS1117-3.3V LDO Module', category: 'modules_loads', shortSpec: '3.3V LDO', prefix: 'U' },
  { type: 'lm2596_buck', name: 'LM2596 Buck Module', category: 'modules_loads', shortSpec: 'Step-Down', prefix: 'MOD', voltage: 5 },
  { type: 'mt3608_boost', name: 'MT3608 Boost Module', category: 'modules_loads', shortSpec: 'Step-Up', prefix: 'MOD', voltage: 12 },
  { type: 'opamp_lm358', name: 'LM358 Op-Amp Module', category: 'modules_loads', shortSpec: 'Buffer/Cmp', prefix: 'U' },
  { type: 'ne555_timer', name: 'NE555 Analog Timer IC', category: 'modules_loads', shortSpec: 'Oscillator', prefix: 'U' },
  { type: 'relay_module', name: '5V Relay Module', category: 'modules_loads', shortSpec: 'COIL+NO', prefix: 'K' },
  { type: 'relay_spdt', name: '12V SPDT Power Relay', category: 'modules_loads', shortSpec: 'COM/NO/NC', prefix: 'K' },
  { type: 'motor', name: 'DC Brushed Motor', category: 'modules_loads', shortSpec: 'RPM Load', prefix: 'M', motorOhms: 12 },
  { type: 'buzzer', name: 'Active Piezo Buzzer', category: 'modules_loads', shortSpec: '5V Tone', prefix: 'BZ' },
  { type: 'lamp_bulb', name: '12V Filament Bulb', category: 'modules_loads', shortSpec: 'Incand.', prefix: 'LP', motorOhms: 24 },
  { type: 'solenoid', name: '12V DC Solenoid / Fan', category: 'modules_loads', shortSpec: 'Actuator', prefix: 'SOL', motorOhms: 18 },
];
