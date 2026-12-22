import { AppLanguage } from './translations';

export type UnitCategoryId =
  | 'voltage'
  | 'current'
  | 'temperature'
  | 'length'
  | 'resistance'
  | 'capacitance'
  | 'inductance'
  | 'power'
  | 'frequency'
  | 'energy'
  | 'charge'
  | 'mass'
  | 'time'
  | 'substance'
  | 'luminous';

export interface UnitDefinition {
  id: string;
  symbol: string;
  label: Record<AppLanguage, string>;
  isSiBase?: boolean;
  /** For linear units: valueInBase = value * toBaseFactor */
  toBaseFactor: number;
  /** Optional non-linear conversion to category base unit (used for temperature in Kelvin) */
  toBase?: (val: number) => number;
  fromBase?: (baseVal: number) => number;
}

export interface UnitCategoryDefinition {
  id: UnitCategoryId;
  name: Record<AppLanguage, string>;
  siQuantity: string;
  siBaseSymbol: string;
  includesSiBase: boolean;
  defaultFrom: string;
  defaultTo: string;
  defaultValue: number;
  units: UnitDefinition[];
}

export const UNIT_CATEGORIES: UnitCategoryDefinition[] = [
  {
    id: 'voltage',
    name: {
      en: 'Voltage (V)',
      ml: 'വോൾട്ടേജ് (V)',
      hi: 'वोल्टेज (V)',
    },
    siQuantity: 'Electric Potential',
    siBaseSymbol: 'V (kg·m²·s⁻³·A⁻¹)',
    includesSiBase: false,
    defaultFrom: 'mV',
    defaultTo: 'V',
    defaultValue: 3300,
    units: [
      { id: 'V', symbol: 'V', label: { en: 'Volt (V)', ml: 'വോൾട്ട് (V)', hi: 'वोल्ट (V)' }, toBaseFactor: 1 },
      { id: 'mV', symbol: 'mV', label: { en: 'Millivolt (mV)', ml: 'മില്ലിവോൾട്ട് (mV)', hi: 'मिलीवोल्ट (mV)' }, toBaseFactor: 1e-3 },
      { id: 'uV', symbol: 'µV', label: { en: 'Microvolt (µV)', ml: 'മൈക്രോവോൾട്ട് (µV)', hi: 'माइक्रोवोल्ट (µV)' }, toBaseFactor: 1e-6 },
      { id: 'kV', symbol: 'kV', label: { en: 'Kilovolt (kV)', ml: 'കിലോവോൾട്ട് (kV)', hi: 'किलोवोल्ट (kV)' }, toBaseFactor: 1e3 },
      { id: 'MV', symbol: 'MV', label: { en: 'Megavolt (MV)', ml: 'മെഗാവോൾട്ട് (MV)', hi: 'मेगावोल्ट (MV)' }, toBaseFactor: 1e6 },
    ],
  },
  {
    id: 'current',
    name: {
      en: 'Current (A · SI)',
      ml: 'കറന്റ് (A · SI)',
      hi: 'करंट (A · SI)',
    },
    siQuantity: 'Electric Current (SI Base)',
    siBaseSymbol: 'A',
    includesSiBase: true,
    defaultFrom: 'mA',
    defaultTo: 'A',
    defaultValue: 1500,
    units: [
      { id: 'A', symbol: 'A', label: { en: 'Ampere (A)', ml: 'ആമ്പിയർ (A)', hi: 'एम्पीयर (A)' }, isSiBase: true, toBaseFactor: 1 },
      { id: 'mA', symbol: 'mA', label: { en: 'Milliampere (mA)', ml: 'മില്ലിആമ്പിയർ (mA)', hi: 'मिलीएम्पीयर (mA)' }, toBaseFactor: 1e-3 },
      { id: 'uA', symbol: 'µA', label: { en: 'Microampere (µA)', ml: 'മൈക്രോആമ്പിയർ (µA)', hi: 'माइक्रोएम्पीयर (µA)' }, toBaseFactor: 1e-6 },
      { id: 'kA', symbol: 'kA', label: { en: 'Kiloampere (kA)', ml: 'കിലോആമ്പിയർ (kA)', hi: 'किलोएम्पीयर (kA)' }, toBaseFactor: 1e3 },
    ],
  },
  {
    id: 'temperature',
    name: {
      en: 'Temperature (°C / °F / K · SI)',
      ml: 'താപനില (°C / °F / K · SI)',
      hi: 'तापमान (°C / °F / K · SI)',
    },
    siQuantity: 'Thermodynamic Temperature (SI Base)',
    siBaseSymbol: 'K',
    includesSiBase: true,
    defaultFrom: 'C',
    defaultTo: 'F',
    defaultValue: 25,
    units: [
      {
        id: 'C',
        symbol: '°C',
        label: { en: 'Celsius (°C)', ml: 'സെൽഷ്യസ് (°C)', hi: 'सेल्सियस (°C)' },
        toBaseFactor: 1,
        toBase: (c) => c + 273.15,
        fromBase: (k) => k - 273.15,
      },
      {
        id: 'F',
        symbol: '°F',
        label: { en: 'Fahrenheit (°F)', ml: 'ഫാരൻഹീറ്റ് (°F)', hi: 'फ़ारेनहाइट (°F)' },
        toBaseFactor: 1,
        toBase: (f) => ((f - 32) * 5) / 9 + 273.15,
        fromBase: (k) => ((k - 273.15) * 9) / 5 + 32,
      },
      {
        id: 'K',
        symbol: 'K',
        label: { en: 'Kelvin (K)', ml: 'കെൽവിൻ (K)', hi: 'केल्विन (K)' },
        isSiBase: true,
        toBaseFactor: 1,
        toBase: (k) => k,
        fromBase: (k) => k,
      },
      {
        id: 'R',
        symbol: '°R',
        label: { en: 'Rankine (°R)', ml: 'റാങ്കിൻ (°R)', hi: 'रैंकिन (°R)' },
        toBaseFactor: 1,
        toBase: (r) => (r * 5) / 9,
        fromBase: (k) => (k * 9) / 5,
      },
    ],
  },
  {
    id: 'length',
    name: {
      en: 'Length (m / cm / mm · SI)',
      ml: 'നീളം (m / cm / mm · SI)',
      hi: 'लंबाई (m / cm / mm · SI)',
    },
    siQuantity: 'Length (SI Base)',
    siBaseSymbol: 'm',
    includesSiBase: true,
    defaultFrom: 'cm',
    defaultTo: 'mm',
    defaultValue: 12,
    units: [
      { id: 'm', symbol: 'm', label: { en: 'Meter (m)', ml: 'മീറ്റർ (m)', hi: 'मीटर (m)' }, isSiBase: true, toBaseFactor: 1 },
      { id: 'cm', symbol: 'cm', label: { en: 'Centimeter (cm)', ml: 'സെന്റിമീറ്റർ (cm)', hi: 'सेंटीमीटर (cm)' }, toBaseFactor: 1e-2 },
      { id: 'mm', symbol: 'mm', label: { en: 'Millimeter (mm)', ml: 'മില്ലിമീറ്റർ (mm)', hi: 'मिलीमीटर (mm)' }, toBaseFactor: 1e-3 },
      { id: 'um', symbol: 'µm', label: { en: 'Micrometer (µm)', ml: 'മൈക്രോമീറ്റർ (µm)', hi: 'माइक्रोमीटर (µm)' }, toBaseFactor: 1e-6 },
      { id: 'nm', symbol: 'nm', label: { en: 'Nanometer (nm)', ml: 'നാനോമീറ്റർ (nm)', hi: 'नैनोमीटर (nm)' }, toBaseFactor: 1e-9 },
      { id: 'km', symbol: 'km', label: { en: 'Kilometer (km)', ml: 'കിലോമീറ്റർ (km)', hi: 'किलोमीटर (km)' }, toBaseFactor: 1e3 },
      { id: 'in', symbol: 'in', label: { en: 'Inch (in)', ml: 'ഇഞ്ച് (in)', hi: 'इंच (in)' }, toBaseFactor: 0.0254 },
      { id: 'ft', symbol: 'ft', label: { en: 'Foot (ft)', ml: 'അടി (ft)', hi: 'फुट (ft)' }, toBaseFactor: 0.3048 },
      { id: 'yd', symbol: 'yd', label: { en: 'Yard (yd)', ml: 'യാർഡ് (yd)', hi: 'गज (yd)' }, toBaseFactor: 0.9144 },
      { id: 'mi', symbol: 'mi', label: { en: 'Mile (mi)', ml: 'മൈൽ (mi)', hi: 'मील (mi)' }, toBaseFactor: 1609.344 },
    ],
  },
  {
    id: 'resistance',
    name: {
      en: 'Resistance (Ω)',
      ml: 'റെസിസ്റ്റൻസ് (Ω)',
      hi: 'प्रतिरोध (Ω)',
    },
    siQuantity: 'Electrical Resistance',
    siBaseSymbol: 'Ω (kg·m²·s⁻³·A⁻²)',
    includesSiBase: false,
    defaultFrom: 'kohm',
    defaultTo: 'ohm',
    defaultValue: 4.7,
    units: [
      { id: 'ohm', symbol: 'Ω', label: { en: 'Ohm (Ω)', ml: 'ഓം (Ω)', hi: 'ओम (Ω)' }, toBaseFactor: 1 },
      { id: 'mohm', symbol: 'mΩ', label: { en: 'Milliohm (mΩ)', ml: 'മില്ലിഓം (mΩ)', hi: 'मिलीओम (mΩ)' }, toBaseFactor: 1e-3 },
      { id: 'kohm', symbol: 'kΩ', label: { en: 'Kilo-ohm (kΩ)', ml: 'കിലോഓം (kΩ)', hi: 'किलोओम (kΩ)' }, toBaseFactor: 1e3 },
      { id: 'Mohm', symbol: 'MΩ', label: { en: 'Mega-ohm (MΩ)', ml: 'മെഗാഓം (MΩ)', hi: 'मेगाओम (MΩ)' }, toBaseFactor: 1e6 },
      { id: 'Gohm', symbol: 'GΩ', label: { en: 'Giga-ohm (GΩ)', ml: 'ഗിഗാഓം (GΩ)', hi: 'गीगाओम (GΩ)' }, toBaseFactor: 1e9 },
    ],
  },
  {
    id: 'capacitance',
    name: {
      en: 'Capacitance (F)',
      ml: 'കപ്പാസിറ്റൻസ് (F)',
      hi: 'धारिता (F)',
    },
    siQuantity: 'Electrical Capacitance',
    siBaseSymbol: 'F (kg⁻¹·m⁻²·s⁴·A²)',
    includesSiBase: false,
    defaultFrom: 'uF',
    defaultTo: 'nF',
    defaultValue: 0.1,
    units: [
      { id: 'F', symbol: 'F', label: { en: 'Farad (F)', ml: 'ഫാരഡ് (F)', hi: 'फैरड (F)' }, toBaseFactor: 1 },
      { id: 'mF', symbol: 'mF', label: { en: 'Millifarad (mF)', ml: 'മില്ലിഫാരഡ് (mF)', hi: 'मिलीफैरड (mF)' }, toBaseFactor: 1e-3 },
      { id: 'uF', symbol: 'µF', label: { en: 'Microfarad (µF)', ml: 'മൈക്രോഫാരഡ് (µF)', hi: 'माइक्रोफैरड (µF)' }, toBaseFactor: 1e-6 },
      { id: 'nF', symbol: 'nF', label: { en: 'Nanofarad (nF)', ml: 'നാനോഫാരഡ് (nF)', hi: 'नैनोफैरड (nF)' }, toBaseFactor: 1e-9 },
      { id: 'pF', symbol: 'pF', label: { en: 'Picofarad (pF)', ml: 'പിക്കോഫാരഡ് (pF)', hi: 'पिकोफैरड (pF)' }, toBaseFactor: 1e-12 },
    ],
  },
  {
    id: 'inductance',
    name: {
      en: 'Inductance (H)',
      ml: 'ഇൻഡക്റ്റൻസ് (H)',
      hi: 'प्रेरकत्व (H)',
    },
    siQuantity: 'Magnetic Inductance',
    siBaseSymbol: 'H (kg·m²·s⁻²·A⁻²)',
    includesSiBase: false,
    defaultFrom: 'uH',
    defaultTo: 'mH',
    defaultValue: 470,
    units: [
      { id: 'H', symbol: 'H', label: { en: 'Henry (H)', ml: 'ഹെൻറി (H)', hi: 'हेनरी (H)' }, toBaseFactor: 1 },
      { id: 'mH', symbol: 'mH', label: { en: 'Millihenry (mH)', ml: 'മില്ലിഹെൻറി (mH)', hi: 'मिलीहेनरी (mH)' }, toBaseFactor: 1e-3 },
      { id: 'uH', symbol: 'µH', label: { en: 'Microhenry (µH)', ml: 'മൈക്രോഹെൻറി (µH)', hi: 'माइक्रोहेनरी (µH)' }, toBaseFactor: 1e-6 },
      { id: 'nH', symbol: 'nH', label: { en: 'Nanohenry (nH)', ml: 'നാനോഹെൻറി (nH)', hi: 'नैनोहेनरी (nH)' }, toBaseFactor: 1e-9 },
    ],
  },
  {
    id: 'power',
    name: {
      en: 'Power (W)',
      ml: 'പവർ (W)',
      hi: 'शक्ति (W)',
    },
    siQuantity: 'Mechanical / Electrical Power',
    siBaseSymbol: 'W (kg·m²·s⁻³)',
    includesSiBase: false,
    defaultFrom: 'W',
    defaultTo: 'mW',
    defaultValue: 2.5,
    units: [
      { id: 'W', symbol: 'W', label: { en: 'Watt (W)', ml: 'വാട്ട് (W)', hi: 'वॉट (W)' }, toBaseFactor: 1 },
      { id: 'mW', symbol: 'mW', label: { en: 'Milliwatt (mW)', ml: 'മില്ലിവാട്ട് (mW)', hi: 'मिलीवॉट (mW)' }, toBaseFactor: 1e-3 },
      { id: 'uW', symbol: 'µW', label: { en: 'Microwatt (µW)', ml: 'മൈക്രോവാട്ട് (µW)', hi: 'माइक्रोवॉट (µW)' }, toBaseFactor: 1e-6 },
      { id: 'kW', symbol: 'kW', label: { en: 'Kilowatt (kW)', ml: 'കിലോവാട്ട് (kW)', hi: 'किलोवॉट (kW)' }, toBaseFactor: 1e3 },
      { id: 'MW', symbol: 'MW', label: { en: 'Megawatt (MW)', ml: 'മെഗാവാട്ട് (MW)', hi: 'मेगावॉट (MW)' }, toBaseFactor: 1e6 },
      { id: 'hp', symbol: 'hp', label: { en: 'Horsepower (hp)', ml: 'ഹോഴ്സ് പവർ (hp)', hi: 'हॉर्सपावर (hp)' }, toBaseFactor: 745.699872 },
    ],
  },
  {
    id: 'frequency',
    name: {
      en: 'Frequency (Hz)',
      ml: 'ആവൃത്തി (Hz)',
      hi: 'आवृत्ति (Hz)',
    },
    siQuantity: 'Frequency',
    siBaseSymbol: 'Hz (s⁻¹)',
    includesSiBase: false,
    defaultFrom: 'MHz',
    defaultTo: 'kHz',
    defaultValue: 240,
    units: [
      { id: 'Hz', symbol: 'Hz', label: { en: 'Hertz (Hz)', ml: 'ഹെർട്സ് (Hz)', hi: 'हर्ट्ज़ (Hz)' }, toBaseFactor: 1 },
      { id: 'kHz', symbol: 'kHz', label: { en: 'Kilohertz (kHz)', ml: 'കിലോഹെർട്സ് (kHz)', hi: 'किलोहर्ट्ज़ (kHz)' }, toBaseFactor: 1e3 },
      { id: 'MHz', symbol: 'MHz', label: { en: 'Megahertz (MHz)', ml: 'മെഗാഹെർട്സ് (MHz)', hi: 'मेगाहर्ट्ज़ (MHz)' }, toBaseFactor: 1e6 },
      { id: 'GHz', symbol: 'GHz', label: { en: 'Gigahertz (GHz)', ml: 'ഗിഗാഹെർട്സ് (GHz)', hi: 'गीगाहर्ट्ज़ (GHz)' }, toBaseFactor: 1e9 },
    ],
  },
  {
    id: 'energy',
    name: {
      en: 'Energy (J)',
      ml: 'ഊർജ്ജം (J)',
      hi: 'ऊर्जा (J)',
    },
    siQuantity: 'Energy / Work',
    siBaseSymbol: 'J (kg·m²·s⁻²)',
    includesSiBase: false,
    defaultFrom: 'Wh',
    defaultTo: 'J',
    defaultValue: 18.5,
    units: [
      { id: 'J', symbol: 'J', label: { en: 'Joule (J)', ml: 'ജൂൾ (J)', hi: 'जूल (J)' }, toBaseFactor: 1 },
      { id: 'mJ', symbol: 'mJ', label: { en: 'Millijoule (mJ)', ml: 'മില്ലിജൂൾ (mJ)', hi: 'मिलीजूल (mJ)' }, toBaseFactor: 1e-3 },
      { id: 'kJ', symbol: 'kJ', label: { en: 'Kilojoule (kJ)', ml: 'കിലോജൂൾ (kJ)', hi: 'किलोजूल (kJ)' }, toBaseFactor: 1e3 },
      { id: 'MJ', symbol: 'MJ', label: { en: 'Megajoule (MJ)', ml: 'മെഗാജൂൾ (MJ)', hi: 'मेगाजूल (MJ)' }, toBaseFactor: 1e6 },
      { id: 'Wh', symbol: 'Wh', label: { en: 'Watt-hour (Wh)', ml: 'വാട്ട്-അവർ (Wh)', hi: 'वॉट-घंटा (Wh)' }, toBaseFactor: 3600 },
      { id: 'kWh', symbol: 'kWh', label: { en: 'Kilowatt-hour (kWh)', ml: 'കിലോവാട്ട്-അവർ (kWh)', hi: 'किलोवॉट-घंटा (kWh)' }, toBaseFactor: 3.6e6 },
      { id: 'cal', symbol: 'cal', label: { en: 'Calorie (cal)', ml: 'കലോറി (cal)', hi: 'कैलोरी (cal)' }, toBaseFactor: 4.184 },
      { id: 'eV', symbol: 'eV', label: { en: 'Electronvolt (eV)', ml: 'ഇലക്ട്രോൺവോൾട്ട് (eV)', hi: 'इलेक्ट्रॉनवोल्ट (eV)' }, toBaseFactor: 1.602176634e-19 },
    ],
  },
  {
    id: 'charge',
    name: {
      en: 'Electric Charge (C / mAh)',
      ml: 'ചാർജ് (C / mAh)',
      hi: 'विद्युत आवेश (C / mAh)',
    },
    siQuantity: 'Electric Charge',
    siBaseSymbol: 'C (A·s)',
    includesSiBase: false,
    defaultFrom: 'mAh',
    defaultTo: 'C',
    defaultValue: 2000,
    units: [
      { id: 'C', symbol: 'C', label: { en: 'Coulomb (C)', ml: 'കൂളോംബ് (C)', hi: 'कूलम्ब (C)' }, toBaseFactor: 1 },
      { id: 'mC', symbol: 'mC', label: { en: 'Millicoulomb (mC)', ml: 'മില്ലികൂളോംബ് (mC)', hi: 'मिलीकूलम्ब (mC)' }, toBaseFactor: 1e-3 },
      { id: 'uC', symbol: 'µC', label: { en: 'Microcoulomb (µC)', ml: 'മൈക്രോകൂളോംബ് (µC)', hi: 'माइक्रोकूलम्ब (µC)' }, toBaseFactor: 1e-6 },
      { id: 'Ah', symbol: 'Ah', label: { en: 'Ampere-hour (Ah)', ml: 'ആമ്പിയർ-അവർ (Ah)', hi: 'एम्पीयर-घंटा (Ah)' }, toBaseFactor: 3600 },
      { id: 'mAh', symbol: 'mAh', label: { en: 'Milliampere-hour (mAh)', ml: 'മില്ലിആമ്പിയർ-അവർ (mAh)', hi: 'मिलीएम्पीयर-घंटा (mAh)' }, toBaseFactor: 3.6 },
    ],
  },
  {
    id: 'mass',
    name: {
      en: 'Mass (kg · SI)',
      ml: 'പിണ്ഡം (kg · SI)',
      hi: 'द्रव्यमान (kg · SI)',
    },
    siQuantity: 'Mass (SI Base)',
    siBaseSymbol: 'kg',
    includesSiBase: true,
    defaultFrom: 'kg',
    defaultTo: 'g',
    defaultValue: 1,
    units: [
      { id: 'kg', symbol: 'kg', label: { en: 'Kilogram (kg)', ml: 'കിലോഗ്രാം (kg)', hi: 'किलोग्राम (kg)' }, isSiBase: true, toBaseFactor: 1 },
      { id: 'g', symbol: 'g', label: { en: 'Gram (g)', ml: 'ഗ്രാം (g)', hi: 'ग्राम (g)' }, toBaseFactor: 1e-3 },
      { id: 'mg', symbol: 'mg', label: { en: 'Milligram (mg)', ml: 'മില്ലിഗ്രാം (mg)', hi: 'मिलीग्राम (mg)' }, toBaseFactor: 1e-6 },
      { id: 'ug', symbol: 'µg', label: { en: 'Microgram (µg)', ml: 'മൈക്രോഗ്രാം (µg)', hi: 'माइक्रोग्राम (µg)' }, toBaseFactor: 1e-9 },
      { id: 't', symbol: 't', label: { en: 'Metric Tonne (t)', ml: 'മെട്രിക് ടൺ (t)', hi: 'मीट्रिक टन (t)' }, toBaseFactor: 1000 },
      { id: 'lb', symbol: 'lb', label: { en: 'Pound (lb)', ml: 'പൗണ്ട് (lb)', hi: 'पाउंड (lb)' }, toBaseFactor: 0.45359237 },
      { id: 'oz', symbol: 'oz', label: { en: 'Ounce (oz)', ml: 'ഔൺസ് (oz)', hi: 'औंस (oz)' }, toBaseFactor: 0.028349523125 },
    ],
  },
  {
    id: 'time',
    name: {
      en: 'Time (s · SI)',
      ml: 'സമയം (s · SI)',
      hi: 'समय (s · SI)',
    },
    siQuantity: 'Time (SI Base)',
    siBaseSymbol: 's',
    includesSiBase: true,
    defaultFrom: 's',
    defaultTo: 'ms',
    defaultValue: 1,
    units: [
      { id: 's', symbol: 's', label: { en: 'Second (s)', ml: 'സെക്കൻഡ് (s)', hi: 'सेकंड (s)' }, isSiBase: true, toBaseFactor: 1 },
      { id: 'ms', symbol: 'ms', label: { en: 'Millisecond (ms)', ml: 'മില്ലിസെക്കൻഡ് (ms)', hi: 'मिलीसेकंड (ms)' }, toBaseFactor: 1e-3 },
      { id: 'us', symbol: 'µs', label: { en: 'Microsecond (µs)', ml: 'മൈക്രോസെക്കൻഡ് (µs)', hi: 'माइक्रोसेकंड (µs)' }, toBaseFactor: 1e-6 },
      { id: 'ns', symbol: 'ns', label: { en: 'Nanosecond (ns)', ml: 'നാനോസെക്കൻഡ് (ns)', hi: 'नैनोसेकंड (ns)' }, toBaseFactor: 1e-9 },
      { id: 'min', symbol: 'min', label: { en: 'Minute (min)', ml: 'മിനിറ്റ് (min)', hi: 'मिनट (min)' }, toBaseFactor: 60 },
      { id: 'h', symbol: 'h', label: { en: 'Hour (h)', ml: 'മണിക്കൂർ (h)', hi: 'घंटा (h)' }, toBaseFactor: 3600 },
      { id: 'day', symbol: 'day', label: { en: 'Day (d)', ml: 'ദിവസം (d)', hi: 'दिन (d)' }, toBaseFactor: 86400 },
    ],
  },
  {
    id: 'substance',
    name: {
      en: 'Amount of Substance (mol · SI)',
      ml: 'പദാർത്ഥ അളവ് (mol · SI)',
      hi: 'पदार्थ की मात्रा (mol · SI)',
    },
    siQuantity: 'Amount of Substance (SI Base)',
    siBaseSymbol: 'mol',
    includesSiBase: true,
    defaultFrom: 'mol',
    defaultTo: 'mmol',
    defaultValue: 1,
    units: [
      { id: 'mol', symbol: 'mol', label: { en: 'Mole (mol)', ml: 'മോൾ (mol)', hi: 'मोल (mol)' }, isSiBase: true, toBaseFactor: 1 },
      { id: 'mmol', symbol: 'mmol', label: { en: 'Millimole (mmol)', ml: 'മില്ലിമോൾ (mmol)', hi: 'मिलीमोल (mmol)' }, toBaseFactor: 1e-3 },
      { id: 'umol', symbol: 'µmol', label: { en: 'Micromole (µmol)', ml: 'മൈക്രോമോൾ (µmol)', hi: 'माइक्रोमोल (µmol)' }, toBaseFactor: 1e-6 },
      { id: 'kmol', symbol: 'kmol', label: { en: 'Kilomole (kmol)', ml: 'കിലോമോൾ (kmol)', hi: 'किलोमोल (kmol)' }, toBaseFactor: 1e3 },
    ],
  },
  {
    id: 'luminous',
    name: {
      en: 'Luminous Intensity (cd · SI)',
      ml: 'പ്രകാശ തീവ്രത (cd · SI)',
      hi: 'ज्योति तीव्रता (cd · SI)',
    },
    siQuantity: 'Luminous Intensity (SI Base)',
    siBaseSymbol: 'cd',
    includesSiBase: true,
    defaultFrom: 'cd',
    defaultTo: 'mcd',
    defaultValue: 2.5,
    units: [
      { id: 'cd', symbol: 'cd', label: { en: 'Candela (cd)', ml: 'കാൻഡെല (cd)', hi: 'कैंडेला (cd)' }, isSiBase: true, toBaseFactor: 1 },
      { id: 'mcd', symbol: 'mcd', label: { en: 'Millicandela (mcd)', ml: 'മില്ലികാൻഡെല (mcd)', hi: 'मिलीकैंडेला (mcd)' }, toBaseFactor: 1e-3 },
      { id: 'kcd', symbol: 'kcd', label: { en: 'Kilocandela (kcd)', ml: 'കിലോകാൻഡെല (kcd)', hi: 'किलोकैंडेला (kcd)' }, toBaseFactor: 1e3 },
    ],
  },
];

