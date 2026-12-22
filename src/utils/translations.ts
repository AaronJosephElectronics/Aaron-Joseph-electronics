export type AppLanguage = 'en' | 'ml' | 'hi';

export interface LanguageOption {
  code: AppLanguage;
  nativeLabel: string;
  englishLabel: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'English' },
  { code: 'ml', nativeLabel: 'മലയാളം', englishLabel: 'Malayalam' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi' },
];

export interface SiteTranslations {
  nav: {
    console: string;
    calculators: string;
    diagrams: string;
    analogCircuit: string;
    simulator: string;
    howToMake: string;
    news: string;
    askGemini: string;
  };
  hero: {
    kicker: string;
    headline: string;
    descriptionPrefix: string;
    descriptionMiddle: string;
    descriptionSuffix: string;
    ctaCalculators: string;
    ctaSimulator: string;
    ctaNews: string;
    ctaDiagrams: string;
    workbenchTitle: string;
    workbenchSubtitle: string;
    cardConsoleTitle: string;
    cardConsoleDesc: string;
    cardCalcTitle: string;
    cardCalcDesc: string;
    cardDiagTitle: string;
    cardDiagDesc: string;
    cardBuildTitle: string;
    cardBuildDesc: string;
    cardNewsTitle: string;
    cardNewsDesc: string;
    specVoltage: string;
    specVoltageDetail: string;
    specCurrent: string;
    specCurrentDetail: string;
    specCalculators: string;
    specCalculatorsValue: string;
    specCalculatorsDetail: string;
    specDiagrams: string;
    specDiagramsValue: string;
    specDiagramsDetail: string;
  };
  console: {
    kicker: string;
    heading: string;
    subtitle: string;
    scanBtn: string;
    regMode: string;
    power: string;
    efficiency: string;
    temp: string;
    presetsTitle: string;
    loadTitle: string;
  };
  calculators: {
    kicker: string;
    heading: string;
    subtitle: string;
    tabs: {
      voltage: string;
      current: string;
      watts: string;
      converter: string;
      timer555: string;
      divider: string;
      resistor: string;
      lc: string;
      rc_led: string;
    };
  };
  converter: {
    heading: string;
    subtitle: string;
    quickPresets: string;
    categoryLabel: string;
    valueLabel: string;
    fromLabel: string;
    toLabel: string;
    swapBtn: string;
    resultLabel: string;
    allUnitsTitle: string;
    siBaseTag: string;
    formulaLabel: string;
  };
  diagrams: {
    kicker: string;
    heading: string;
    subtitle: string;
    tabs: {
      inductor: string;
      wire_field: string;
      rc_transient: string;
      buck_stage: string;
      capacitor: string;
      led: string;
      battery: string;
      dc_motor: string;
    };
  };
  simulator: {
    kicker: string;
    heading: string;
    subtitle: string;
    projectModeBtn: string;
    codeModeBtn: string;
    quickOpenLabel: string;
    resetBtn: string;
    runCodeBtn: string;
    pauseBtn: string;
    resumeBtn: string;
    phoneControlsTitle: string;
    stickClickBtn: string;
    sensingCardTitle: string;
    benchVoltLabel: string;
    benchCurrentLabel: string;
    zeroCurrentBtn: string;
    testFaultBtn: string;
    bleCardTitle: string;
    sendCommandBtn: string;
    controlsSummaryTitle: string;
    controlsSummaryDesc: string;
    codeEditorTitle: string;
    codeSandboxNote: string;
    serialMonitorTitle: string;
    clearSerialBtn: string;
    keysOnBadge: string;
    keysOffBadge: string;
    addNewCodeBtn: string;
  };
  analogCircuit: {
    kicker: string;
    heading: string;
    subtitle: string;
    modeNormal: string;
    modeSchematic: string;
    presetsLabel: string;
    breadboardOn: string;
    breadboardOff: string;
    runBtn: string;
    pauseBtn: string;
    dischargeCapsBtn: string;
    clearBtn: string;
    newCircuitBtn: string;
    canvasModeNormal: string;
    canvasModeSchematic: string;
    canvasHint: string;
    paletteTitle: string;
    wireColorLabel: string;
    inspectorTitle: string;
    deleteBtn: string;
    emptyInspector: string;
    modesGuideTitle: string;
    modeNormalDesc: string;
    modeSchematicDesc: string;
  };
  howToMake: {
    kicker: string;
    heading: string;
    subtitle: string;
    hardwareGalleryTitle: string;
    hardwareGallerySubtitle: string;
    tabs: {
      parts: string;
      code: string;
      ble: string;
    };
  };
  news: {
    kicker: string;
    heading: string;
    subtitle: string;
    local: string;
    national: string;
    international: string;
    localSub: string;
    nationalSub: string;
    internationalSub: string;
    country: string;
    loadLocal: string;
    refresh: string;
    keralaRegions: string;
    stories: string;
    leadStory: string;
    readArticle: string;
    sendBle: string;
    copyNews: string;
    copied: string;
    top4: string;
    clear: string;
  };
  gemini: {
    kicker: string;
    heading: string;
    subtitle: string;
    suggested: string;
    inputLabel: string;
    submit: string;
    sending: string;
  };
  more: {
    kicker: string;
    heading: string;
    subtitle: string;
    logoTitle: string;
    logoDesc: string;
    downloadSvg: string;
    viewLogo: string;
    hideLogo: string;
  };
  footer: {
    overview: string;
    more: string;
    languageLabel: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, SiteTranslations> = {
  en: {
    nav: {
      console: 'V & A Console',
      calculators: 'Calculators',
      diagrams: 'Diagrams',
      analogCircuit: 'Analog Sim',
      simulator: 'Project Sim',
      howToMake: 'How to Make',
      news: 'News',
      askGemini: 'Ask Gemini',
    },
    hero: {
      kicker: 'Aaron Joseph Electronics · St. Joseph ESP',
      headline: 'Smart ESP32 variable DC power, calculators, and live circuit physics.',
      descriptionPrefix: 'The',
      descriptionMiddle: 'from',
      descriptionSuffix:
        'pairs a keypad-controlled variable DC power supply and live BLE telemetry with interactive Voltage, Current, Watt, 555 Timer, and SI Unit Converters, live physics demonstrations, a touch-ready St. Joseph ESP & C++ code simulator on your phone, 30-pin ESP32 wiring and source code, and Kerala, India, and World news.',
      ctaCalculators: 'Calculators & Converters',
      ctaSimulator: 'Project Simulator',
      ctaNews: 'Kerala & World News',
      ctaDiagrams: 'Demos & Diagrams',
      workbenchTitle: 'St. Joseph ESP Workbench',
      workbenchSubtitle: 'Aaron Joseph Electronics Interactive Suite',
      cardConsoleTitle: '01. St. Joseph ESP Console',
      cardConsoleDesc: 'Keypad-phone voltage/amps control with live BLE telemetry trace and CC/CV protection.',
      cardCalcTitle: '02. Calculators & SI Converter',
      cardCalcDesc: 'Voltage, Current, Watts, 555 Timer, and full SI Unit Converter (mV↔V, mA↔A, °C/°F/K, cm↔mm).',
      cardDiagTitle: '03. Working Demos & Diagrams',
      cardDiagDesc: 'Capacitor, LED, Battery, DC Motor, Inductor back-EMF, Wire B-Field, RC, and Buck stage.',
      cardBuildTitle: '04. Project Simulator & Code Test',
      cardBuildDesc: 'Test St. Joseph ESP V14 or custom ESP32 code on your phone with touch joystick & 4×4 keypad.',
      cardNewsTitle: '06. Live News Wire · Kerala, India & International',
      cardNewsDesc: 'Browse Local (Kerala), National (India), and World headlines and push them to the ESP32 NEWS page.',
      specVoltage: 'Variable Voltage',
      specVoltageDetail: '10 mV keypad step entry',
      specCurrent: 'Amps / Current Limit',
      specCurrentDetail: 'ESP32 monitored · CC / CV',
      specCalculators: 'Solvers & Units',
      specCalculatorsValue: '9 Tools + 15 SI',
      specCalculatorsDetail: 'V, I, W, 555, All SI Units',
      specDiagrams: 'Working Demos',
      specDiagramsValue: '8 Live Models',
      specDiagramsDetail: 'Cap, LED, Battery, Motor, Coil',
    },
    console: {
      kicker: '01. Live Voltage, Amps & BLE Telemetry Console',
      heading: 'Dial Voltage & Amps on the Keypad. Monitor Current Live.',
      subtitle: 'Type any target voltage on the numeric keypad, press OK, and test real Ohm’s law regulation under variable bench loads.',
      scanBtn: 'Scan for ESP Device',
      regMode: 'Regulation Mode',
      power: 'Delivered Power',
      efficiency: 'Buck Efficiency',
      temp: 'Stage Temp',
      presetsTitle: 'Send Remote BLE Rail Preset to ESP32',
      loadTitle: 'Connected Bench Load',
    },
    calculators: {
      kicker: '02. Bench Mathematics, SI Units & Component Solvers',
      heading: 'Electronics Calculators & Unit Converter',
      subtitle:
        'Instant offline solvers for Voltage, Current, Watts, 555 Timers, Voltage Dividers, Resistors, LC/RC, plus an all-SI Unit Converter.',
      tabs: {
        voltage: 'Voltage',
        current: 'Current (Amps)',
        watts: 'Watts / Power',
        converter: 'Unit Converter (SI)',
        timer555: '555 Timer',
        divider: 'Voltage Divider',
        resistor: 'Resistor Bands',
        lc: 'LC Resonance',
        rc_led: 'RC & LED',
      },
    },
    converter: {
      heading: 'All-SI & Electronics Unit Converter',
      subtitle: 'Convert Voltage (mV↔V), Current (mA↔A), Temperature (°C↔°F↔K), Length (cm↔mm), and all 7 SI base units.',
      quickPresets: 'Quick Conversions',
      categoryLabel: 'Unit Category',
      valueLabel: 'Input Value',
      fromLabel: 'From Unit',
      toLabel: 'To Unit',
      swapBtn: 'Swap',
      resultLabel: 'Converted Result',
      allUnitsTitle: 'All Equivalent Units',
      siBaseTag: 'SI Base Unit',
      formulaLabel: 'Exact Relationship',
    },
    diagrams: {
      kicker: '03. Interactive Physics, Demonstrations & Equations',
      heading: 'Working Demonstrations & Governing Equations',
      subtitle:
        'Explore live Capacitor, LED, Battery, and DC Motor demonstrations alongside Inductor back-EMF, Wire magnetic fields, RC curves, and Buck switching.',
      tabs: {
        inductor: 'Inductor & Back-EMF',
        wire_field: 'Wire Magnetic Field',
        rc_transient: 'RC Charge & Discharge',
        buck_stage: 'Buck Converter Loop',
        capacitor: 'How Capacitor Works',
        led: 'How LED Works',
        battery: 'How Battery Works',
        dc_motor: 'How DC Motor Works',
      },
    },
    simulator: {
      kicker: '04. St. Joseph ESP Project & Phone Code Simulator',
      heading: 'Test the St. Joseph ESP Project & Code Right on Your Phone',
      subtitle:
        'Operate the actual ST7735 160×128 screen with on-phone KY-023 thumbstick & 4×4 keypad touch controls, or switch to Test Code on Phone to run custom ESP32 setup()/loop() sketches.',
      projectModeBtn: 'St. Joseph ESP V14 (Project)',
      codeModeBtn: 'Test Code on Phone',
      quickOpenLabel: 'Quick Jump Screen',
      resetBtn: 'Reset ESP32',
      runCodeBtn: 'Run Code',
      pauseBtn: 'Pause',
      resumeBtn: 'Resume',
      phoneControlsTitle: 'On-Phone Touch Hardware Controls',
      stickClickBtn: 'Click Stick',
      sensingCardTitle: 'Virtual Bench Sensing & Fault Input',
      benchVoltLabel: 'Bench Voltage (GPIO36 Divider)',
      benchCurrentLabel: 'Bench Current (GPIO39 Sensor)',
      zeroCurrentBtn: 'Zero Current (Key A)',
      testFaultBtn: 'Test 34V Fault Trip',
      bleCardTitle: 'BLE Command & News Tester',
      sendCommandBtn: 'Send BLE',
      controlsSummaryTitle: 'Phone Touch, Keyboard & Mouse Controls',
      controlsSummaryDesc:
        'On a phone: drag the KY-023 thumbstick and tap the 4×4 keypad. With a keyboard & mouse: click the console to arm keys, use Arrow Keys for the joystick, Space/Enter to Click Stick, 0–9 / A–D / * / # (or /) for the keypad, or click Desktop icons directly with your mouse.',
      codeEditorTitle: 'ESP32 Phone Test Code Sandbox (Arduino C++)',
      codeSandboxNote: 'Runs in browser against virtual ST7735, Keypad, Joystick & ADC pins.',
      serialMonitorTitle: 'Live Serial Monitor (115200 baud)',
      clearSerialBtn: 'Clear Log',
      keysOnBadge: 'Keys Active',
      keysOffBadge: 'Arm Keys',
      addNewCodeBtn: 'Add New Code',
    },
    analogCircuit: {
      kicker: '04B. Zero-Code Analog Bench · Normal · Schematic',
      heading: 'Analog Circuit Simulator (Normal · Schematic)',
      subtitle:
        'Build pure analog circuits with discrete components and analog modules—no coding required. Switch seamlessly between Physical Normal View with crisp straight/45° routed wires and IEEE Schematic Symbols.',
      modeNormal: 'Normal',
      modeSchematic: 'Schematic',
      presetsLabel: 'Analog Presets',
      breadboardOn: 'Breadboard ON',
      breadboardOff: 'Breadboard',
      runBtn: 'Run',
      pauseBtn: 'Pause',
      dischargeCapsBtn: 'Discharge Caps',
      clearBtn: 'Clear',
      newCircuitBtn: 'New Circuit',
      canvasModeNormal: 'NORMAL VIEW · PHYSICAL BENCH & STRAIGHT 45° WIRES',
      canvasModeSchematic: 'SCHEMATIC VIEW · IEEE / IEC SYMBOLS & ORTHOGONAL NETS',
      canvasHint: 'Drag parts · Click pins to wire · Click switches to toggle · R rotates · Del removes',
      paletteTitle: 'Analog Components & Modules (No Coding)',
      wireColorLabel: 'Wire',
      inspectorTitle: 'Part Inspector',
      deleteBtn: 'Delete',
      emptyInspector: 'Select any analog component, module, or wire on the canvas to inspect voltage, current, power, or adjust values.',
      modesGuideTitle: '2 View Modes Explained',
      modeNormalDesc: 'Physical parts with straight 45°-angled wires routed around component bodies, real resistor bands, spinning motor shaft, and optional breadboard.',
      modeSchematicDesc: 'Engineering drafting sheet with standard IEEE/IEC symbols, obstacle-free orthogonal wires, + / − pin markers, and node voltages.',
    },
    howToMake: {
      kicker: '05. Hardware Assembly & Source Code',
      heading: 'How to Make — St. Joseph ESP',
      subtitle:
        'Start with the Part 1 USB-only bench assembly and power-side parts list, then inspect or flash the complete ST JOSEPH ESP V14 firmware.',
      hardwareGalleryTitle: 'Part 1 Core Hardware Modules',
      hardwareGallerySubtitle: 'Click any module name to highlight its 30-pin ESP32-WROOM DevKit V1 wiring map below.',
      tabs: {
        parts: 'Parts List & Wiring',
        code: 'ESP32 Firmware Code',
        ble: 'BLE & Pinout Reference',
      },
    },
    news: {
      kicker: '06. Live News Wire · Kerala · India · World',
      heading: 'Kerala, India & International News',
      subtitle:
        'Read live Local, National, and International dispatches here and beam them straight to the St. Joseph ESP NEWS screen.',
      local: 'Local',
      national: 'National',
      international: 'International',
      localSub: 'Local',
      nationalSub: 'National',
      internationalSub: 'Global Headlines',
      country: 'Country',
      loadLocal: 'Load Local',
      refresh: 'Refresh',
      keralaRegions: 'Kerala Regions:',
      stories: 'stories',
      leadStory: 'LEAD STORY',
      readArticle: 'Read Full Article',
      sendBle: 'Send to ESP32 (BLE)',
      copyNews: 'Copy NEWS:',
      copied: 'Copied',
      top4: 'Top 4',
      clear: 'Clear',
    },
    gemini: {
      kicker: '07. Engineering Q&A · Powered by Gemini',
      heading: 'Ask About Equations, Circuits, or St. Joseph ESP',
      subtitle:
        'Need help sizing a resistor, understanding inductor back-EMF, calculating magnetic flux around a conductor, or checking St. Joseph ESP BLE telemetry? Ask directly below.',
      suggested: 'Suggested Questions',
      inputLabel: 'Your Technical Question',
      submit: 'Ask Gemini',
      sending: 'Sending...',
    },
    more: {
      kicker: '08. More · Aaron Joseph Electronics',
      heading: 'More & Brand Assets',
      subtitle: 'Optional brand resources and the AJE logo & design archive.',
      logoTitle: 'Aaron Joseph Electronics Logo & Design',
      logoDesc: 'Download the clean AJE mark or open the optional geometry & finish archive.',
      downloadSvg: 'Download SVG',
      viewLogo: 'View Logo & Design',
      hideLogo: 'Hide Logo & Design',
    },
    footer: {
      overview: 'Overview',
      more: 'More',
      languageLabel: 'Website Language',
    },
  },
  ml: {
    nav: {
      console: 'വോൾട്ട് & ആംപ്സ് കൺസോൾ',
      calculators: 'കാൽക്കുലേറ്ററുകൾ',
      diagrams: 'ഡയഗ്രങ്ങൾ',
      analogCircuit: 'അനലോഗ് സിം',
      simulator: 'പ്രൊജക്റ്റ് സിം',
      howToMake: 'നിർമ്മാണ രീതി',
      news: 'വാർത്തകൾ',
      askGemini: 'ജെമിനിയോട് ചോദിക്കുക',
    },
    hero: {
      kicker: 'Aaron Joseph Electronics · St. Joseph ESP',
      headline: 'സ്മാർട്ട് ESP32 വേരിയബിൾ DC പവർ, കാൽക്കുലേറ്ററുകൾ, ലൈവ് സർക്യൂട്ട് ഡെമോകൾ.',
      descriptionPrefix: '',
      descriptionMiddle: '—',
      descriptionSuffix:
        'കീപാഡ് നിയന്ത്രിത വേരിയബിൾ DC പവർ സപ്ലൈയും ലൈവ് BLE ടെലിമെട്രിയും വോൾട്ടേജ്, കറന്റ്, വാട്ട്, 555 ടൈമർ, SI യൂണിറ്റ് കൺവെർട്ടറുകൾ, ഫോണിൽ പ്രവർത്തിക്കുന്ന St. Joseph ESP പ്രൊജക്റ്റ് & കോഡ് സിമുലേറ്റർ, 30-പിൻ ESP32 നിർമ്മാണ വയറിംഗ്, കേരളം-ഇന്ത്യ-ലോക വാർത്തകൾ എന്നിവയുമായി സംയോജിപ്പിക്കുന്നു.',
      ctaCalculators: 'കാൽക്കുലേറ്ററുകളും കൺവെർട്ടറും',
      ctaSimulator: 'പ്രൊജക്റ്റ് സിമുലേറ്റർ',
      ctaNews: 'കേരളം & ലോക വാർത്തകൾ',
      ctaDiagrams: 'ഡെമോകളും ഡയഗ്രങ്ങളും',
      workbenchTitle: 'St. Joseph ESP വർക്ക്ബെഞ്ച്',
      workbenchSubtitle: 'Aaron Joseph Electronics ഇന്ററാക്ടീവ് സ്യൂട്ട്',
      cardConsoleTitle: '01. St. Joseph ESP കൺസോൾ',
      cardConsoleDesc: 'കീപാഡ് വോൾട്ടേജ്/ആംപ്സ് നിയന്ത്രണവും ലൈവ് BLE ടെലിമെട്രിയും CC/CV സുരക്ഷയും.',
      cardCalcTitle: '02. കാൽക്കുലേറ്ററുകളും SI കൺവെർട്ടറും',
      cardCalcDesc: 'വോൾട്ടേജ്, കറന്റ്, വാട്ട്, 555 ടൈമർ, എല്ലാ SI യൂണിറ്റ് കൺവെർട്ടറുകളും (mV↔V, mA↔A, °C/°F/K, cm↔mm).',
      cardDiagTitle: '03. പ്രവർത്തന ഡെമോകളും ഡയഗ്രങ്ങളും',
      cardDiagDesc: 'കപ്പാസിറ്റർ, LED, ബാറ്ററി, DC മോട്ടോർ, ഇൻഡക്ടർ, വയർ കാന്തിക മണ്ഡലം, RC, ബക്ക്.',
      cardBuildTitle: '04. പ്രൊജക്റ്റ് സിമുലേറ്റർ & കോഡ് ടെസ്റ്റ്',
      cardBuildDesc: 'ഫോണിലെ ടച്ച് ജോയ്സ്റ്റിക്ക് & 4×4 കീപാഡ് ഉപയോഗിച്ച് St. Joseph ESP V14 ഉം കോഡും പരീക്ഷിക്കുക.',
      cardNewsTitle: '06. ലൈവ് വാർത്തകൾ · കേരളം, ഇന്ത്യ & അന്താരാഷ്ട്രം',
      cardNewsDesc: 'പ്രാദേശിക (കേരളം), ദേശീയ (ഇന്ത്യ), അന്താരാഷ്ട്ര വാർത്തകൾ വായിച്ച് ESP32-ലേക്ക് അയയ്ക്കുക.',
      specVoltage: 'വേരിയബിൾ വോൾട്ടേജ്',
      specVoltageDetail: '10 mV കീപാഡ് സ്റ്റെപ്പ്',
      specCurrent: 'കറന്റ് പരിധി',
      specCurrentDetail: 'ESP32 മോണിറ്ററിംഗ് · CC / CV',
      specCalculators: 'സോൾവറുകളും യൂണിറ്റുകളും',
      specCalculatorsValue: '9 ടൂളുകൾ + 15 SI',
      specCalculatorsDetail: 'V, I, W, 555, എല്ലാ SI യൂണിറ്റുകളും',
      specDiagrams: 'ലൈവ് ഡെമോകൾ',
      specDiagramsValue: '8 മോഡലുകൾ',
      specDiagramsDetail: 'കപ്പാസിറ്റർ, LED, ബാറ്ററി, മോട്ടോർ',
    },
    console: {
      kicker: '01. ലൈവ് വോൾട്ടേജ്, ആംപ്സ് & BLE ടെലിമെട്രി കൺസോൾ',
      heading: 'കീപാഡിൽ വോൾട്ടേജും ആംപ്സും നൽകുക. കറന്റ് ലൈവായി കാണുക.',
      subtitle: 'കീപാഡിൽ ആവശ്യമുള്ള വോൾട്ടേജ് ടൈപ്പ് ചെയ്ത് OK അമർത്തുക, വിവിധ ലോഡുകളിൽ ഓം നിയമം പരിശോധിക്കുക.',
      scanBtn: 'ESP ഉപകരണം തിരയുക',
      regMode: 'റെഗുലേഷൻ മോഡ്',
      power: 'ഔട്ട്പുട്ട് പവർ',
      efficiency: 'ബക്ക് കാര്യക്ഷമത',
      temp: 'താപനില',
      presetsTitle: 'ESP32-ലേക്ക് BLE റെയിൽ പ്രീസെറ്റ് അയയ്ക്കുക',
      loadTitle: 'കണക്റ്റഡ് ബെഞ്ച് ലോഡ്',
    },
    calculators: {
      kicker: '02. ഇലക്ട്രോണിക്സ് ഗണിതവും SI യൂണിറ്റ് കൺവെർട്ടറും',
      heading: 'ഇലക്ട്രോണിക്സ് കാൽക്കുലേറ്ററുകളും യൂണിറ്റ് കൺവെർട്ടറും',
      subtitle: 'വോൾട്ടേജ്, കറന്റ്, വാട്ട്, 555 ടൈമർ, വോൾട്ടേജ് ഡിവൈഡർ, റെസിസ്റ്റർ, LC/RC, എല്ലാ SI യൂണിറ്റ് കൺവെർട്ടറുകളും.',
      tabs: {
        voltage: 'വോൾട്ടേജ്',
        current: 'കറന്റ് (Amps)',
        watts: 'വാട്ട് / പവർ',
        converter: 'യൂണിറ്റ് കൺവെർട്ടർ (SI)',
        timer555: '555 ടൈമർ',
        divider: 'വോൾട്ടേജ് ഡിവൈഡർ',
        resistor: 'റെസിസ്റ്റർ ബാൻഡുകൾ',
        lc: 'LC റെസൊണൻസ്',
        rc_led: 'RC & LED',
      },
    },
    converter: {
      heading: 'എല്ലാ SI & ഇലക്ട്രോണിക്സ് യൂണിറ്റ് കൺവെർട്ടർ',
      subtitle: 'വോൾട്ടേജ് (mV↔V), കറന്റ് (mA↔A), താപനില (°C↔°F↔K), നീളം (cm↔mm), കൂടാതെ 7 SI അടിസ്ഥാന യൂണിറ്റുകളും മാറ്റുക.',
      quickPresets: 'വേഗത്തിലുള്ള മാറ്റങ്ങൾ',
      categoryLabel: 'യൂണിറ്റ് വിഭാഗം',
      valueLabel: 'മൂല്യം നൽകുക',
      fromLabel: 'ഈ യൂണിറ്റിൽ നിന്ന്',
      toLabel: 'ഈ യൂണിറ്റിലേക്ക്',
      swapBtn: 'മാറ്റുക',
      resultLabel: 'ലഭിച്ച ഫലം',
      allUnitsTitle: 'ഈ വിഭാഗത്തിലെ എല്ലാ യൂണിറ്റുകളും',
      siBaseTag: 'SI അടിസ്ഥാന യൂണിറ്റ്',
      formulaLabel: 'കൃത്യമായ ബന്ധം',
    },
    diagrams: {
      kicker: '03. ഇന്ററാക്ടീവ് ഫിസിക്സ്, ഡെമോകൾ & സമവാക്യങ്ങൾ',
      heading: 'പ്രവർത്തന ഡെമോകളും സമവാക്യങ്ങളും',
      subtitle:
        'കപ്പാസിറ്റർ, LED, ബാറ്ററി, DC മോട്ടോർ എന്നിവ എങ്ങനെ പ്രവർത്തിക്കുന്നുവെന്ന് ലൈവായി കാണുക; കൂടാതെ ഇൻഡക്ടർ, വയർ കാന്തിക മണ്ഡലം, RC, ബക്ക് എന്നിവയും.',
      tabs: {
        inductor: 'ഇൻഡക്ടർ & ബാക്ക്-EMF',
        wire_field: 'വയർ കാന്തിക മണ്ഡലം',
        rc_transient: 'RC ചാർജ് & ഡിസ്ചാർജ്',
        buck_stage: 'ബക്ക് കൺവെർട്ടർ',
        capacitor: 'കപ്പാസിറ്റർ എങ്ങനെ പ്രവർത്തിക്കുന്നു',
        led: 'LED എങ്ങനെ പ്രവർത്തിക്കുന്നു',
        battery: 'ബാറ്ററി എങ്ങനെ പ്രവർത്തിക്കുന്നു',
        dc_motor: 'DC മോട്ടോർ എങ്ങനെ പ്രവർത്തിക്കുന്നു',
      },
    },
    simulator: {
      kicker: '04. St. Joseph ESP പ്രൊജക്റ്റ് & ഫോൺ കോഡ് സിമുലേറ്റർ',
      heading: 'St. Joseph ESP പ്രൊജക്റ്റും കോഡും ഫോണിൽ തന്നെ പരീക്ഷിക്കുക',
      subtitle:
        'ഫോണിലെ ടച്ച് KY-023 ജോയ്സ്റ്റിക്ക് & 4×4 കീപാഡ് ഉപയോഗിച്ച് ST7735 160×128 സ്ക്രീൻ പ്രവർത്തിപ്പിക്കുക, അല്ലെങ്കിൽ Test Code on Phone വഴി സ്വന്തം ESP32 കോഡ് റൺ ചെയ്യുക.',
      projectModeBtn: 'St. Joseph ESP V14 (പ്രൊജക്റ്റ്)',
      codeModeBtn: 'ഫോണിൽ കോഡ് പരീക്ഷിക്കുക',
      quickOpenLabel: 'വേഗത്തിൽ തുറക്കുക',
      resetBtn: 'ESP32 റീസെറ്റ്',
      runCodeBtn: 'കോഡ് റൺ ചെയ്യുക',
      pauseBtn: 'താൽക്കാലികമായി നിർത്തുക',
      resumeBtn: 'തുടരുക',
      phoneControlsTitle: 'ഫോണിലെ ടച്ച് ഹാർഡ്‌വെയർ നിയന്ത്രണങ്ങൾ',
      stickClickBtn: 'സ്റ്റിക്ക് ക്ലിക്ക്',
      sensingCardTitle: 'വെർച്വൽ ബെഞ്ച് സെൻസിംഗും ഫോൾട്ട് ടെസ്റ്റും',
      benchVoltLabel: 'ബെഞ്ച് വോൾട്ടേജ് (GPIO36 ഡിവൈഡർ)',
      benchCurrentLabel: 'ബെഞ്ച് കറന്റ് (GPIO39 സെൻസർ)',
      zeroCurrentBtn: 'കറന്റ് സീറോ (കീ A)',
      testFaultBtn: '34V ഫോൾട്ട് പരീക്ഷിക്കുക',
      bleCardTitle: 'BLE കമാൻഡ് & വാർത്താ ടെസ്റ്റർ',
      sendCommandBtn: 'BLE അയയ്ക്കുക',
      controlsSummaryTitle: 'ഫോൺ ടച്ച്, കീബോർഡ് & മൗസ് നിയന്ത്രണങ്ങൾ',
      controlsSummaryDesc:
        'ഫോണിൽ KY-023 ജോയ്സ്റ്റിക്കും 4×4 കീപാഡും ഉപയോഗിക്കുക. കീബോർഡും മൗസും ഉപയോഗിച്ച് കൺസോളിൽ ക്ലിക്ക് ചെയ്ത് Arrow കീകൾ (ജോയ്സ്റ്റിക്ക്), Space/Enter (സ്റ്റിക്ക് ക്ലിക്ക്), 0–9 / A–D / * / # (കീപാഡ്) അല്ലെങ്കിൽ സ്ക്രീനിൽ നേരിട്ട് മൗസ് ക്ലിക്ക് ചെയ്യുക.',
      codeEditorTitle: 'ESP32 ഫോൺ ടെസ്റ്റ് കോഡ് സാൻഡ്‌ബോക്സ് (C++)',
      codeSandboxNote: 'വെർച്വൽ ST7735, കീപാഡ്, ജോയ്സ്റ്റിക്ക്, ADC പിന്നുകളിൽ ബ്രൗസറിൽ പ്രവർത്തിക്കുന്നു.',
      serialMonitorTitle: 'ലൈവ് സീരിയൽ മോണിറ്റർ (115200 baud)',
      clearSerialBtn: 'ലോഗ് മായ്ക്കുക',
      keysOnBadge: 'കീകൾ സജീവം',
      keysOffBadge: 'കീകൾ ഓൺ ആക്കുക',
      addNewCodeBtn: 'പുതിയ കോഡ് ചേർക്കുക',
    },
    analogCircuit: {
      kicker: '04B. കോഡിംഗ് ഇല്ലാത്ത അനലോഗ് സർക്യൂട്ട് സിമുലേറ്റർ',
      heading: 'അനലോഗ് സർക്യൂട്ട് സിമുലേറ്റർ (Normal · Schematic)',
      subtitle:
        'കോഡിംഗ് ഒന്നുമില്ലാതെ അനലോഗ് ഘടകങ്ങളും മൊഡ്യൂളുകളും ഉപയോഗിച്ച് സർക്യൂട്ടുകൾ നിർമ്മിക്കുക. Normal (നേരെയുള്ള 45° വയറുകൾ), IEEE Schematic മോഡുകൾ മാറ്റി പരിശോധിക്കുക.',
      modeNormal: 'Normal',
      modeSchematic: 'Schematic',
      presetsLabel: 'അനലോഗ് പ്രീസെറ്റുകൾ',
      breadboardOn: 'ബ്രെഡ്ബോർഡ് ON',
      breadboardOff: 'ബ്രെഡ്ബോർഡ്',
      runBtn: 'പ്രവർത്തിപ്പിക്കുക',
      pauseBtn: 'നിർത്തുക',
      dischargeCapsBtn: 'കപ്പാസിറ്റർ ഡിസ്ചാർജ്',
      clearBtn: 'മായ്ക്കുക',
      newCircuitBtn: 'പുതിയ സർക്യൂട്ട്',
      canvasModeNormal: 'NORMAL മോഡ് · യഥാർത്ഥ ഘടകങ്ങളും നേരെയുള്ള 45° വയറുകളും',
      canvasModeSchematic: 'SCHEMATIC മോഡ് · സ്റ്റാൻഡേർഡ് IEEE ചിഹ്നങ്ങൾ',
      canvasHint: 'ഘടകങ്ങൾ നീക്കുക · പിന്നുകളിൽ ക്ലിക്ക് ചെയ്ത് വയർ ചെയ്യുക · സ്വിച്ചിൽ ക്ലിക്ക് ചെയ്യുക',
      paletteTitle: 'അനലോഗ് ഘടകങ്ങളും മൊഡ്യൂളുകളും',
      wireColorLabel: 'വയർ നിറം',
      inspectorTitle: 'ഘടക വിവരങ്ങൾ',
      deleteBtn: 'നീക്കം ചെയ്യുക',
      emptyInspector: 'വോൾട്ടേജ്, കറന്റ്, പവർ എന്നിവ പരിശോധിക്കാനോ മൂല്യം മാറ്റാനോ ഏതെങ്കിലും ഘടകത്തിൽ ക്ലിക്ക് ചെയ്യുക.',
      modesGuideTitle: '2 വ്യൂ മോഡുകൾ',
      modeNormalDesc: 'നേരെയുള്ള 45° വയറുകൾ, യഥാർത്ഥ റെസിസ്റ്റർ കളർ ബാൻഡുകൾ, മോട്ടോർ വേഗത, ബ്രെഡ്ബോർഡ് ഓപ്ഷൻ എന്നിവ.',
      modeSchematicDesc: 'സ്റ്റാൻഡേർഡ് IEEE സർക്യൂട്ട് ചിഹ്നങ്ങളും + / − അടയാളങ്ങളും വോൾട്ടേജ് റീഡിംഗുകളും.',
    },
    howToMake: {
      kicker: '05. ഹാർഡ്‌വെയർ നിർമ്മാണവും സോഴ്സ് കോഡും',
      heading: 'നിർമ്മാണ രീതി — St. Joseph ESP',
      subtitle: 'പാർട്ട് 1 USB ബെഞ്ച് വയറിംഗും പവർ-സൈഡ് പാർട്സ് ലിസ്റ്റും കണ്ട ശേഷം ST JOSEPH ESP V14 കോഡ് പരിശോധിക്കുക.',
      hardwareGalleryTitle: 'പാർട്ട് 1 പ്രധാന ഹാർഡ്‌വെയർ മൊഡ്യൂളുകൾ',
      hardwareGallerySubtitle: 'ബന്ധപ്പെട്ട 30-പിൻ ESP32-WROOM DevKit V1 വയറിംഗ് കാണാൻ ഏതെങ്കിലും മൊഡ്യൂൾ പേരിൽ ക്ലിക്ക് ചെയ്യുക.',
      tabs: {
        parts: 'പാർട്സ് ലിസ്റ്റും വയറിംഗും',
        code: 'ESP32 ഫേംവെയർ കോഡ്',
        ble: 'BLE & പിൻ വിവരങ്ങൾ',
      },
    },
    news: {
      kicker: '06. ലൈവ് ന്യൂസ് വയർ · കേരളം · ഇന്ത്യ · ലോകം',
      heading: 'കേരളം, ഇന്ത്യ & അന്താരാഷ്ട്ര വാർത്തകൾ',
      subtitle: 'പ്രാദേശിക, ദേശീയ, അന്താരാഷ്ട്ര വാർത്തകൾ വായിച്ച് St. Joseph ESP സ്ക്രീനിലേക്ക് അയയ്ക്കുക.',
      local: 'പ്രാദേശികം',
      national: 'ദേശീയം',
      international: 'അന്താരാഷ്ട്രം',
      localSub: 'പ്രാദേശികം',
      nationalSub: 'ദേശീയം',
      internationalSub: 'ലോക വാർത്തകൾ',
      country: 'രാജ്യം',
      loadLocal: 'ലോഡ് ചെയ്യുക',
      refresh: 'പുതുക്കുക',
      keralaRegions: 'കേരള മേഖലകൾ:',
      stories: 'വാർത്തകൾ',
      leadStory: 'പ്രധാന വാർത്ത',
      readArticle: 'പൂർണ്ണ വാർത്ത വായിക്കുക',
      sendBle: 'ESP32-ലേക്ക് അയയ്ക്കുക (BLE)',
      copyNews: 'NEWS പകർത്തുക:',
      copied: 'പകർത്തി',
      top4: 'ആദ്യ 4',
      clear: 'മായ്ക്കുക',
    },
    gemini: {
      kicker: '07. എഞ്ചിനീയറിംഗ് ചോദ്യോത്തരം · Gemini',
      heading: 'സമവാക്യങ്ങൾ, സർക്യൂട്ടുകൾ, St. Joseph ESP എന്നിവയെക്കുറിച്ച് ചോദിക്കുക',
      subtitle: 'റെസിസ്റ്റർ മൂല്യങ്ങൾ, ഇൻഡക്ടർ, കാന്തിക മണ്ഡലം, 555 ടൈമർ, അല്ലെങ്കിൽ St. Joseph ESP സംബന്ധിച്ച സംശയങ്ങൾ ചോദിക്കാം.',
      suggested: 'നിർദ്ദേശിച്ച ചോദ്യങ്ങൾ',
      inputLabel: 'നിങ്ങളുടെ സാങ്കേതിക ചോദ്യം',
      submit: 'ജെമിനിയോട് ചോദിക്കുക',
      sending: 'അയയ്ക്കുന്നു...',
    },
    more: {
      kicker: '08. കൂടുതൽ വിവരങ്ങൾ · Aaron Joseph Electronics',
      heading: 'കൂടുതൽ വിവരങ്ങളും ബ്രാൻഡ് ഫയലുകളും',
      subtitle: 'AJE ലോഗോ SVG ഡൗൺലോഡും ഡിസൈൻ വിവരങ്ങളും.',
      logoTitle: 'Aaron Joseph Electronics ലോഗോയും ഡിസൈനും',
      logoDesc: 'ലോഗോ SVG ഡൗൺലോഡ് ചെയ്യുകയോ ഡിസൈൻ ആർക്കൈവ് തുറക്കുകയോ ചെയ്യുക.',
      downloadSvg: 'SVG ഡൗൺലോഡ്',
      viewLogo: 'ലോഗോയും ഡിസൈനും കാണുക',
      hideLogo: 'ലോഗോയും ഡിസൈനും മറയ്ക്കുക',
    },
    footer: {
      overview: 'ആമുഖം',
      more: 'കൂടുതൽ',
      languageLabel: 'വെബ്സൈറ്റ് ഭാഷ',
    },
  },
  hi: {
    nav: {
      console: 'V & A कंसोल',
      calculators: 'कैलकुलेटर',
      diagrams: 'डायग्राम',
      analogCircuit: 'एनालॉग सिम',
      simulator: 'प्रोजेक्ट सिम',
      howToMake: 'कैसे बनाएं',
      news: 'समाचार',
      askGemini: 'Gemini से पूछें',
    },
    hero: {
      kicker: 'Aaron Joseph Electronics · St. Joseph ESP',
      headline: 'स्मार्ट ESP32 वेरिएबल DC पावर, कैलकुलेटर और लाइव सर्किट डेमो।',
      descriptionPrefix: '',
      descriptionMiddle: '—',
      descriptionSuffix:
        'कीपैड-नियंत्रित वेरिएबल DC पावर सप्लाई और लाइव BLE टेलीमेट्री के साथ वोल्टेज, करंट, वॉट, 555 टाइमर, सभी SI यूनिट कन्वर्टर, फोन पर चलने वाला St. Joseph ESP प्रोजेक्ट व कोड सिम्युलेटर, 30-पिन ESP32 वायरिंग और केरल, भारत व विश्व के समाचार एक साथ लाता है।',
      ctaCalculators: 'कैलकुलेटर व यूनिट कन्वर्टर',
      ctaSimulator: 'प्रोजेक्ट सिम्युलेटर',
      ctaNews: 'केरल व विश्व समाचार',
      ctaDiagrams: 'डेमो व डायग्राम',
      workbenchTitle: 'St. Joseph ESP वर्कबेंच',
      workbenchSubtitle: 'Aaron Joseph Electronics इंटरैक्टिव सूट',
      cardConsoleTitle: '01. St. Joseph ESP कंसोल',
      cardConsoleDesc: 'कीपैड से वोल्टेज/एम्प्स नियंत्रण, लाइव BLE ट्रेस और CC/CV सुरक्षा।',
      cardCalcTitle: '02. कैलकुलेटर व SI यूनिट कन्वर्टर',
      cardCalcDesc: 'वोल्टेज, करंट, वॉट, 555 टाइमर और सभी SI यूनिट कन्वर्टर (mV↔V, mA↔A, °C/°F/K, cm↔mm)।',
      cardDiagTitle: '03. वर्किंग डेमो व डायग्राम',
      cardDiagDesc: 'कैपेसिटर, LED, बैटरी, DC मोटर, इंडक्टर बैक-EMF, वायर चुंबकीय क्षेत्र, RC और बक।',
      cardBuildTitle: '04. प्रोजेक्ट सिम्युलेटर व कोड टेस्ट',
      cardBuildDesc: 'फोन पर टच जॉयस्टिक व 4×4 कीपैड से St. Joseph ESP V14 और अपना कोड चलाकर देखें।',
      cardNewsTitle: '06. लाइव न्यूज़ वायर · केरल, भारत व अंतर्राष्ट्रीय',
      cardNewsDesc: 'स्थानीय (केरल), राष्ट्रीय (भारत) और अंतर्राष्ट्रीय समाचार पढ़ें और ESP32 स्क्रीन पर भेजें।',
      specVoltage: 'वेरिएबल वोल्टेज',
      specVoltageDetail: '10 mV कीपैड स्टेप',
      specCurrent: 'करंट सीमा',
      specCurrentDetail: 'ESP32 मॉनिटरिंग · CC / CV',
      specCalculators: 'कैलकुलेटर व यूनिट',
      specCalculatorsValue: '9 टूल्स + 15 SI',
      specCalculatorsDetail: 'V, I, W, 555, सभी SI यूनिट',
      specDiagrams: 'लाइव डेमो',
      specDiagramsValue: '8 मॉडल',
      specDiagramsDetail: 'कैपेसिटर, LED, बैटरी, मोटर',
    },
    console: {
      kicker: '01. लाइव वोल्टेज, एम्प्स व BLE टेलीमेट्री कंसोल',
      heading: 'कीपैड से वोल्टेज और एम्प्स सेट करें। करंट लाइव देखें।',
      subtitle: 'कीपैड पर लक्ष्य वोल्टेज टाइप करें, OK दबाएं और अलग-अलग लोड पर ओम के नियम की जांच करें।',
      scanBtn: 'ESP डिवाइस स्कैन करें',
      regMode: 'रेगुलेशन मोड',
      power: 'आउटपुट पावर',
      efficiency: 'बक दक्षता',
      temp: 'तापमान',
      presetsTitle: 'ESP32 पर रिमोट BLE रेल प्रीसेट भेजें',
      loadTitle: 'कनेक्टेड बेंच लोड',
    },
    calculators: {
      kicker: '02. इलेक्ट्रॉनिक्स गणित व SI यूनिट कन्वर्टर',
      heading: 'इलेक्ट्रॉनिक्स कैलकुलेटर व यूनिट कन्वर्टर',
      subtitle: 'वोल्टेज, करंट, वॉट, 555 टाइमर, वोल्टेज डिवाइडर, रेसिस्टर, LC/RC और सभी SI यूनिट का कन्वर्टर।',
      tabs: {
        voltage: 'वोल्टेज',
        current: 'करंट (Amps)',
        watts: 'वॉट / पावर',
        converter: 'यूनिट कन्वर्टर (SI)',
        timer555: '555 टाइमर',
        divider: 'वोल्टेज डिवाइडर',
        resistor: 'रेसिस्टर बैंड',
        lc: 'LC रेजोनेंस',
        rc_led: 'RC और LED',
      },
    },
    converter: {
      heading: 'सभी SI व इलेक्ट्रॉनिक्स यूनिट कन्वर्टर',
      subtitle: 'वोल्टेज (mV↔V), करंट (mA↔A), तापमान (°C↔°F↔K), लंबाई (cm↔mm) और सभी 7 SI मूल इकाइयां बदलें।',
      quickPresets: 'त्वरित रूपांतरण',
      categoryLabel: 'यूनिट श्रेणी',
      valueLabel: 'मान दर्ज करें',
      fromLabel: 'इस यूनिट से',
      toLabel: 'इस यूनिट में',
      swapBtn: 'अदला-बदली',
      resultLabel: 'परिवर्तित परिणाम',
      allUnitsTitle: 'इस श्रेणी की सभी इकाइयां',
      siBaseTag: 'SI मूल इकाई',
      formulaLabel: 'सटीक संबंध',
    },
    diagrams: {
      kicker: '03. इंटरैक्टिव फिजिक्स, डेमो व समीकरण',
      heading: 'वर्किंग डेमो और मुख्य समीकरण',
      subtitle:
        'कैपेसिटर, LED, बैटरी और DC मोटर कैसे काम करते हैं लाइव देखें, साथ ही इंडक्टर बैक-EMF, वायर चुंबकीय क्षेत्र, RC और बक स्टेज।',
      tabs: {
        inductor: 'इंडक्टर व बैक-EMF',
        wire_field: 'तार का चुंबकीय क्षेत्र',
        rc_transient: 'RC चार्ज व डिस्चार्ज',
        buck_stage: 'बक कन्वर्टर लूप',
        capacitor: 'कैपेसिटर कैसे काम करता है',
        led: 'LED कैसे काम करता है',
        battery: 'बैटरी कैसे काम करती है',
        dc_motor: 'DC मोटर कैसे काम करती है',
      },
    },
    simulator: {
      kicker: '04. St. Joseph ESP प्रोजेक्ट व फोन कोड सिम्युलेटर',
      heading: 'St. Joseph ESP प्रोजेक्ट और कोड को सीधे अपने फोन पर चलाकर देखें',
      subtitle:
        'फोन पर टच KY-023 जॉयस्टिक व 4×4 कीपैड से असली ST7735 160×128 स्क्रीन चलाएं, या Test Code on Phone में अपना ESP32 कोड टेस्ट करें।',
      projectModeBtn: 'St. Joseph ESP V14 (प्रोजेक्ट)',
      codeModeBtn: 'फोन पर कोड टेस्ट करें',
      quickOpenLabel: 'सीधे स्क्रीन खोलें',
      resetBtn: 'ESP32 रीसेट',
      runCodeBtn: 'कोड चलाएं',
      pauseBtn: 'रोकें',
      resumeBtn: 'जारी रखें',
      phoneControlsTitle: 'फोन पर टच हार्डवेयर कंट्रोल',
      stickClickBtn: 'स्टिक क्लिक',
      sensingCardTitle: 'वर्चुअल बेंच सेंसिंग व फॉल्ट इनपुट',
      benchVoltLabel: 'बेंच वोल्टेज (GPIO36 डिवाइडर)',
      benchCurrentLabel: 'बेंच करंट (GPIO39 सेंसर)',
      zeroCurrentBtn: 'करंट ज़ीरो (कुंजी A)',
      testFaultBtn: '34V फॉल्ट टेस्ट करें',
      bleCardTitle: 'BLE कमांड व समाचार टेस्टर',
      sendCommandBtn: 'BLE भेजें',
      controlsSummaryTitle: 'फोन टच, कीबोर्ड व माउस कंट्रोल',
      controlsSummaryDesc:
        'फोन पर KY-023 जॉयस्टिक और 4×4 कीपैड का उपयोग करें। कीबोर्ड व माउस के लिए कंसोल पर क्लिक करें और Arrow कुंजियां (जॉयस्टिक), Space/Enter (स्टिक क्लिक), 0–9 / A–D / * / # (कीपैड) या सीधे स्क्रीन आइकन पर माउस क्लिक करें।',
      codeEditorTitle: 'ESP32 फोन टेस्ट कोड सैंडबॉक्स (C++)',
      codeSandboxNote: 'वर्चुअल ST7735, कीपैड, जॉयस्टिक व ADC पिन के साथ ब्राउज़र में चलता है।',
      serialMonitorTitle: 'लाइव सीरियल मॉनिटर (115200 baud)',
      clearSerialBtn: 'लॉग साफ़ करें',
      keysOnBadge: 'कीबोर्ड चालू',
      keysOffBadge: 'कीबोर्ड ऑन करें',
      addNewCodeBtn: 'नया कोड जोड़ें',
    },
    analogCircuit: {
      kicker: '04B. बिना कोडिंग वाला एनालॉग सर्किट सिम्युलेटर',
      heading: 'एनालॉग सर्किट सिम्युलेटर (Normal · Schematic)',
      subtitle:
        'बिना किसी कोडिंग के शुद्ध एनालॉग कंपोनेंट्स और मॉड्यूल्स के साथ सर्किट बनाएं। सीधी 45° वायरों वाले Normal और IEEE Schematic मोड में तुरंत बदलें।',
      modeNormal: 'Normal',
      modeSchematic: 'Schematic',
      presetsLabel: 'एनालॉग प्रीसेट्स',
      breadboardOn: 'ब्रेडबोर्ड ON',
      breadboardOff: 'ब्रेडबोर्ड',
      runBtn: 'चलाएं',
      pauseBtn: 'रोकें',
      dischargeCapsBtn: 'कैपेसिटर डिस्चार्ज',
      clearBtn: 'साफ़ करें',
      newCircuitBtn: 'नया सर्किट',
      canvasModeNormal: 'NORMAL व्यू · वास्तविक कंपोनेंट्स और सीधी 45° वायरें',
      canvasModeSchematic: 'SCHEMATIC व्यू · IEEE / IEC प्रतीक',
      canvasHint: 'पुर्जे खींचें · वायर जोड़ने के लिए पिन क्लिक करें · स्विच टॉगल करें',
      paletteTitle: 'एनालॉग कंपोनेंट्स और मॉड्यूल (बिना कोडिंग)',
      wireColorLabel: 'तार का रंग',
      inspectorTitle: 'कंपोनेंट इंस्पेक्टर',
      deleteBtn: 'हटाएं',
      emptyInspector: 'वोल्टेज, करंट या पावर देखने और मान बदलने के लिए किसी भी पुर्जे या तार को चुनें।',
      modesGuideTitle: '2 व्यू मोड',
      modeNormalDesc: 'सीधी 45° एंगल्ड वायरें, रेसिस्टर कलर बैंड, कैपेसिटर चार्ज, घूमती मोटर और वैकल्पिक ब्रेडबोर्ड।',
      modeSchematicDesc: 'इंजीनियरिंग ब्लूप्रिंट ग्रिड पर मानक IEEE प्रतीक, + / − पिन और नोड वोल्टेज।',
    },
    howToMake: {
      kicker: '05. हार्डवेयर निर्माण व सोर्स कोड',
      heading: 'कैसे बनाएं — St. Joseph ESP',
      subtitle: 'पार्ट 1 USB बेंच वायरिंग और पावर-साइड पार्ट्स सूची से शुरू करें, फिर पूरा ST JOSEPH ESP V14 कोड देखें।',
      hardwareGalleryTitle: 'पार्ट 1 मुख्य हार्डवेयर मॉड्यूल',
      hardwareGallerySubtitle: 'नीचे इसकी 30-पिन ESP32-WROOM DevKit V1 वायरिंग देखने के लिए किसी भी मॉड्यूल के नाम पर क्लिक करें।',
      tabs: {
        parts: 'पार्ट्स सूची व वायरिंग',
        code: 'ESP32 फर्मवेयर कोड',
        ble: 'BLE व पिनआउट संदर्भ',
      },
    },
    news: {
      kicker: '06. लाइव न्यूज़ वायर · केरल · भारत · विश्व',
      heading: 'केरल, भारत और अंतर्राष्ट्रीय समाचार',
      subtitle: 'स्थानीय, राष्ट्रीय और अंतर्राष्ट्रीय खबरें पढ़ें और उन्हें सीधे St. Joseph ESP की NEWS स्क्रीन पर भेजें।',
      local: 'स्थानीय',
      national: 'राष्ट्रीय',
      international: 'अंतर्राष्ट्रीय',
      localSub: 'स्थानीय',
      nationalSub: 'राष्ट्रीय',
      internationalSub: 'विश्व समाचार',
      country: 'देश',
      loadLocal: 'लोड करें',
      refresh: 'रिफ्रेश',
      keralaRegions: 'केरल क्षेत्र:',
      stories: 'खबरें',
      leadStory: 'मुख्य खबर',
      readArticle: 'पूरा लेख पढ़ें',
      sendBle: 'ESP32 पर भेजें (BLE)',
      copyNews: 'NEWS कॉपी करें:',
      copied: 'कॉपी हुआ',
      top4: 'शीर्ष 4',
      clear: 'साफ़ करें',
    },
    gemini: {
      kicker: '07. इंजीनियरिंग प्रश्नोत्तर · Gemini',
      heading: 'समीकरण, सर्किट या St. Joseph ESP के बारे में पूछें',
      subtitle: 'रेसिस्टर, इंडक्टर बैक-EMF, चुंबकीय क्षेत्र, 555 टाइमर या St. Joseph ESP BLE टेलीमेट्री के बारे में प्रश्न पूछें।',
      suggested: 'सुझाए गए प्रश्न',
      inputLabel: 'आपका तकनीकी प्रश्न',
      submit: 'Gemini से पूछें',
      sending: 'भेजा जा रहा है...',
    },
    more: {
      kicker: '08. अधिक · Aaron Joseph Electronics',
      heading: 'अधिक और ब्रांड संसाधन',
      subtitle: 'वैकल्पिक ब्रांड संसाधन तथा AJE लोगो व डिज़ाइन आर्काइव।',
      logoTitle: 'Aaron Joseph Electronics लोगो व डिज़ाइन',
      logoDesc: 'AJE SVG लोगो डाउनलोड करें या ज्यामिति और फ़िनिश आर्काइव खोलें।',
      downloadSvg: 'SVG डाउनलोड करें',
      viewLogo: 'लोगो व डिज़ाइन देखें',
      hideLogo: 'लोगो व डिज़ाइन छिपाएं',
    },
    footer: {
      overview: 'परिचय',
      more: 'अधिक',
      languageLabel: 'वेबसाइट की भाषा',
    },
  },
};

export function normalizeAppLanguage(raw?: string | null): AppLanguage {
  if (raw === 'ml' || raw === 'hi' || raw === 'en') return raw;
  return 'en';
}