export interface QuickConverterPreset {
  id: string;
  label: string;
  category: UnitCategoryId;
  from: string;
  to: string;
  value: number;
}

export const QUICK_CONVERTER_PRESETS: QuickConverterPreset[] = [
  { id: 'mv-v', label: 'mV → V', category: 'voltage', from: 'mV', to: 'V', value: 3300 },
  { id: 'ma-a', label: 'mA → A', category: 'current', from: 'mA', to: 'A', value: 1500 },
  { id: 'c-f', label: '°C → °F', category: 'temperature', from: 'C', to: 'F', value: 25 },
  { id: 'f-c', label: '°F → °C', category: 'temperature', from: 'F', to: 'C', value: 98.6 },
  { id: 'k-c', label: 'K → °C', category: 'temperature', from: 'K', to: 'C', value: 298.15 },
  { id: 'f-k', label: '°F → K', category: 'temperature', from: 'F', to: 'K', value: 212 },
  { id: 'cm-mm', label: 'cm → mm', category: 'length', from: 'cm', to: 'mm', value: 12 },
  { id: 'mm-m', label: 'mm → m', category: 'length', from: 'mm', to: 'm', value: 250 },
  { id: 'uf-nf', label: 'µF → nF', category: 'capacitance', from: 'uF', to: 'nF', value: 0.1 },
  { id: 'mah-c', label: 'mAh → C', category: 'charge', from: 'mAh', to: 'C', value: 2000 },
];

export function getCategoryById(id: UnitCategoryId): UnitCategoryDefinition {
  return UNIT_CATEGORIES.find((cat) => cat.id === id) ?? UNIT_CATEGORIES[0];
}

export function convertUnit(
  categoryId: UnitCategoryId,
  value: number,
  fromUnitId: string,
  toUnitId: string
): { valid: boolean; result: number; formulaText: string } {
  if (!Number.isFinite(value)) {
    return { valid: false, result: 0, formulaText: 'Enter a finite numeric value' };
  }

  const category = getCategoryById(categoryId);
  const fromUnit = category.units.find((u) => u.id === fromUnitId);
  const toUnit = category.units.find((u) => u.id === toUnitId);

  if (!fromUnit || !toUnit) {
    return { valid: false, result: 0, formulaText: 'Unknown unit' };
  }

  const baseValue = fromUnit.toBase ? fromUnit.toBase(value) : value * fromUnit.toBaseFactor;
  const rawResult = toUnit.fromBase ? toUnit.fromBase(baseValue) : baseValue / toUnit.toBaseFactor;
  const result = Math.abs(rawResult) < 1e-12 ? 0 : Number(rawResult.toPrecision(12));

  let formulaText = '';
  if (categoryId === 'temperature') {
    if (fromUnitId === 'C' && toUnitId === 'F') formulaText = '°F = (°C × 9/5) + 32';
    else if (fromUnitId === 'F' && toUnitId === 'C') formulaText = '°C = (°F − 32) × 5/9';
    else if (fromUnitId === 'C' && toUnitId === 'K') formulaText = 'K = °C + 273.15';
    else if (fromUnitId === 'K' && toUnitId === 'C') formulaText = '°C = K − 273.15';
    else if (fromUnitId === 'F' && toUnitId === 'K') formulaText = 'K = (°F − 32) × 5/9 + 273.15';
    else if (fromUnitId === 'K' && toUnitId === 'F') formulaText = '°F = (K − 273.15) × 9/5 + 32';
    else if (toUnitId === 'R') formulaText = '°R = K × 9/5';
    else if (fromUnitId === 'R') formulaText = 'K = °R × 5/9';
    else formulaText = `${fromUnit.symbol} = ${toUnit.symbol}`;
  } else {
    const ratio = fromUnit.toBaseFactor / toUnit.toBaseFactor;
    formulaText = `1 ${fromUnit.symbol} = ${formatConvertedValue(ratio)} ${toUnit.symbol}`;
  }

  return {
    valid: true,
    result,
    formulaText,
  };
}

export function convertToAllUnits(
  categoryId: UnitCategoryId,
  value: number,
  fromUnitId: string
): Array<{ unit: UnitDefinition; value: number; formatted: string }> {
  const category = getCategoryById(categoryId);
  return category.units.map((unit) => {
    const conv = convertUnit(categoryId, value, fromUnitId, unit.id);
    return {
      unit,
      value: conv.valid ? conv.result : 0,
      formatted: conv.valid ? formatConvertedValue(conv.result) : '—',
    };
  });
}

export function formatConvertedValue(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value) < 1e-12) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e9 || abs < 1e-6) {
    return value.toExponential(4).replace(/\.?0+e/, 'e');
  }
  const rounded = Number(value.toPrecision(8));
  return Number.isInteger(rounded) ? rounded.toString() : rounded.toString();
}
