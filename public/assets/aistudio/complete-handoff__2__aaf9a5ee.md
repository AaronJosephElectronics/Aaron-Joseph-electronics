# Port City 2 — complete handoff

Use the full current src/main.cpp below as the starting point. Preserve existing features, controls and wiring. Earlier requests below are historical: the latest White Star / Oracle Jewel story replaces any conflicting older plot (especially the debt and bank robbery); retain older gameplay and scene requirements that do not conflict. The brief is a target, not proof that each feature is implemented. Verify against the source and test on the real screen. Keep the old supply disconnected.

Important vehicle distinction: Keep the drivable free-roam car cockpit, seen from behind the wheel, with windshield pillars, mirror, steering wheel and speed display. The story taxi and boat are passenger-only, with first-person views. Cars, vans, trucks and buses should have recognizable front, side and rear art in the 1990–2005 style. Keep Fountain Park with fountains, benches, trees, shrubs and paths in place of the forest.

## Consolidated brief

Copy the brief below into another AI. It describes **Port City 2 as a game for your ESP32**, not a website or a power-supply app. If the AI can read your current `src/main.cpp`, give it that too so it can preserve the city you already built.

# Port City 2 — Complete game brief

## What to build

Make an original first-person exploration and story game called **Port City 2** for an **ESP32 DevKit v1**, a **1.8-inch ST7735 color screen**, a **KY-023 joystick**, and a **4×4 keypad**. Use Arduino C++ in `src/main.cpp` and make it build and deploy in Schematik.

Use original pixel art and simple 3D-style graphics inspired by the atmosphere of early open-world city games. Don’t copy another game’s map, characters, logos, or assets. The city’s cars, buses, trucks, and taxis should look like vehicles from **1990–2005**.

This game replaces the **ST JOSEPH ESP V14 power-supply firmware**. It must not control any relay or power output. **Keep the old power-supply hardware disconnected during game testing. Power the ESP32 by USB.**

## Controls and presentation

- Use the joystick for walking and turning. Use the keypad for interactions, menus, and lift floor selection. If updating my existing project, keep the established controls unless there’s a good reason to change them.
- Press **A** to advance dialogue. Show dialogue over the actual scene, not on a plain screen that hides everything.
- Keep gameplay, missions, and travel in **Jack’s first-person view**. The requested shot facing Jack at his desk is a brief cinematic exception; switch back to his view for the phone interaction and travel.
- Include **New Story Mode** on the title menu. Guide players with short prompts such as “Talk to reception” or “Take the lift to Floor 2.”
- Use **1/2** to switch TV channels and **\*** to leave the hotel TV view. Show these controls on screen.

## Chapter One: The Oracle Jewel — Part 1

**Jack** is a former Nicoran soldier who now works for **White Star**, Nicora’s secret service. **Carlo** is his recruiter and contact. **Port City** is Jack’s former hometown. After he left, the **Red Hand**, a wealthy and powerful mafia, came to control much of the city, particularly the docks.

### Scene 1 — The box TV

Open on an early-2000s box television as Jack flips through channels. Let the player see actual presenters, studio furniture, and graphics inside the TV image.

Channel 8 interrupts with breaking news: **the Oracle Jewel, Nicora’s national treasure, has been stolen. Authorities say they suspect the Red Hand.** At this point the broadcast doesn’t know the jewel is a duplicate.

### Scene 2 — Jack’s room

Cut briefly to face Jack at his desk. Behind him is a **green-and-white striped wall**. Put loose papers, pens and other stationery, and a **landline phone** on the desk.

Jack must **not look blue**. Use warm natural skin colors and a neutral charcoal or olive jacket. Draw his head, hair, and body shape, but **no eyes, nose, or mouth**. The people should look human through their proportions, poses, and clothes, not facial details.

### Scene 3 — Carlo’s call

The landline rings. Jack answers, and the player presses **A** to continue through Carlo’s dialogue. The call must explain:

1. The **real Oracle Jewel is safe in Nicora**. The stolen object is a duplicate.
2. Because of a mix-up, the duplicate contains a **hard drive holding White Star’s sensitive files and secret projects**.
3. Carlo thinks the duplicate was taken to **Port City**, Jack’s old hometown, where the Red Hand has gained control since Jack left.
4. Jack must recover it quickly. If the Red Hand opens the duplicate and reads the drive, **White Star could be ruined**.

Do not bring back the old debt or bank-robbery plot.

### Scene 4 — Arrival and Sunset Hotel

1. Begin Jack’s arrival **on a boat approaching the port**, seen from his eyes. An NPC captain drives. Jack is a passenger and cannot steer.
2. When the boat docks, give control back to the player. Jack walks to a **taxi stand near the port** and gets into a taxi.
3. An NPC drives the taxi through the city to **Sunset Hotel**. The player watches from inside; Jack does not drive.
4. Inside the hotel, show a furnished lobby with a reception desk, an attendant, seated guests, and people standing or talking.
5. Jack asks the receptionist for a room and receives the **key to Room 15 on Floor 2**. Let the player choose the floor in the lift.
6. Each guest floor should have **20 numbered, player-sized rooms**, not just a row of painted doors. Reuse room layouts where needed to fit ESP32 memory. The existing version only has one new 20-room guest floor; treat multiple guest floors as a requirement, not as something already finished.
7. Room 15 has a bed, desk, chair, a separate bathroom, a window, and a working TV. Let Jack walk around, see the furniture, and change TV channels.

**Reaching Room 15 ends Part 1.** Keep the room and TV usable. Do not reveal where the duplicate is, recover it, or invent the next story scene.

## TV channels

Use the same working channels on the opening box TV and Room 15’s TV. Give **every** channel its own colorful early-2000s local-TV set, not a black background:

| Channel | What the player sees |
|---|---|
| **Channel 8 News** | Two anchors at a studio desk, warm wall panels, a city skyline, a station logo, and a colored **BREAKING NEWS** banner. Dress the anchors in green and muted plum, not blue. |
| **Weather** | A presenter beside a forecast board with sun and cloud icons, temperatures, and a colored forecast banner. |
| **Traffic** | A presenter beside a road map with crossings, route markings, and a **Port Road Report** banner. |

Presenters should have distinct outfits, skin tones, and silhouettes. Don’t draw eyes, noses, or mouths. If Jack or the anchors still look blue on the physical TFT, first show a **red/green/blue color test**. If red and blue are swapped across the whole screen, check the display’s RGB/BGR setting. If only the characters look blue, fix their palette instead. Don’t blindly change the entire screen’s colors.

## City and enterable buildings

Keep the original city and all ten original enterable buildings:

**Port Diner, Auto Garage, City Bank, Police Station, Dock Warehouse, Civic Palace, Skyline Offices, Sunset Hotel, Port Terminal, and Corner Cafe.**

Expand the city with **Eastside Towers, a freight district, residential blocks, Riverside Gardens, and two road crossings over the East River**. These five new Eastside buildings must be genuinely enterable:

**Eastside Café, River Watch, Eastside Motor Club, Eastside Offices, and Riverside Hotel.**

Make the city feel like a place Jack could walk through. Use different façade colors and materials instead of making the whole city blue. Set one consistent scale for player height, NPCs, doors, windows, floors, streets, and vehicles. A window should read as a real window, not a one-pixel dot beside a giant player. Use real-world building references for proportions.

Inside, use walls, doors, partitions, paint colors, and patterns that suit each location. Give enterable buildings furnished interiors, occupants, conversations, and working doors. Where buildings have multiple floors, give their lifts selectable, named destinations.

- **Offices:** desks, computers, workers, people talking, and water coolers.
- **Cafés and diners:** tables and chairs, the ability to sit, waiter service, and food menus with prices.
- **Hotels:** lobbies, attendants, guests, numbered guest rooms, beds, desks or tables, chairs, bathrooms, and computers where appropriate.
- **People:** player-sized bodies with arms and legs. Vary clothes with colored shirts and trousers, T-shirts, stripes, belts, and visible buckles where the screen resolution allows. Use poses to distinguish seated people, staff, pedestrians, and groups talking.

## Existing mission material to preserve

The government is pursuing the Red Hand, but some local police are afraid to help and others secretly work with the gang. Jack eventually earns the trust of rival groups and local authorities while learning how the Red Hand took over the docks. Show gang members, civilians, and authorities during missions.

Preserve the existing route and contacts for later use: **police contacts → Maya at Eastside Café → Officer Reed at River Watch → Eastside Motor Club → Eastside Offices → Riverside Hotel → the Riverside Crew begins to trust Jack.** Don’t force this chain to start when Jack reaches Room 15. I’ll provide the next story scenes. The Oracle Jewel mystery remains unresolved at the end of Chapter One.

## Wiring to keep

| Part | Connections |
|---|---|
| **ST7735 TFT** | VCC and BLK → 3V3; GND → GND; SCK → GPIO18; MOSI → GPIO23; **CS → GPIO4**; DC → GPIO16; RST → GPIO17 |
| **4×4 keypad** | R1–R4 → GPIO32, 33, 21, 22; C1–C4 → GPIO13, 14, 25, 26, in that order |
| **KY-023 joystick** | Supply pin (marked `+5V` on the module) → **3V3**, not 5V; GND → GND; VRX → GPIO34; VRY → GPIO35; SW → GPIO27 |

## How to implement and test it

1. **Read the existing firmware first.** Keep the working screen driver, input handling, and city features unless there’s a reason to change them. Don’t fix one scene by deleting another.
2. **Use compact maps and reusable rooms.** Render only the active street or interior. Store art, dialogue, and maps in the firmware. Reuse furniture and corridor layouts rather than storing a separate full map for each hotel room.
3. **Track story progress explicitly.** Keep track of arrival, the taxi ride, the room key, the lift destination, and entry into Room 15. Prevent the player from steering scripted rides or skipping required interactions by accident.
4. **Keep controls responsive.** Space out keypad presses so one tap of **A** advances only one line. Redraw when the view or on-screen content changes. Keep text readable on the small display.
5. **Build and test in order:** color test → opening TV and all channels → Jack and Carlo’s call → boat arrival → taxi → hotel reception → lift → Room 15 and its TV. Then walk through the old and new districts, cross both bridges, and try every enterable building.
6. **Report what was actually verified.** Compiling is not the same as testing on the ESP32. After a successful build, keep the supply hardware disconnected, check the wiring, plug in USB, and press **Deploy** in Schematik.


## Original game instructions (verbatim, oldest first)

### Request 949

So are the propotions righ like look i thig the buldigs are to small ok right and can you enter them if not do that come near a dore ade pres a butten to enter it and look when enterig the buldig i shuld be able to see all the walls and srts and benches and all the details ok so like a low poly thig ok and add a car interior so when you are drivig the car ok and add a part insted of the forest and with fountains and benches and trees and thurebs and keep everything in pixal art form ok

### Request 951

And when i go inside a buldig the game shuld load all the wals and the furneturs in the bulding and this game replaces the  st Joseph esp code ok that exhibition is finished ok and also add a fron back side fir cars and also add trucks ok and oter wechels with fron side and back ok and with people with armsbxnd legs and differt coustumes and the same size as the player and in each buldig for example if thete is a offic buldig tje first rom is the repction the thete ate some people in it and a office attendant and you can talk to the attrnd and for differt flowers you go the the lift and you are met with differt butteo of differt level you click one of the and you go to that leve and if this a bank there are people in the lineband a bank attende and you canbspeak with the so like  real life ok and add a cut seen of the startig and for the missions ok

### Request 953

Add that to all the enterible buldigs ok so what are the enterible buldigs in the game right now

### Request 955

Ok so there shuld be people in them ok with differt coustumes like different colourerd shruts and pants and belts and t shurts and oter coutstumes ok and for the cafa you sit on a tabe and a water comes to you and a meany screen pops up and the food items come up and there orices and the the tabkes in the cafa its a  bigh table with 4 chairs from the side viuse its a side of a tanke and the chais side and when you sit on it thits the the top of the tabke like when you sit on a axual table and in a dinere tits a Small table with 2 chairs and some big tables ok with the same visuals as the cafa and this is same for all food realeyed buldings ok and hitels the loby whith skme people siting and attendes and you take the lift go gl to your flore and there is a row of rokms and you find your rokms this room has a bed a table a bath room and a chair with s coputer and all of there are in 3d ray scatig thig so like irl ok in the office the same but with the flowres bebig offices and what you find in a real office people in there places and coumputs and some taltinkg and stang by the coler

### Request 957

And increse the map area like it shuld have a gta 4 or 3 like maps with its buldings and can you add a cut seen to the startigh and for the missions it csn all be in first person ok

### Request 959

Look at lead 5 bulding in the gta inspried thig thosuld be enterable oter wide it only the main city and the oter city are only a paintig so at les 5 bulding in the new sector shuld be entrrible and the missions you csn see differt gangs or people or athorites to do differt missions on now what is the story of the game

### Request 961

Ok this it not that real so lets say a big mafia ran the port city before jack came (the player) they where very power full and rich they seazed the oracel jewl the moust expencive jewel of nicora (a country ) its leadr sent jack to reter the Nation tresur jack finds that the fifeya is in a city names port city he new this place as he formerdely lived here befor the mafia came the mafia is under persut but the government so you try to team up with the local police but you find out moust of them are to scard and some aer a part of the gang so you team up rivle gangs and yo do missions to gain trust  and side by side by side learn about them the rest of the story i will given

### Request 963

ok mso ouy are jack  a former militery solger and now workig for tyhe nico ran whit star the secret ser vice of nicora  

seen 1 

a 2oos box tv  jack is cosrileig thorygh chanals  in the the neqwsw it ok so thooda barkig news oracle jews has be stole athor5tis say this moust likiely thr red hand a mafiea   

seen 2 

camaea changes to facif jack 

souroindigs

a green whit striped wall a table in from of jack with apaper here and there nad stationaly and a land phone 


seeen 3 a csll cams from the phone its from carlo you recruter hes explais that the real jewl is in nicora th one that was soytlen is a duplicat but it has a hard dis it it which has all the information and secrent projects nad file anout the white starit was a mix up it mout likealy ipoet    city the pro tha go nis home town and after he left it the town tyhe red hand cam unde control of it  so you need to get that object as quicky as possible oter wise if they open it and find the hard dis and open it the white star is doomed 

seen 4

jack gose to port city

prompots

he is enterig via boat ok  so the firt seen shul be him on a boat and reachig the port ik and the bota is controle buy anoter p[erson so we dont contrle it and after reachig the [port we need to go to a taxi stan nere the port we get in and again we are not contriloig the taxi ok and we go to sunset hotle inj it the loby there are people in it  and you ask the re reptiones toge get a roome and he gives you a key you take the elivator go get to your flore each flore has 20 rooms and yours its 15 you go to the room and in it is a bed annd desk and bath room and a window and a workig tv jou can use irt to go throug chanlea ok and that ia part 1 of chapert 1 oik 


vichles 

cars bus trucks 

theem 1990 to 2005 


corrections 

each buldig has a differt colour ok not blue like in thew simulation and they shuld mhave propotionat size ok not like the buldigs have a window of 1 pixes and ypou apper as ajient nmo wach shoul have propotionat windows ok so you can look fopr example buldings fromthe intywer ned ok and the interious should have walls and differet paintihjs or pattersns ok and each shuld have propotional interiour ok

### Request 965

ok why is jack blude and add axula ancores to the news and people t it ok like real life and we nont nee any eye or nose or mouit ok it shuld look jouisyt like real life

### Request 967

Ok look the anchor is asli in blue fix that and add a littel colour to the news chanal not joust black ok like in real fife a ok just do it ayou find it in real life ok

### Request 969

Ok do that news back broug and oter with oter chanals ok and jack is still very blue ok change it

## Current build and wiring files

### platformio.ini

```
[env]
framework = arduino
lib_deps =
```

### board.yaml

```
board: esp32
requested: ESP32 DevKit v1
```

### parts.yaml

```
# tft: ST7735 1.8 inch TFT SPI Display, pins: VCC(power) GND(ground) SCK(spi) MOSI(spi) MISO(spi) CS(spi) DC(digital) RST(digital) BLK(digital)
# keypad: 4x4 Matrix Keypad, pins: R1(digital) R2(digital) R3(digital) R4(digital) C1(digital) C2(digital) C3(digital) C4(digital)
# joystick: PS2 Joystick Module (KY-023), pins: GND(ground) +5V(power) VRX(analog) VRY(analog) SW(digital)
- id: tft
  catalog: st7735-18-tft-spi-display
- id: keypad
  catalog: 4x4-matrix-keypad
- id: joystick
  catalog: ky-023-joystick-module
```

### wiring.yaml

```
- tft.VCC -> 3V3
- tft.GND -> GND
- tft.SCK -> GPIO18
- tft.MOSI -> GPIO23
- tft.CS -> GPIO4
- tft.DC -> GPIO16
- tft.RST -> GPIO17
- tft.BLK -> 3V3
- keypad.R1 -> GPIO32
- keypad.R2 -> GPIO33
- keypad.R3 -> GPIO21
- keypad.R4 -> GPIO22
- keypad.C1 -> GPIO13
- keypad.C2 -> GPIO14
- keypad.C3 -> GPIO25
- keypad.C4 -> GPIO26
- joystick.+5V -> 3V3
- joystick.GND -> GND
- joystick.VRX -> GPIO34
- joystick.VRY -> GPIO35
- joystick.SW -> GPIO27
```

### assembly.yaml

```
- step: 1
  title: Disconnect power first
  description: Unplug USB before changing wires. Disconnect the exhibition supply, relay and sensors. Use only the ESP32, display and controls.
  components: []
- step: 2
  title: Keep the TFT wiring
  description: VCC and BLK go to 3V3, GND to GND, SCK to GPIO18 (clock), MOSI to GPIO23 (data), CS to GPIO4 (selection), DC to GPIO16 (command or data) and RST to GPIO17 (reset).
  components:
    - tft
- step: 3
  title: Connect the keypad rows
  description: Connect R1 to GPIO32, R2 to GPIO33, R3 to GPIO21 and R4 to GPIO22. These select each row during scanning. Use the row labels or the pin order established in your working keypad test, not a guessed left-to-right order.
  components:
    - keypad
- step: 4
  title: Connect the keypad columns
  description: Connect C1 to GPIO13, C2 to GPIO14, C3 to GPIO25 and C4 to GPIO26. These detect the pressed button. The keypad needs no separate VCC or GND wire. Press one button at a time.
  components:
    - keypad
- step: 5
  title: Connect the joystick safely
  description: Connect the joystick pin marked +5V to ESP32 3V3, not 5V. Connect GND to GND, VRX to GPIO34 (horizontal position), VRY to GPIO35 (vertical position), and SW to GPIO27 (push button). Keep the existing TFT and keypad wires.
  components:
    - joystick
- step: 6
  title: Launch Port City
  description: Hold the joystick centred, connect USB and press Deploy. Use A or the joystick click to interact and B for the game menu.
  components:
    - tft
    - keypad
    - joystick
```

### power.yaml

```
mode: usb
rationale: Powering the board from USB. Switch to battery from the card if you need it portable.
sourceInstanceId: power_integrated
busVoltage: 3.3
estimatedCurrentMa: 180
integratedPower:
  description: Plug a USB cable into the board.
  label: Powered via USB
```

## Full current firmware — src/main.cpp

```cpp
// /port city 2 code/
#include <Arduino.h>
#include <SPI.h>
#include <math.h>
namespace PortCity {
// Single-file game: function parameters use built-in types for .ino compatibility.
// Shared game types must be available before function declarations.
enum { PED, CAR, COP, MARK, SEATED, BOAT, PILE };
struct Ent {
  float x, y, a, spd, t;
  uint8_t kind, col, dir;
  bool alive, parked;
  int lastTx, lastTy;
};

static void spawnNear(int entityIndex, float minD, float maxD);
static void updatePed(int entityIndex, float dt);
static void updateCar(int entityIndex, float dt);
static void updateCop(int entityIndex, float dt);

// ===================== SETTINGS YOU MAY NEED TO CHANGE =====================
#define TFT_CS   4
#define TFT_DC   16
#define TFT_RST  17
#define SPI_HZ   20000000   // lower to 10000000 if the screen shows garbage
#define MADCTL_VAL    0xA0  // screen direction. If upside down try 0x60
#define BGR_ORDER     1     // correct swapped red/blue on the reported display
#define INVERT_COLORS 0     // set 1 if colors look like a negative
#define COL_OFF 0           // some screens need COL_OFF 2 and ROW_OFF 1 (green tab)
#define ROW_OFF 0

const int JOY_X = 34, JOY_Y = 35, JOY_SW = 27;
const bool INVERT_X = true, INVERT_Y = true;     // reverse both joystick axes for mounted orientation
const byte rowPins[4] = {32, 33, 21, 22};
const byte colPins[4] = {13, 14, 25, 26};
const char keymap[4][4] = {
  {'1', '2', '3', 'A'},
  {'4', '5', '6', 'B'},
  {'7', '8', '9', 'C'},
  {'*', '0', '#', 'D'}
};

// ===================== SCREEN / DRIVER =====================
const int W = 160, H = 128;
const int COLW = 2;
const int NC = W / COLW;
const float FOV = 1.05f;
const float MAXD = 22.0f;
const int FOGR = 177, FOGG = 211, FOGB = 235;
alignas(4) static uint16_t framebuffer[W*H];
static uint16_t* const fb = framebuffer;

static void tftWrite(uint8_t cmd, const uint8_t* d, int n) {
  digitalWrite(TFT_DC, LOW);
  digitalWrite(TFT_CS, LOW);
  SPI.transfer(cmd);
  if (n) { digitalWrite(TFT_DC, HIGH); SPI.writeBytes((uint8_t*)d, n); }
  digitalWrite(TFT_CS, HIGH);
}
#define CMD(c, ...) { const uint8_t _d[] = {__VA_ARGS__}; tftWrite(c, _d, sizeof(_d)); }

static void tftInit() {
  pinMode(TFT_CS, OUTPUT); pinMode(TFT_DC, OUTPUT); pinMode(TFT_RST, OUTPUT);
  digitalWrite(TFT_CS, HIGH);
  digitalWrite(TFT_RST, HIGH); delay(10);
  digitalWrite(TFT_RST, LOW);  delay(20);
  digitalWrite(TFT_RST, HIGH); delay(150);
  SPI.begin(18, -1, 23, -1);
  SPI.beginTransaction(SPISettings(SPI_HZ, MSBFIRST, SPI_MODE0));
  tftWrite(0x01, 0, 0); delay(150);          // software reset
  tftWrite(0x11, 0, 0); delay(150);          // sleep out
  CMD(0xB1, 0x01, 0x2C, 0x2D)
  CMD(0xB2, 0x01, 0x2C, 0x2D)
  CMD(0xB3, 0x01, 0x2C, 0x2D, 0x01, 0x2C, 0x2D)
  CMD(0xB4, 0x07)
  CMD(0xC0, 0xA2, 0x02, 0x84)
  CMD(0xC1, 0xC5)
  CMD(0xC2, 0x0A, 0x00)
  CMD(0xC3, 0x8A, 0x2A)
  CMD(0xC4, 0x8A, 0xEE)
  CMD(0xC5, 0x0E)
  tftWrite(INVERT_COLORS ? 0x21 : 0x20, 0, 0);
  CMD(0x36, MADCTL_VAL | (BGR_ORDER ? 0x08 : 0x00))
  CMD(0x3A, 0x05)                            // 16 bit color
  CMD(0xE0, 0x02, 0x1C, 0x07, 0x12, 0x37, 0x32, 0x29, 0x2D, 0x29, 0x25, 0x2B, 0x39, 0x00, 0x01, 0x03, 0x10)
  CMD(0xE1, 0x03, 0x1D, 0x07, 0x06, 0x2E, 0x2C, 0x29, 0x2D, 0x2E, 0x2E, 0x37, 0x3F, 0x00, 0x00, 0x02, 0x10)
  tftWrite(0x13, 0, 0); delay(10);
  tftWrite(0x29, 0, 0); delay(100);          // display on
}

static void tftFlush() {
  uint8_t a[4] = {(uint8_t)((COL_OFF) >> 8), (uint8_t)(COL_OFF), (uint8_t)((W - 1 + COL_OFF) >> 8), (uint8_t)(W - 1 + COL_OFF)};
  uint8_t b[4] = {(uint8_t)((ROW_OFF) >> 8), (uint8_t)(ROW_OFF), (uint8_t)((H - 1 + ROW_OFF) >> 8), (uint8_t)(H - 1 + ROW_OFF)};
  tftWrite(0x2A, a, 4);
  tftWrite(0x2B, b, 4);
  tftWrite(0x2C, 0, 0);
  digitalWrite(TFT_DC, HIGH);
  digitalWrite(TFT_CS, LOW);
  SPI.writeBytes((uint8_t*)fb, W * H * sizeof(uint16_t));
  digitalWrite(TFT_CS, HIGH);
}

// ===================== DRAWING HELPERS =====================
static inline int imin(int a, int b) { return a < b ? a : b; }
static inline int imax(int a, int b) { return a > b ? a : b; }
static inline float fr(float v) { return v - floorf(v); }

static inline uint16_t pack(int r, int g, int b) {
  if (r < 0) r = 0; else if (r > 255) r = 255;
  if (g < 0) g = 0; else if (g > 255) g = 255;
  if (b < 0) b = 0; else if (b > 255) b = 255;
  uint16_t c = ((r & 0xF8) << 8) | ((g & 0xFC) << 3) | (b >> 3);
  return (uint16_t)((c >> 8) | (c << 8));   // display wants high byte first
}

static void fillRect(int x, int y, int w, int h, uint16_t c) {
  int x1 = imin(x + w, W), y1 = imin(y + h, H);
  x = imax(x, 0); y = imax(y, 0);
  for (int j = y; j < y1; j++) { uint16_t* p = &fb[j * W + x]; for (int i = x; i < x1; i++) *p++ = c; }
}

// tiny 3x5 font, ASCII 32..90 (letters are upper case only)
#define GL(a,b,c,d,e) ((uint16_t)(((a)<<12)|((b)<<9)|((c)<<6)|((d)<<3)|(e)))
static const uint16_t font3x5[59] = {
  GL(0,0,0,0,0), GL(2,2,2,0,2), GL(5,5,0,0,0), GL(5,7,5,7,5), GL(3,6,2,3,6), GL(5,1,2,4,5), GL(2,5,2,5,3), GL(2,2,0,0,0),
  GL(1,2,2,2,1), GL(4,2,2,2,4), GL(5,2,7,2,5), GL(0,2,7,2,0), GL(0,0,0,2,4), GL(0,0,7,0,0), GL(0,0,0,0,2), GL(1,1,2,4,4),
  GL(7,5,5,5,7), GL(2,6,2,2,7), GL(7,1,7,4,7), GL(7,1,7,1,7), GL(5,5,7,1,1), GL(7,4,7,1,7), GL(7,4,7,5,7), GL(7,1,1,1,1), GL(7,5,7,5,7), GL(7,5,7,1,7),
  GL(0,2,0,2,0), GL(0,2,0,2,4), GL(1,2,4,2,1), GL(0,7,0,7,0), GL(4,2,1,2,4), GL(7,1,3,0,2), GL(2,5,7,4,3),
  GL(2,5,7,5,5), GL(6,5,6,5,6), GL(3,4,4,4,3), GL(6,5,5,5,6), GL(7,4,6,4,7), GL(7,4,6,4,4), GL(3,4,5,5,3), GL(5,5,7,5,5), GL(7,2,2,2,7), GL(1,1,1,5,2), GL(5,5,6,5,5), GL(4,4,4,4,7), GL(5,7,7,5,5),
  GL(6,5,5,5,5), GL(2,5,5,5,2), GL(6,5,6,4,4), GL(2,5,5,7,3), GL(6,5,6,5,5), GL(3,4,2,1,6), GL(7,2,2,2,2), GL(5,5,5,5,7), GL(5,5,5,5,2), GL(5,5,7,7,5), GL(5,5,2,5,5), GL(5,5,2,2,2), GL(7,1,2,4,7)
};

static void textS(int x, int y, const char* s, uint16_t col, int sc) {
  for (; *s; s++, x += 4 * sc) {
    int ch = *s;
    if (ch >= 'a' && ch <= 'z') ch -= 32;
    if (ch < 32 || ch > 90) ch = '?';
    uint16_t g = font3x5[ch - 32];
    for (int r = 0; r < 5; r++) {
      int bits = (g >> (12 - 3 * r)) & 7;
      for (int c = 0; c < 3; c++) if (bits & (4 >> c)) fillRect(x + c * sc, y + r * sc, sc, sc, col);
    }
  }
}

static void text(int x, int y, const char* s, uint16_t col) { textS(x, y, s, col, 1); }

// ===================== THE CITY (generated, uses no memory) =====================
const int CITY_SIZE = 256;
// 256x256 tiles. Streets are 4 tiles wide every 8 tiles, blocks of 4x4 between them.
// '.' = free   '#' = border wall   '1'..'4' = buildings   'T' = tree
// D diner, G garage, B bank, P police, W warehouse (docks)
// Door portals preserve the complete exterior and upper floors.
struct Venue { int bx, by; const char* name; uint8_t style; };
static const Venue venues[] = {
 {1,1,"PORT DINER",0}, {3,2,"AUTO GARAGE",1}, {5,4,"CITY BANK",2},
 {2,5,"POLICE STATION",3}, {6,6,"DOCK WAREHOUSE",4},
 {9,2,"CIVIC PALACE",2}, {12,4,"SKYLINE OFFICES",2},
 {9,7,"SUNSET HOTEL",5}, {13,8,"PORT TERMINAL",4}, {2,1,"CORNER CAFE",0},
 {18,15,"EASTSIDE CAFE",0}, {19,14,"RIVER WATCH",3},
 {20,13,"EASTSIDE MOTOR CLUB",1}, {21,12,"EASTSIDE OFFICES",2},
 {22,11,"RIVERSIDE HOTEL",5}
};
constexpr int venueCount = sizeof(venues)/sizeof(venues[0]);
static int indoors = -1, level = 0;
static bool hotelKey, tvOpen;
static int prologue=-1, channel;
static bool hotelFloor(){return indoors==7 && level==1;}
// Indexed in the same order as venues.
static const char* const floorNames[][3] = {
 {"DINING","PRIVATE DINING",nullptr}, {"SERVICE DESK","WORKSHOP",nullptr},
 {"TELLERS","BANK OFFICES",nullptr}, {"FRONT DESK","BRIEFING",nullptr},
 {"DISPATCH","STORAGE",nullptr}, {"RECEPTION","COUNCIL",nullptr},
 {"RECEPTION","OFFICES","MEETINGS"}, {"CHECK IN","GUEST ROOMS","LOUNGE"},
 {"TICKETS","WAITING ROOM",nullptr}, {"COUNTER","UPSTAIRS CAFE",nullptr},
 {"COUNTER","UPSTAIRS CAFE",nullptr}, {"FRONT DESK","BRIEFING",nullptr},
 {"CLUB DESK","WORKSHOP",nullptr}, {"RECEPTION","OFFICES","MEETINGS"},
 {"CHECK IN","GUEST ROOMS","LOUNGE"}
};
static int levels(){return indoors<0?0:floorNames[indoors][2]?3:2;}
static bool seated=false, foodMenu=false;
static int orderItem=-1;
static float standX,standY,standA;
static unsigned long waiterAt;
static bool dining(){return indoors==0 || indoors==9 || indoors==10 || ((indoors==7 || indoors==14) && level==2);}
static bool storyMode = true;
// Seven timber finger piers connected by a shore-side walkway.
static bool river(int x,int y) { return x>=128 && x<144 && (y<124 || y>=128) && (y<188 || y>=192); }
static bool harbour(int x,int y) { return river(x,y) || (x>=112 && x<=125 && y>=64 && y<=79); }
static constexpr int pierRows[]={64,66,68,73,75,77,79};
static bool pier(int x,int y) {
  if(x<112 || x>121 || y<64 || y>79) return false;
  if(x==112) return true;
  for(int row:pierRows) if(y==row) return true;
  return false;
}
static bool water(int x,int y) { return harbour(x,y) && !pier(x,y); }
static float outsideX, outsideY, outsideA;
static bool menuOpen = false, liftOpen = false;
static int menuPage = 0;
static int menuSelection = 0;
static bool startingMenu = true, menuStickReady = false, menuClickReady = false;
static int venueAt(int x, int y) {
 for(int i=0;i<venueCount;i++) if((x>>3)==venues[i].bx && (y>>3)==venues[i].by) return i;
 return -1;
}
// Sidewalks occupy the outer road tiles; the middle two remain traffic lanes.
static bool footpath(int x,int y) {
 int sx=x&7,sy=y&7;
 return x>0 && y>0 && x<CITY_SIZE-1 && y<CITY_SIZE-1 && !harbour(x,y) &&
 ((sx==0 || sx==3) && (sy==0 || sy>=3) ||
  (sy==0 || sy==3) && (sx==0 || sx>=3));
}
static bool cityPark(int x,int y) { return (x>=80 && x<120 && y>=72 && y<112) || (x>=176 && x<224 && y>=160 && y<200); }
static char tile(int x, int y) {
  if (x <= 0 || y <= 0 || x >= CITY_SIZE - 1 || y >= CITY_SIZE - 1) return '#';
  if (indoors >= 0) {
    if(hotelFloor()) {
      if(x<1 || x>49 || y<1 || y>16 || x%5==0 && (y<=6 || y>=11)) return '#';
      int c=x%5;
      if(y==6 || y==11) return c==3?'.':'#';
      if(x==10 && y==8)return 'E';
      int d=y<=5?6-y:y>=12?y-11:0;
      if(d==5 && c==4)return 'Y';
      if(d==2 && c==1)return 'J';
      if(d==3 && c==1)return 'H';
      if(d==5 && c==1)return 'V';
      if(d==4 && c==2)return '#';
      if(d==5 && c==2)return '#';
      if(d==5 && c==3)return 'I';
      if(d==4 && c==4)return 'N';
      return '.';
    }
    if(x<1 || y<1 || x>10 || y>10) return '#';
    int style=venues[indoors].style;
    if(levels()>1 && x==10 && y==8) return 'E';
    if(dining()){
      if(y==2 && x>=3 && x<=7)return 'C';
      for(int tx : {3,7}) for(int ty : {5,8}){
        if(x==tx && y==ty)return 'F';
        if(y==ty && abs(x-tx)==1)return 'H';
        if((indoors!=0 || ty==5) && x==tx && abs(y-ty)==1)return 'H';
      }
      return '.';
    }
    if((indoors==7 || indoors==14) && level==1){
      if(y==6 && x!=2 && x!=5 && x!=8)return '#';
      if(y<=5 && (x==4 || x==7))return '#';
      int col=x<=3?x:x<=6?x-3:x-6;
      if(y==2 && col==1)return 'Y';
      if(y==2 && col==3)return 'J';
      if(y==3 && col==3)return 'H';
      if(y==4 && col==1)return 'V';
      return '.';
    }
    if((indoors==6 || indoors==13) && level){
      if(y==4 && (x==1 || x==4 || x==7 || x==10))return '#';
      if(y==3 && (x==2 || x==5 || x==8))return 'J';
      if(y==6 && (x==3 || x==6))return level==1?'J':'F';
      if(x==2 && y==8)return 'V';
      return '.';
    }
    if(level>0){
      if(y==4 && x!=5 && x!=6) return '#';
      if(y<=3 && x==5) return '#';
      if(y==2 && (x==3 || x==8)) return style==4?'K':style==1?'M':level==1?'F':'M';
      if(y==6 && (x==2 || x==7)) return 'F';
      if(y==7 && (x==2 || x==7)) return 'H';
      if(y==9 && x==2) return 'L';
      return '.';
    }
    if((indoors==2 || indoors==6) && y>=4 && y<=7 && x>=3 && x<=8) return '.';
    if(y==9 && (x==2 || x==8)) return 'L';
    if(y==2 && x>=2 && x<=8) return 'C';
    if(x==9 && y>=2 && y<=6) return 'S';
    if(style==0 || style==5) {
      if((x==3 || x==7) && (y==5 || y==8)) return 'F';
      if((x==2 || x==8) && (y==5 || y==8)) return 'H';
    } else if(style==1) {
      if((x==3 || x==7) && y>=5 && y<=7) return 'M';
    } else if(style==4) {
      if((x==2 || x==7) && (y==5 || y==7)) return 'K';
    } else {
      if((x==3 || x==7) && (y==5 || y==7)) return 'F';
      if((x==2 || x==8) && (y==5 || y==7)) return 'H';
    }
    return '.';
  }
  if(harbour(x,y)) return '.';
  int sx = x & 7, sy = y & 7;
  if (sx < 4 || sy < 4) return '.';
  int bx = x >> 3, by = y >> 3;
  if(bx==2 && by==1) return 'D';
  if (bx == 1 && by == 1) return 'D';
  if (bx == 3 && by == 2) return 'G';
  if (bx == 5 && by == 4) return 'B';
  if (bx == 2 && by == 5) return 'P';
  if (bx == 6 && by == 6) return 'W';
  // New districts keep the existing four-tile road grid and clear paths.
  if (cityPark(x,y)) {
    if(sx==6 && sy==6) return 'Q';
    if(sx==5 && sy==4) return 'L';
    if(sx==4 && sy==7) return 'U';
    if(sx==7 && sy==7) return 'T';
    return '.';
  }
  if (bx == 9 && by == 2) return 'B'; // civic palace
  if (bx == 12 && by == 4) return '3'; // skyline tower
  if (bx == 9 && by == 7) return '4'; // sunset hotel
  if (bx == 13 && by == 8) return 'W'; // port terminal
  int named = venueAt(x,y);
  if(named>=10) return "DPG34"[named-10];
  if (x>=144 || y>=128) {
    unsigned h = (unsigned)(bx*19349663UL) ^ (unsigned)(by*73856093UL);
    if (x>=144 && y<128) return (h%5==0)?'4':'3'; // tower district
    if (x<128 && y>=128) return (h%4==0)?'G':'W'; // freight yards
    if (h%5==0) return ((sx==5 && sy==5)?'T':'.');
    return h%3==0?'2':'1'; // residential blocks
  }
  int h = (bx * 7 + by * 13 + bx * by * 5) % 7;
  if (h == 5) {                                   // park
    if ((sx == 4 || sx == 6) && (sy == 4 || sy == 6)) return 'T';
    return '.';
  }
  return (char)('1' + (h % 4));
}
static inline bool freeAt(float x, float y) { return (indoors>=0 || !water((int)floorf(x),(int)floorf(y))) && tile((int)floorf(x), (int)floorf(y)) == '.'; }

static float wallHeight(char t) {
  switch (t) {
    case 'I': return .62f; case 'N': return .95f; case 'Y': return .34f; case 'J': return .83f; case 'V': return .72f; case 'H': return 0.55f; case 'M': return 0.65f; case 'K': return 0.8f; case 'C': return 0.55f; case 'F': return 0.4f; case 'S': return 0.95f;
    case '1': return 2.4f; case '2': return 3.4f; case '3': return 5.0f; case '4': return 3.0f;
    case 'D': return 1.8f; case 'G': return 2.1f; case 'B': return 3.2f; case 'P': return 2.7f;
    case 'W': return 2.5f; case 'Q': return 0.85f; case 'L': return 0.48f; case 'U': return 0.37f;  case 'T': return 1.7f;  default: return 2.0f;
  }
}

static void windowBlock(float u, float hz, int mx, int my, float cols, float floorH, int &r, int &g, int &b) {
  float fu = fr(u * cols), fh = fr(hz / floorH);
  if (hz > 0.3f && fu > 0.22f && fu < 0.78f && fh > 0.3f && fh < 0.78f) {
    int h = (mx * 31 + my * 17 + (int)(u * cols) * 7 + (int)(hz / floorH) * 13) & 7;
    if (h < 2) { r = 245; g = 215; b = 110; } else { r = 30; g = 42; b = 72; }
  }
}

static void wallTex(char t, float u, float hz, int mx, int my, int &r, int &g, int &b) {
  if(t=='L') { bool slat=hz>0.20f && fr(hz*18)>0.21f; r=slat?154:49;g=slat?96:45;b=slat?54:43;return; }
  if(t=='U') { int leaf=((int)(u*13)*7+(int)(hz*24)*11)&15; r=32+leaf*2;g=88+leaf*5;b=38+leaf;return; }
  if(t=='Q') {
    bool stone=hz<0.24f, stream=fabsf(u-0.5f)<0.12f;
    int ripple=((int)(u*12)+(int)(hz*25)+millis()/120)%5;
    r=stone?140:stream?150:42;g=stone?153:stream?225:115+ripple*15;b=stone?165:240;return;
  }
  if(indoors < 0 && venueAt(mx,my)>=0 && (my&7)==4 && (mx&7)==5 && hz<0.85f) {
    // A single marked door, not a missing wall or a sliced-away building.
    r=35; g=95; b=110;
    if(u<0.1f || u>0.9f || hz>0.77f) {r=220;g=180;b=70;}
    if(u>0.75f && hz>0.34f && hz<0.4f) {r=255;g=220;b=70;}
    return;
  }
  if(indoors>=0) {
    int style=venues[indoors].style;
    const int colors[6][3]={{220,205,175},{105,120,130},{215,210,185},{65,90,155},{155,110,70},{185,105,80}};
    r=colors[style][0];g=colors[style][1];b=colors[style][2];
    if(t=='#') {
      if(hz<0.18f){r/=2;g/=2;b/=2;}
      // Framed pictures: gold frame, sky, hills and a small sun.
      if(((mx+my)&1)==0 && hz>0.65f && hz<1.35f && u>0.15f && u<0.85f){
        r=205;g=160;b=55;
        if(u>0.21f && u<0.79f && hz>0.71f && hz<1.29f){
          r=65;g=145;b=195;
          if(hz<0.88f+0.12f*sinf(u*12)){r=45;g=110;b=65;}
          if(u>0.58f && u<0.7f && hz>1.1f && hz<1.22f){r=255;g=220;b=100;}
        }
      }
    }
    if(hotelFloor() && t=='#' && (my==0 || my==17) && u>.08f && u<.92f && hz>.65f && hz<1.65f){r=74;g=142;b=173;if(fabsf(u-.5f)<.035f){r=210;g=195;b=155;}}
    if(t=='I'){r=218;g=220;b=211;}
    if(t=='N'){bool glass=hz>.51f && hz<.87f && u>.10f && u<.76f;r=glass?60:48;g=glass?105:41;b=glass?111:36;}
    if(t=='Y'){r=hz>.23f?235:73;g=hz>.23f?235:110;b=hz>.23f?218:145; if(hz>.30f && u<.3f){r=250;g=250;b=250;}}
    if(t=='J'){r=104;g=68;b=46;if(hz>.48f){r=35;g=49;b=58;if(u>.18f && u<.82f && hz>.55f && hz<.77f){r=82;g=170;b=201;}}}
    if(t=='V'){r=218;g=225;b=230;if(hz>.46f && u>.23f && u<.77f){r=75;g=158;b=189;}}
    if(t=='C' || t=='F') {
      r=130;g=70;b=35;
      if(hz>(t=='F'?0.32f:0.46f)){r=225;g=195;b=145;}
      else if(t=='F' && u>0.17f && u<0.83f){r=65;g=50;b=40;}
    }
    if(t=='H'){r=130;g=35;b=35;if(hz<0.25f && u>0.2f && u<0.8f){r=65;g=45;b=35;}}
    if(t=='M'){r=55;g=85;b=130;if(hz>0.4f){r=100;g=155;b=185;}}
    if(t=='K'){r=145;g=95;b=45;if(u<0.1f || u>0.9f || fr(hz*4)<0.1f){r=75;g=50;b=25;}}
    if(t=='S'){r=85;g=60;b=40;if(fr(hz*6)<0.15f){r=220;g=185;b=125;}else if(fr(u*6)>0.2f){r=55+(int)(u*6)*22;g=85;b=135;}}
    if(t=='E'){r=90;g=110;b=125;if(fabsf(u-.5f)<.035f || hz>1.55f){r=35;g=45;b=55;}}
    if(level==0 && t=='#' && my==11 && mx==5 && hz<0.85f){r=30;g=130;b=85;}
    return;
  }
  switch (t) {
    case '1': {
      r = 165; g = 70; b = 52;
      int row = (int)(hz * 9);
      if (fr(hz * 9) < 0.14f || fr(u * 4 + (row & 1) * 0.5f) < 0.07f) { r = 200; g = 180; b = 160; }
      windowBlock(u, hz, mx, my, 1.0f, 1.05f, r, g, b);
    } break;
    case '2': {
      r = 135; g = 135; b = 140;
      if (fr(hz * 5) < 0.05f) { r = 110; g = 110; b = 115; }
      windowBlock(u, hz, mx, my, 1.0f, 1.05f, r, g, b);
    } break;
    case '3': {
      r = 70; g = 110; b = 160;
      if (fr(u * 6) < 0.08f || fr(hz * 6) < 0.08f) { r = 40; g = 60; b = 90; }
      else if (fr(u * 3 + hz) < 0.15f) { r = 120; g = 170; b = 220; }
    } break;
    case '4': {
      r = 205; g = 175; b = 115;
      if (hz > 0.55f && hz < 0.7f) { if (fr(u * 8) < 0.5f) { r = 200; g = 40; b = 40; } else { r = 240; g = 240; b = 240; } }
      else if (hz < 0.5f && hz > 0.12f && fr(u * 2) > 0.1f && fr(u * 2) < 0.9f) { r = 90; g = 130; b = 160; }
      else if (hz > 0.7f) windowBlock(u, hz, mx, my, 1.0f, 1.05f, r, g, b);
    } break;
    case 'D': {
      r = 220; g = 215; b = 200;
      if (hz < 0.2f) { r = 190; g = 40; b = 40; }
      else if (hz < 0.6f && fr(u * 3) > 0.1f && fr(u * 3) < 0.9f) { r = 235; g = 235; b = 150; }
      else if (hz > 0.65f && hz < 0.8f) { if (((int)(u * 12) + (int)(hz * 12)) & 1) { r = 20; g = 20; b = 20; } else { r = 245; g = 245; b = 245; } }
      else if (hz >= 0.8f) { r = 200; g = 40; b = 40; }
    } break;
    case 'G': {
      r = 110; g = 115; b = 120;
      if (u > 0.15f && u < 0.85f && hz < 0.7f) { r = 70; g = 75; b = 80; if (fr(hz * 10) < 0.15f) { r = 50; g = 55; b = 60; } }
      else if (hz > 0.85f) { if (fr(u * 6 + hz * 6) < 0.5f) { r = 240; g = 200; b = 30; } else { r = 30; g = 30; b = 30; } }
    } break;
    case 'B': {
      r = 225; g = 220; b = 205;
      if (hz > 1.25f) { r = 200; g = 170; b = 60; }
      else if (u > 0.4f && u < 0.6f && hz < 0.6f) { r = 60; g = 40; b = 20; }
      else if (fr(u * 5) < 0.22f) { r = 170; g = 165; b = 150; }
    } break;
    case 'P': {
      r = 60; g = 80; b = 150;
      if (hz > 0.5f && hz < 0.6f) { r = 240; g = 240; b = 250; }
      else windowBlock(u, hz, mx, my, 1.0f, 1.05f, r, g, b);
    } break;
    case 'W': {
      r = 150; g = 100; b = 60;
      if (fr(u * 10) < 0.5f) { r = 130; g = 85; b = 50; }
      if (u > 0.3f && u < 0.7f && hz < 0.7f) { r = 90; g = 90; b = 95; }
    } break;
    case 'T': {
      r = 45; g = 125; b = 55;
      if (fr(u * 5 + hz * 7) < 0.3f) { r = 30; g = 95; b = 40; }
    } break;
    default: {
      r = 95; g = 95; b = 100;
      if (fr(u * 4) < 0.05f) { r = 70; g = 70; b = 75; }
    } break;
  }
  if(t!='T' && t!='#' && !(r<55 && b>r) && !(r>235 && g>200)){
    const int paint[][3]={{35,-12,-26},{-32,42,-12},{38,20,-28},{24,-27,36},{-19,26,22},{40,23,9}};
    unsigned k=((mx>>3)*37u ^ (my>>3)*71u)%6;
    r=constrain(r+paint[k][0],0,255);g=constrain(g+paint[k][1],0,255);b=constrain(b+paint[k][2],0,255);
  }
}

static void floorColor(float fx, float fy, int &r, int &g, int &b) {
  int ix = (int)floorf(fx), iy = (int)floorf(fy);
  if(indoors>=0) { bool light=(ix+iy)&1; r=light?210:95;g=light?195:90;b=light?170:85;return; }
  r = 62; g = 62; b = 68;
  if (ix <= 0 || iy <= 0 || ix >= CITY_SIZE - 1 || iy >= CITY_SIZE - 1) return;
  if(cityPark(ix,iy) && !harbour(ix,iy) && ((ix&7)>=3 && (iy&7)>=3)) {
    bool path=(ix&7)==3 || (iy&7)==3 || (ix&7)==5 || (iy&7)==5;
    int grain=((int)(fx*12)^(int)(fy*12))&7;
    r=path?183+grain:45+grain;g=path?165+grain:124+grain;b=path?134+grain:66+grain;return;
  }
  if(harbour(ix,iy)) {
    if(pier(ix,iy)) {r=145;g=100;b=55;if(fr(fx*3)<0.08f){r=80;g=55;b=30;}}
    else {float wave=sinf(fx*3+fy*2+millis()*0.0015f);bool crest=wave>.91f;r=crest?62:22;g=(crest?157:112)+(int)(wave*10);b=(crest?195:166)+(int)(wave*12);}
    return;
  }
  if(footpath(ix,iy)) {
    r=165;g=160;b=150;
    if(fr(fx)<0.06f || fr(fy)<0.06f){r=105;g=105;b=100;}
    return;
  }
  int sx = ix & 7, sy = iy & 7;
  if (sx >= 4 && sy >= 4) { r = 50 + ((ix + iy) & 1) * 8; g = 125; b = 55; return; }   // park grass
  float lx = fx - (ix - sx), ly = fy - (iy - sy);
  if (sx < 4 && sy >= 4) {                         // road running north-south
    float o = fabsf(lx - 2.0f);
    if (o > 1.85f) { r = g = b = 150; return; }    // curb
    if (o < 0.05f && ((int)(fy * 2) & 1)) { r = 235; g = 200; b = 40; }
  } else if (sy < 4 && sx >= 4) {                  // road running east-west
    float o = fabsf(ly - 2.0f);
    if (o > 1.85f) { r = g = b = 150; return; }
    if (o < 0.05f && ((int)(fx * 2) & 1)) { r = 235; g = 200; b = 40; }
  }
}

// ===================== GAME STATE =====================
float px, py, pa, speed;
bool inCar;
int carCol, health, money, wanted, mission;
float hurtT, wantedCool, loseT, regenAcc;
enum { ST_PLAY, ST_DIALOG, ST_WASTED };
int state;
float stateT;
const char* dlg;
bool showMap = true;

const int NPED = 22, NCAR = 10, NCOP = 3, NE = NPED + NCAR + NCOP;
Ent ents[NE];

static const uint8_t PAL[8][3] = {
  {200, 40, 40}, {40, 90, 200}, {230, 200, 40}, {40, 160, 80},
  {240, 240, 240}, {35, 35, 40}, {220, 120, 30}, {130, 60, 180}
};
static const int DX4[4] = {1, 0, -1, 0};
static const int DY4[4] = {0, 1, 0, -1};

static float rnd() { return random(10000) / 10000.0f; }

static bool moveBy(float &x, float &y, float dx, float dy, float m) {
  bool bl = false;
  float nx = x + dx;
  if (freeAt(nx + (dx > 0 ? m : -m), y)) x = nx; else if (dx != 0) bl = true;
  float ny = y + dy;
  if (freeAt(x, ny + (dy > 0 ? m : -m))) y = ny; else if (dy != 0) bl = true;
  return bl;
}

static void spawnNear(int entityIndex, float minD, float maxD) {
  Ent &e = ents[entityIndex];
  for (int k = 0; k < 40; k++) {
    float ang = rnd() * 2 * PI, d = minD + rnd() * (maxD - minD);
    float x = px + cosf(ang) * d, y = py + sinf(ang) * d;
    int ix = (int)floorf(x), iy = (int)floorf(y);
    if (ix < 1 || iy < 1 || ix >= CITY_SIZE - 1 || iy >= CITY_SIZE - 1 || tile(ix, iy) != '.') continue;
    if(harbour(ix,iy)) continue;
  int sx = ix & 7, sy = iy & 7;
    if (e.kind == PED) {
      if(!footpath(ix,iy)) continue;
      e.x = ix + 0.2f + rnd() * 0.6f; e.y = iy + 0.2f + rnd() * 0.6f;
      e.a = rnd() * 2 * PI; e.t = rnd() * 2; e.spd = 0.5f + rnd() * 0.6f;
    } else {
      if (!(sx < 4 || sy < 4) || ix < 8 || iy < 8) continue;
      int dir;
      if (sx < 4 && sy >= 4) dir = (rnd() < 0.5f) ? 1 : 3;
      else if (sy < 4 && sx >= 4) dir = (rnd() < 0.5f) ? 0 : 2;
      else dir = (int)(rnd() * 4) & 3;
      e.dir = dir;
      if (DX4[dir] != 0) { e.y = (iy & ~7) + (dir == 0 ? 3.0f : 1.0f); e.x = ix + 0.5f; }
      else               { e.x = (ix & ~7) + (dir == 1 ? 1.0f : 3.0f); e.y = iy + 0.5f; }
      e.spd = 2.6f + rnd() * 1.4f;
      e.parked = (e.kind == CAR) && rnd() < 0.3f;
      e.a = dir * PI / 2;
    }
    e.alive = true; e.lastTx = -1; e.lastTy = -1;
    return;
  }
  e.alive = false; e.t = 0.5f;   // try again soon
}

static void updatePed(int entityIndex, float dt) {
  Ent &e = ents[entityIndex];
  e.t -= dt;
  if (e.t <= 0) { e.a = rnd() * 2 * PI; e.t = 1 + rnd() * 3; e.spd = (rnd() < 0.3f) ? 0 : 0.5f + rnd() * 0.6f; }
  float nx=e.x+cosf(e.a)*e.spd*dt, ny=e.y+sinf(e.a)*e.spd*dt;
  if(!footpath((int)floorf(nx),(int)floorf(ny))) {e.a+=PI/2;e.t=0;return;}
  if (moveBy(e.x, e.y, nx-e.x, ny-e.y, 0.15f)) e.t = 0;
}

static void updateCar(int entityIndex, float dt) {
  Ent &e = ents[entityIndex];
  if (e.parked) return;
  int d = e.dir;
  if (!freeAt(e.x + DX4[d] * 0.8f, e.y + DY4[d] * 0.8f)) {     // blocked: pick a new direction
    static const int tryR[3] = {1, 3, 2};
    for (int i = 0; i < 3; i++) {
      int nd = (d + tryR[i]) & 3;
      if (freeAt(e.x + DX4[nd] * 0.8f, e.y + DY4[nd] * 0.8f)) { e.dir = nd; break; }
    }
    return;
  }
  e.x += DX4[d] * e.spd * dt; e.y += DY4[d] * e.spd * dt;
  float k = fminf(1.0f, 5 * dt);                                // keep to the lane
  if (DX4[d] != 0) { float ty = ((int)e.y & ~7) + (d == 0 ? 3.0f : 1.0f); if (freeAt(e.x, ty)) e.y += (ty - e.y) * k; }
  else             { float tx = ((int)e.x & ~7) + (d == 1 ? 1.0f : 3.0f); if (freeAt(tx, e.y)) e.x += (tx - e.x) * k; }
  int tx = (int)e.x, ty = (int)e.y;
  if (tx != e.lastTx || ty != e.lastTy) {                        // maybe turn at crossings
    e.lastTx = tx; e.lastTy = ty;
    if ((tx & 7) < 4 && (ty & 7) < 4 && rnd() < 0.4f) {
      int nd = (e.dir + (rnd() < 0.5f ? 1 : 3)) & 3;
      if (freeAt(e.x + DX4[nd] * 1.6f, e.y + DY4[nd] * 1.6f)) e.dir = nd;
    }
  }
}

static void updateCop(int entityIndex, float dt) {
  Ent &e = ents[entityIndex];
  if (wanted <= 0) { e.spd = 3.2f; e.parked = false; updateCar(entityIndex, dt); return; }
  float dx = px - e.x, dy = py - e.y, d = sqrtf(dx * dx + dy * dy) + 1e-4f;
  e.a = atan2f(dy, dx);
  int k = (int)roundf(e.a / (PI / 2)); e.dir = ((k % 4) + 4) % 4;
  float sp = (d > 1.2f) ? (3.8f + wanted * 0.7f) : 0;
  e.spd = sp;
  moveBy(e.x, e.y, dx / d * sp * dt, dy / d * sp * dt, 0.3f);
  if (d < 0.95f && hurtT <= 0) { health -= inCar ? 6 : 10; hurtT = 0.6f; }
}

static void updateEnts(float dt) {
  for (int i = 0; i < NE; i++) {
    Ent &e = ents[i];
    if (!e.alive) { e.t -= dt; if (e.t <= 0) spawnNear(i, 9, 16); continue; }
    float dx = e.x - px, dy = e.y - py;
    if (dx * dx + dy * dy > 26 * 26) { if (e.kind == COP && wanted > 0) spawnNear(i, 16, 22); else spawnNear(i, 9, 16); continue; }
    if (e.kind == PED) updatePed(i, dt); else if (e.kind == CAR) updateCar(i, dt); else updateCop(i, dt);
    dx = e.x - px; dy = e.y - py;
    float d = sqrtf(dx * dx + dy * dy) + 1e-4f;
    if (e.kind == PED) {
      if (inCar && fabsf(speed) > 2.0f && d < 0.8f) {          // knocked away
        e.alive = false; e.t = 3;
        if (wantedCool <= 0) { if (wanted < 3) wanted++; wantedCool = 3; }
      }
    } else if (d < 0.85f) {
      if (inCar) {
        if (fabsf(speed) > 1.0f) { speed *= -0.3f; if (hurtT <= 0 && e.kind == CAR) { health -= 4; hurtT = 0.5f; } }
        float nx = px - dx / d * 0.12f, ny = py - dy / d * 0.12f;
        if (freeAt(nx, ny)) { px = nx; py = ny; }
      } else if (e.kind == CAR && e.spd > 1.0f && !e.parked && d < 0.7f && hurtT <= 0) { health -= 12; hurtT = 0.7f; }
    }
  }
}

// ===================== STORY =====================
static const char* const openingLines[]={
 "CH 2: LATE NIGHT WEATHER.|CH 5: PORT CITY TRAFFIC.|A: SWITCH CHANNEL",
 "BREAKING NEWS: ORACLE JEWEL|STOLEN. AUTHORITIES SUSPECT|THE RED HAND MAFIA.",
 "JACK. FORMER NICORAN SOLDIER.|NOW WITH WHITE STAR,|NICORA'S SECRET SERVICE.|THE DESK PHONE RINGS.",
 "CARLO: JACK? THE REAL JEWEL|NEVER LEFT NICORA. THEY TOOK|A DUPLICATE IN A MIX-UP.",
 "CARLO: THERE'S A HARD DRIVE|INSIDE. WHITE STAR FILES AND|SECRET PROJECTS. IF THEY OPEN|IT, WHITE STAR IS DOOMED.",
 "CARLO: TRY PORT CITY. THE RED|HAND TOOK IT AFTER YOU LEFT.|GET THE DUPLICATE BACK FAST.",
 "BOAT CAPTAIN: PORT CITY AHEAD.|I'LL BRING US INTO THE PIER.",
 "TAXI DRIVER: SUNSET HOTEL?|I KNOW THE WAY. SIT BACK."
};

static uint32_t sceneStart;
static void openDialog(const char* t) { dlg = t; state = ST_DIALOG; sceneStart=millis(); }

static bool missionTarget(float &tx, float &ty) {
  if(!storyMode) return false;
  if(mission==20){tx=111.5f;ty=68.5f;return true;}
  int venue = mission == 21 ? 7 : mission == 1 ? 3 : mission >= 13 && mission <= 17 ? mission-3 : -1;
  if(venue<0) return false;
  tx=venues[venue].bx*8+5.5f; ty=venues[venue].by*8+3.4f;
  return true;
}

static const char* missionText() {
  if(!storyMode) return "FREE MODE - EXPLORE THE PORT";
  switch(mission){
    case 20: return "FIND THE TAXI STAND";
    case 21: return "CHECK IN AT SUNSET HOTEL";
    case 22: return "FLOOR 2 - FIND ROOM 15";
    case 23: return "CHAPTER 1 - PART 1 COMPLETE";
    case 1: return "ASK THE LOCAL POLICE";
    case 13: return "MEET MAYA AT EASTSIDE CAFE";
    case 14: return "FIND REED AT RIVER WATCH";
    case 15: return "MEET THE MOTOR CLUB";
    case 16: return "COMPARE NOTES AT THE OFFICES";
    case 17: return "MEET THE RIVERSIDE CREW";
    default: return "CHAPTER ONE COMPLETE";
  }
}

static void updateMission() {
  if(storyMode && mission==20 && !inCar && hypotf(px-111.5f,py-68.5f)<1.6f){prologue=7;openDialog(openingLines[7]);return;}
  if(!storyMode || mission!=1) return;
  float tx,ty;
  if(missionTarget(tx,ty) && hypotf(tx-px,ty-py)<1.8f){
    mission=13;
    openDialog("OFFICER: THE GOVERNMENT IS|AFTER THEM. BUT HERE? MOST OF|US ARE AFRAID. SOME WEAR THEIR|COLORS UNDER THE BADGE.|FIND MAYA AT EASTSIDE CAFE.");
  }
}

// ===================== PLAYER =====================
static void respawnAll() {
  for (int i = 0; i < NE; i++) { ents[i].alive = false; spawnNear(i, 4, 18); }
}

static void newGame() {
  indoors=-1;level=0;liftOpen=false;seated=foodMenu=false;
  px = 1.5f; py = 11.5f; pa = -PI / 2; speed = 0; inCar = false;
  health = 100; money = 20; wanted = 0; mission = 1;
  hurtT = 0; wantedCool = 0; loseT = 0; regenAcc = 0;
  respawnAll();
  hotelKey=tvOpen=false;channel=0;prologue=storyMode?0:-1;
  if(storyMode){mission=20;openDialog(openingLines[0]);}else state=ST_PLAY;
}

static void tryEnterCar() {
  int best = -1; float bd = 1.8f;
  for (int i = 0; i < NE; i++) {
    if (ents[i].kind != CAR || !ents[i].alive) continue;
    float dx = ents[i].x - px, dy = ents[i].y - py, d = sqrtf(dx * dx + dy * dy);
    if (d < bd) { bd = d; best = i; }
  }
  if (best < 0) return;
  Ent &e = ents[best];
  inCar = true; carCol = e.col; speed = 0;
  px = e.x; py = e.y;
  pa = e.dir * PI / 2;
  e.alive = false; e.t = 4;
}

static void exitCar() {
  int slot = -1;
  for (int i = 0; i < NE; i++) if (ents[i].kind == CAR && !ents[i].alive) { slot = i; break; }
  if (slot < 0) {                                      // reuse the farthest car
    float bd = -1;
    for (int i = 0; i < NE; i++) if (ents[i].kind == CAR) {
      float dx = ents[i].x - px, dy = ents[i].y - py, d = dx * dx + dy * dy;
      if (d > bd) { bd = d; slot = i; }
    }
  }
  Ent &e = ents[slot];
  e.x = px; e.y = py; e.col = carCol; e.alive = true; e.parked = true; e.spd = 0;
  e.dir = ((int)roundf(pa / (PI / 2)) % 4 + 4) % 4;
  float ox = -sinf(pa) * 0.9f, oy = cosf(pa) * 0.9f;
  if (freeAt(px + ox, py + oy)) { px += ox; py += oy; }
  else if (freeAt(px - ox, py - oy)) { px -= ox; py -= oy; }
  inCar = false; speed = 0;
}

// ===================== INPUT =====================
static char pressed[17];
static void scanKeys() {
  int n = 0;
  for (int r = 0; r < 4; r++) {
    for (int i = 0; i < 4; i++) pinMode(rowPins[i], INPUT);
    digitalWrite(rowPins[r], LOW);
    pinMode(rowPins[r], OUTPUT);
    delayMicroseconds(10);
    for (int c = 0; c < 4; c++) if (digitalRead(colPins[c]) == LOW) pressed[n++] = keymap[r][c];
  }
  pressed[n] = 0;
}
static bool key(char k) { for (int i = 0; pressed[i]; i++) if (pressed[i] == k) return true; return false; }

// Capture the real resting centre at startup; leave the stick released.
static int joyCenter[2] = {2048, 2048};
static float joyFiltered[2] = {0, 0};
static void calibrateJoystick() {
  long sums[2] = {0, 0};
  for (int i = 0; i < 64; ++i) {
    sums[0] += analogRead(JOY_X); sums[1] += analogRead(JOY_Y);
    delay(2);
  }
  for (int i = 0; i < 2; ++i) {
    int c = sums[i] / 64;
    joyCenter[i] = (c > 700 && c < 3400) ? c : 2048;
  }
}
static float axis(int pin, bool inv) {
  int i = pin == JOY_X ? 0 : 1;
  int total = 0;
  for (int n = 0; n < 4; ++n) total += analogRead(pin);
  int v = total / 4 - joyCenter[i];
  const int dead = 90; // about 4 percent of travel, not a large dead zone
  float f = 0;
  if (abs(v) > dead) {
    float range = v > 0 ? 4095 - joyCenter[i] : joyCenter[i];
    f = (abs(v) - dead) / (range - dead);
    f = fminf(1.0f, f);
    if (v < 0) f = -f;
  }
  joyFiltered[i] += 0.4f * (f - joyFiltered[i]);
  if (f == 0 && fabsf(joyFiltered[i]) < 0.008f) joyFiltered[i] = 0;
  return inv ? -joyFiltered[i] : joyFiltered[i];
}

static int nearbyDoor() {
  if(inCar || indoors>=0) return -1;
  for(int i=0;i<venueCount;i++) {
    float dx=venues[i].bx*8+5.5f, dy=venues[i].by*8+3.4f;
    if(fabsf(px-dx)<0.85f && fabsf(py-dy)<0.85f) return i;
  }
  return -1;
}
static bool useDoor() {
 if(inCar) return false;
 if(indoors>=0) {
   if(level==0 && fabsf(px-5.5f)<1.3f && py>9.0f) {
     indoors=-1; px=outsideX;py=outsideY;pa=outsideA;speed=0;return true;
   }
 } else {
   int i=nearbyDoor();
   if(i>=0) {
     outsideX=px;outsideY=py;outsideA=pa;
     indoors=i;level=0;px=5.5f;py=9.8f;pa=-PI/2;speed=0;return true;
   }
 }
 return false;
}
static bool atLift(){return indoors>=0 && levels()>1 && (hotelFloor()?fabsf(px-9.5f)<1.2f:px>8.5f) && fabsf(py-8.5f)<.85f;}
struct Resident {float x,y;int outfit;const char* speech;};
static const Resident bank[]={{5.5f,1.5f,8,"TELLER: WELCOME TO CITY BANK.|PLEASE WAIT IN LINE."},{5.5f,3.7f,5,"I AM NEXT IN LINE."},{5.5f,5.2f,2,"I AM HERE TO MAKE A DEPOSIT."},{5.5f,6.7f,6,"THE LINE MOVES QUICKLY."}};
static const Resident lobby[]={{5.5f,1.5f,8,"RECEPTION: GOOD EVENING.|TAKE THE LIFT ON YOUR RIGHT."},{3.5f,5.5f,2,"I AM WAITING FOR A MEETING."},{7.5f,6.5f,4,"THE OFFICES ARE UPSTAIRS."}};
static const Resident upper[]={{3.5f,3.2f,9,"THIS ROOM IS IN USE TODAY."},{7.5f,5.5f,7,"THE LIFT TAKES YOU DOWN."}};
static const Resident guests[][3] = {
 {{5.5f,1.5f,8,"SERVER: WELCOME TO PORT DINER.|UPSTAIRS IS PRIVATE DINING."},{4.5f,6.5f,2,"I ORDERED THE SPECIAL."},{6.5f,8.5f,4,"I AM WAITING FOR A TABLE."}},
 {{5.5f,1.5f,8,"MECHANIC: CHECK IN HERE.|THE WORKSHOP IS UPSTAIRS."},{4.5f,6.5f,3,"MY VAN NEEDS NEW TIRES."},{6.5f,8.5f,6,"I AM HERE TO PICK UP MY CAR."}},
 {},
 {{5.5f,1.5f,8,"OFFICER: THIS IS THE FRONT DESK.|BRIEFING IS UPSTAIRS."},{4.5f,6.5f,5,"I CAME TO REPORT A LOST BAG."},{6.5f,8.5f,4,"I AM WAITING FOR AN OFFICER."}},
 {{5.5f,1.5f,8,"DISPATCH: SHOW YOUR PICKUP SLIP.|STORAGE IS UPSTAIRS."},{4.5f,6.5f,6,"MY TRUCK IS AT THE DOCK."},{6.5f,8.5f,2,"I AM WAITING FOR A DELIVERY."}},
 {{5.5f,1.5f,8,"CLERK: WELCOME TO CIVIC PALACE.|COUNCIL MEETS UPSTAIRS."},{4.5f,6.5f,3,"I NEED A CITY PERMIT."},{6.5f,8.5f,6,"THE MEETING STARTS SOON."}},
 {},
 {{5.5f,3.45f,8,"RECEPTION: WELCOME TO SUNSET.|GUEST ROOMS ARE ON FLOOR 2."},{4.5f,6.5f,5,"I AM HERE TO CHECK IN."},{6.5f,8.5f,3,"THE LOUNGE IS ON FLOOR 3."}},
 {{5.5f,1.5f,8,"AGENT: TICKETS ARE SOLD HERE.|WAIT UPSTAIRS FOR THE FERRY."},{4.5f,6.5f,2,"I AM TAKING THE NEXT FERRY."},{6.5f,8.5f,5,"I HAVE MY TICKET READY."}},
 {{5.5f,1.5f,8,"BARISTA: WHAT CAN I GET YOU?|THERE IS SEATING UPSTAIRS."},{4.5f,6.5f,4,"I JUST ORDERED A COFFEE."},{6.5f,8.5f,6,"I LIKE THE UPSTAIRS SEATS."}}
};
static const Resident officeWorkers[]={{2.5f,2.5f,8,"I AM FINISHING A REPORT."},{5.5f,2.5f,12,"THE NEXT MEETING IS AT TWO."},{2.6f,7.6f,11,"WANT SOME WATER?"},{3.5f,8.1f,6,"WE ARE ON A BREAK."}};
static const Resident roomGuests[]={{3.4f,7.5f,13,"ROOM 202 IS YOURS.|THE MIDDLE DOOR IS OPEN."},{7.5f,7.5f,2,"THE LOUNGE IS UPSTAIRS."}};
static const Resident diningGuests[]={{5.5f,1.5f,8,"TAKE A SEAT TO SEE THE MENU."},{5.5f,6.5f,13,"THE SPECIAL IS GOOD TODAY."}};
static const Resident eastContacts[] = {
 {5.5f,3.45f,8,"MAYA: THE MAFIA RULED THE PORT|BEFORE YOU CAME BACK. RICH, TOO.|REED CAN TELL YOU WHO TO TRUST."},
 {5.5f,3.45f,9,"REED: I CAN'T BACK YOU OPENLY.|TELL THE MOTOR CLUB I SENT YOU.|THEY DON'T ANSWER TO THE MAFIA."},
 {5.5f,3.45f,6,"MOTOR CLUB: YOU KEPT YOUR WORD.|ASK OUR CLERK WHEN THE MAFIA|FIRST TOOK OVER THE DOCKS."},
 {5.5f,3.45f,12,"CLERK: THEY BOUGHT THE DOCKS|BEFORE ANYONE NOTICED. SHARE|THAT WITH THE RIVERSIDE CREW."},
 {5.5f,3.45f,13,"RIVERSIDE CREW: WE TRUST YOU.|NOW YOU KNOW WHO WE ARE.|THE ORACLE JEWEL IS STILL OUT|THERE. END OF CHAPTER ONE."}
};
static const Resident eastGuests[][3] = {
 {eastContacts[0], {5.5f,6.5f,3,"THE COFFEE IS GOOD HERE."}, {5.5f,8.5f,5,"PRESS A AT A TABLE TO SIT."}},
 {eastContacts[1], {4.5f,6.5f,4,"I AM WAITING FOR THE OFFICER."}, {6.5f,8.5f,7,"THE BRIEFING ROOM IS UPSTAIRS."}},
 {eastContacts[2], {4.5f,6.5f,5,"OUR CREW MEETS UPSTAIRS."}, {6.5f,8.5f,2,"MY TRUCK IS OUTSIDE."}},
 {eastContacts[3], {4.5f,6.5f,11,"THE MEETING IS ON FLOOR 3."}, {6.5f,8.5f,4,"I AM HERE TO FILE A REPORT."}},
 {eastContacts[4], {4.5f,6.5f,2,"I HAVE A ROOM ON FLOOR 2."}, {6.5f,8.5f,6,"THE LOUNGE IS ON FLOOR 3."}}
};
static const Resident* occupants(int &n){
 if(indoors>=10 && level==0){n=3;return eastGuests[indoors-10];}
 if(dining()){n=2;return diningGuests;}
 if(hotelFloor()){n=0;return nullptr;}
 if((indoors==7 || indoors==14) && level==1){n=2;return roomGuests;}
 if((indoors==6 || indoors==13) && level){n=4;return officeWorkers;}
 if(level){n=2;return upper;}
 if(indoors==2){n=4;return bank;}
 if(indoors==6){n=3;return lobby;}
 n=3;return guests[indoors];
}
static const Resident* nearbyResident(){
 if(indoors<0)return nullptr;
 int n;const Resident* r=occupants(n);const Resident* best=nullptr;float limit=2.3f;
 for(int i=0;i<n;i++){float dx=r[i].x-px,dy=r[i].y-py,d=hypotf(dx,dy);
 if(d<limit && d>.01f && dx*cosf(pa)+dy*sinf(pa)>.63f*d){limit=d;best=r+i;}}
 return best;
}
static bool tableNear(float &x,float &y){
 if(!dining())return false;
 float best=1.8f;
 for(float tx : {3.5f,7.5f})for(float ty : {5.5f,8.5f}){
   float dx=tx-px,dy=ty-py,d=hypotf(dx,dy);
   if(d<best && dx*cosf(pa)+dy*sinf(pa)>.4f*d){best=d;x=tx;y=ty;}
 }
 return best<1.8f;
}
static bool canSit(){float x,y;return tableNear(x,y);}
static bool sitDown(){
 float x,y;if(!tableNear(x,y))return false;
 standX=px;standY=py;standA=pa;
 px=x+(px<x?-1:1)*.86f;py=y;pa=px<x?0:PI;
 seated=true;foodMenu=false;orderItem=-1;waiterAt=millis()+950;return true;
}
static void standUp(){px=standX;py=standY;pa=standA;seated=foodMenu=false;}
static void updatePlayer(float dt, float jx, float jy, bool actEdge, char*) {
  float fwd = -jy; if (key('2')) fwd += 1; if (key('8')) fwd -= 1;
  if (fwd > 1) fwd = 1; if (fwd < -1) fwd = -1;
  float turn = jx; if (key('4')) turn -= 1; if (key('6')) turn += 1;
  float strafe = 0; if (key('1')) strafe -= 1; if (key('3')) strafe += 1;
  if (!inCar) {
    pa += turn * 2.3f * dt;
    float dx = (cosf(pa) * fwd - sinf(pa) * strafe) * 2.4f * dt;
    float dy = (sinf(pa) * fwd + cosf(pa) * strafe) * 2.4f * dt;
    moveBy(px, py, dx, dy, 0.2f);
    if(storyMode && mission==22 && hotelFloor() && px>21 && px<25 && py>12){mission=23;openDialog("ROOM 15. MADE IT TO SUNSET.|THE RED HAND HAS THE DRIVE.|CHAPTER 1 - PART 1 COMPLETE.");return;}
    if(actEdge && hotelFloor() && hypotf(px-24.5f,py-15.5f)<2.2f){tvOpen=true;return;}
    if(actEdge && !useDoor()){
      if(atLift()) liftOpen=true;
      else if(sitDown()) {}
      else if(const Resident* r=nearbyResident()) {
        if(storyMode && mission==21 && indoors==7 && level==0 && r==&guests[7][0]){
          hotelKey=true;mission=22;openDialog("RECEPTION: WELCOME TO SUNSET.|HERE IS YOUR KEY. ROOM 15.|TAKE THE LIFT TO FLOOR 2.");
        } else if(storyMode && mission>=13 && mission<=17 && indoors==mission-3 && level==0 && r==&eastGuests[indoors-10][0]) {
          mission++; money+=200;
          openDialog(r->speech);
        } else if(indoors>=10 && level==0 && r==&eastGuests[indoors-10][0]) {
          openDialog("WELCOME TO EASTSIDE.|GOOD TO SEE YOU, JACK.");
        } else openDialog(r->speech);
      }
      else if(indoors<0) tryEnterCar();
    }
  } else {
    // Stick position requests a speed, rather than endlessly adding throttle.
    // Half travel now requests half speed instead of eventually reaching full speed.
    float targetSpeed = fwd * (fwd >= 0 ? 9.0f : 3.0f);
    float rate = (speed * targetSpeed < 0 || fabsf(targetSpeed) < fabsf(speed)) ? 12.0f : 7.0f;
    float step = rate * dt;
    if (speed < targetSpeed) speed = fminf(targetSpeed, speed + step);
    else speed = fmaxf(targetSpeed, speed - step);
    float sf = speed / 4; if (sf > 1) sf = 1; if (sf < -1) sf = -1;
    pa += turn * 1.9f * dt * sf;
    bool bl = moveBy(px, py, cosf(pa) * speed * dt, sinf(pa) * speed * dt, 0.3f);
    if (bl) {
      if (fabsf(speed) > 3.5f && hurtT <= 0) { health -= (int)fabsf(speed); hurtT = 0.5f; }
      speed *= -0.3f;
    }
    if (actEdge && fabsf(speed) < 2.5f) exitCar();
  }
}

// ===================== RENDERING =====================
static int lowTop[NC], lowBottom[NC];
static float backDepth[NC], zbuf[NC], rdx[NC], rdy[NC], rcs[NC];

static float castRay(float rx, float ry, int &side, int &hx, int &hy, bool fullOnly=false) {
  int mx = (int)floorf(px), my = (int)floorf(py);
  float ddx = fabsf(rx) < 1e-6f ? 1e30f : fabsf(1.0f / rx);
  float ddy = fabsf(ry) < 1e-6f ? 1e30f : fabsf(1.0f / ry);
  int stepx, stepy; float sdx, sdy;
  if (rx < 0) { stepx = -1; sdx = (px - mx) * ddx; } else { stepx = 1; sdx = (mx + 1.0f - px) * ddx; }
  if (ry < 0) { stepy = -1; sdy = (py - my) * ddy; } else { stepy = 1; sdy = (my + 1.0f - py) * ddy; }
  float dist = 0;
  for (int i = 0; i < 64; i++) {
    if (sdx < sdy) { if (sdx > MAXD) return 1e9f; mx += stepx; side = 0; dist = sdx; sdx += ddx; }
    else           { if (sdy > MAXD) return 1e9f; my += stepy; side = 1; dist = sdy; sdy += ddy; }
    if (tile(mx,my)!='.' && (!fullOnly || wallHeight(tile(mx,my))>=1.7f)) { hx = mx; hy = my; return dist; }
  }
  return 1e9f;
}

static void renderWorld() {
  for (int c = 0; c < NC; c++) {
    float off = ((c + 0.5f) / NC - 0.5f) * FOV, ang = pa + off;
    rdx[c] = cosf(ang); rdy[c] = sinf(ang); rcs[c] = cosf(off);
  }
  for (int y = 0; y < H / 2; y++) {               // sky
    int t = y * 256 / (H / 2);
    uint16_t col = pack(92 + ((FOGR - 92) * t >> 8), 160 + ((FOGG - 160) * t >> 8), 224 + ((FOGB - 224) * t >> 8));
    if(indoors>=0) col=pack(104,100,94);
    uint16_t* p = &fb[y * W]; for (int i = 0; i < W; i++) p[i] = col;
  }
  for (int y = H / 2; y < H; y++) {               // floor
    float rd = (y == H / 2) ? 1000.0f : (H * 0.5f) / (y - H / 2);
    float t = rd / MAXD; if (t > 1) t = 1;
    int ti = (int)(t * t * 256);
    for (int c = 0; c < NC; c++) {
      float k = rd / rcs[c];
      float fx=px+rdx[c]*k, fy=py+rdy[c]*k;
      int r,g,b;
      if(indoors<0 && water((int)floorf(fx),(int)floorf(fy))) {
        // Water is below the deck plane; don't sample planks through the gap.
        float wave=sinf((px+rdx[c]*k*1.8f)*3+(py+rdy[c]*k*1.8f)*2+millis()*.0015f);
        bool crest=wave>.91f;
        r=crest?62:22; g=(crest?157:112)+(int)(wave*10); b=(crest?195:166)+(int)(wave*12);
      } else floorColor(fx,fy,r,g,b);
      uint16_t col = pack((r * (256 - ti) + FOGR * ti) >> 8, (g * (256 - ti) + FOGG * ti) >> 8, (b * (256 - ti) + FOGB * ti) >> 8);
      fb[y * W + c * 2] = col; fb[y * W + c * 2 + 1] = col;
    }
  }
  // Project the continuous vertical timber edge of each raised deck.
  for(int c=0;c<NC && indoors<0;c++) {
    float dx=rdx[c],dy=rdy[c];
    if(fabsf(dx)<.00001f) dx=.00001f;
    if(fabsf(dy)<.00001f) dy=.00001f;
    for(int i=7;i>=0;i--) {
      int row=i==7?64:pierRows[i];
      float ax=(112-px)/dx,bx=((i==7?113:122)-px)/dx;
      float ay=(row-py)/dy,by=((i==7?80:row+1)-py)/dy;
      float t=fmaxf(fminf(ax,bx),fminf(ay,by));
      if(t<.08f || t>MAXD || t>fminf(fmaxf(ax,bx),fmaxf(ay,by))) continue;
      float q=H/(t*rcs[c]);
      int top=H/2+int(.50f*q),bottom=H/2+int(.70f*q);
      float along=fminf(ax,bx)>fminf(ay,by)?py+dy*t:px+dx*t;
      for(int y=top;y<imin(bottom,H);y++) {
        uint16_t shade=y<top+q*.06f?pack(184,134,83):fr(along*2)<.08f?pack(79,52,31):pack(119,78,46);
        fb[y*W+c*2]=fb[y*W+c*2+1]=shade;
      }
    }
  }
  for (int c = 0; c < NC; c++) {                  // walls
    int side = 0, hx = 0, hy = 0;
    lowTop[c]=lowBottom[c]=0;backDepth[c]=1e9f;
    for(int pass=0;pass<(indoors>=0?2:1);pass++) {
    float td = castRay(rdx[c], rdy[c], side, hx, hy, indoors>=0 && pass==0);
    if (td >= MAXD) { zbuf[c] = 1e9f; continue; }
    float d = td * rcs[c]; if (d < 0.08f) d = 0.08f;
    zbuf[c] = d;
    if(pass==0)backDepth[c]=d;
    char t = tile(hx, hy);
    float ppu = H / d;
    int bottom = H / 2 + (int)(ppu * 0.5f);
    int top = bottom - (int)(ppu * wallHeight(t));
    float wx = side == 0 ? py + rdy[c] * td : px + rdx[c] * td;
    float u = wx - floorf(wx);
    float ft = d / MAXD; int ti = (int)(ft * ft * 256); if (ti > 256) ti = 256;
    int sh = side ? 190 : 256;
    int y0 = imax(top, 0), y1 = imin(bottom, H);
    if(pass==1){lowTop[c]=y0;lowBottom[c]=y1;}
    for (int y = y0; y < y1; y++) {
      float hz = (bottom - y - 0.5f) / ppu;
      int r, g, b; wallTex(t, u, hz, hx, hy, r, g, b);
      r = (r * sh) >> 8; g = (g * sh) >> 8; b = (b * sh) >> 8;
      uint16_t col = pack((r * (256 - ti) + FOGR * ti) >> 8, (g * (256 - ti) + FOGG * ti) >> 8, (b * (256 - ti) + FOGB * ti) >> 8);
      fb[y * W + c * 2] = col; fb[y * W + c * 2 + 1] = col;
    }
  }
  }
}

static float vehicleView = 0;
// returns 0xRRGGBB or -1 for transparent
static int spritePix(int kind, int col, float rel, float v, int y) {
  float a = fabsf(rel);
  int cr = PAL[col & 7][0], cg = PAL[col & 7][1], cb = PAL[col & 7][2];
  switch (kind) {
    case PILE:
      if(v<.22f) return -1;
      if(a<.11f) return v>.77f?0x36443B:(rel<0?0x806044:0x503827);
      if(v>.25f && v<.62f && fabsf(a-(v-.25f)*.88f)<.047f) return 0x725338;
      return -1;
    case BOAT:
      // Low working hull, short wheelhouse forward and open gear deck aft.
      if(v>.62f && v<.98f && rel>-.48f+(v-.62f)*.32f && rel<.50f-(v-.62f)*.68f)
        return v>.89f?0x26373E:(v<.68f?0xCAB994:(col==0?0x913D2D:col==1?0x356456:0x354E6D));
      if(v>.36f && v<=.62f && rel>.03f && rel<.34f)
        return v<.41f?0x716656:(v<.51f && a>.09f && a<.29f?0x42616E:0xDBD1BA);
      if(v>.14f && v<=.36f && fabsf(rel-.11f)<.023f) return 0x51483D;
      if(v>.48f && v<.62f && rel>-.39f && rel<-.12f) return v<.54f?0xAC864B:0x62513B;
      return -1;
    case SEATED:
      if(v<0.25f && a<0.22f) return v<0.08f?0x352519:0xE6BE96;
      if(v>=0.25f && v<0.7f && a<0.4f) return (cr<<16)|(cg<<8)|cb;
      if(v>=0.7f && a<0.43f) return 0x28325A;
      return -1;
    case PED: {
      int skin=(col%3==0)?0xA96D49:(col%3==1)?0xEAC098:0xC38A62;
      if(v<.23f && a<.22f) return v<.075f?(col==8?0x223044:0x38271E):skin;
      if(v>=.23f && v<.62f){
        if(a>.27f && a<.45f)return v>.50f?skin:(cr<<16)|(cg<<8)|cb;
        if(v>.56f && a<=.27f && col%3!=1)return a<.065f?0xD5AA53:0x402919;
        if(a<=.27f){if(col>=10 && v>.33f && v<.39f)return 0xE8E2D4;if(col==8 && a<.07f)return 0xF4ECDD;if(col==9 && v>.39f && v<.47f)return 0xFFC746;return (cr<<16)|(cg<<8)|cb;}
      }
      if(v>=.62f && a<.31f && a>.055f)return v>.91f?0x22212B:(col%4==0?0x303947:col%4==1?0x416A91:col%4==2?0x765640:0x45654D);
      return -1;
    }
    case CAR: case COP: {
      bool cop = (kind == COP);
      bool front=cosf(vehicleView)>0;
      int model=cop?0:col>>3;
      if(model>=1){
        bool side=fabsf(sinf(vehicleView))>.65f;
        float u=sinf(vehicleView)>0?rel:-rel;
        if(v>.73f && a<.46f && (side?fabsf(a-.33f)<.10f:a>.29f))return v>.84f?0x292C34:0x111217;
        if(v>.59f && v<.76f && a<.48f){if(a>.32f && v<.68f)return (side?u>0:front)?0xFFF0AF:0xF03834;return front&&!side?0x505B65:0x343A43;}
        if(a<.47f && v<.60f && v>.08f){
          if(model==3 && v>.16f && v<.37f && a<.42f && fr((rel+.5f)*6)>.14f)return 0x5B8899;
          if(model==3 && v>.48f && v<.55f)return 0xCBC7AA;
          if(side && model==1 && u<.08f)return v>.15f && v<.54f?0xB3BBC0:0x737E88;
          if(v>.20f && v<.40f && a<.38f && (front||side))return 0x648FA8;
          if(!front && !side && a<.02f)return 0x39434A;
          return (cr<<16)|(cg<<8)|cb;
        }
        return -1;
      }
      bool sideView = fabsf(sinf(vehicleView)) > 0.65f;
      if (sideView) {
        if (v > 0.70f && v < 0.98f && (fabsf(rel - 0.32f) < 0.10f || fabsf(rel + 0.32f) < 0.10f))
          return v > 0.78f && v < 0.89f ? 0x777780 : 0x141418;
        if (v > 0.38f && v < 0.79f && a < 0.49f) {
          if (v > 0.66f && v < 0.70f) return 0x303038;
          if (a < 0.03f && v < 0.62f) return 0x303038; // door seam
          if (a > 0.43f && v < 0.53f) return (rel * sinf(vehicleView)) > 0 ? 0xFFF4BB : 0xDD2525;
          return cop ? 0xE6E6EB : (cr << 16) | (cg << 8) | cb;
        }
        if (v > 0.08f && v <= 0.38f && a < 0.27f + v * 0.25f) {
          if (cop && v < 0.16f) return ((millis() / 150) & 1) ? 0x2255FF : 0xFF2222;
          if (v > 0.15f && a > 0.025f && a < 0.25f) return 0x719DB8;
          return cop ? 0xEEEEEE : (cr << 16) | (cg << 8) | cb;
        }
        return -1;
      }
      if (v > 0.78f && a > 0.28f && a < 0.46f) return 0x141414;                 // wheels
      if (v >= 0.4f && v < 0.85f && a < 0.5f) {                                   // lower body
        if (cop) return (v > 0.6f && v < 0.75f) ? 0x1E1E28 : 0xE6E6EB;
        if (v > 0.45f && v < 0.55f && a > 0.38f) return front ? 0xFFF1AC : 0xFF2828;
        return (cr << 16) | (cg << 8) | cb;
      }
      if (v < 0.4f && a < 0.34f) {                                                // cabin
        if (cop && v < 0.1f && a < 0.2f) return (((millis() / 150) & 1) ^ (rel > 0)) ? 0x0050FF : 0xFF1E1E;
        if (v > 0.08f && a < 0.3f) return 0x506E8C;                               // glass
        return cop ? 0xE6E6EB : ((cr << 16) | (cg << 8) | cb);
      }
      return -1;
    }
    default:                                                                      // mission marker
      if (y & 1) return -1;
      return (a < 0.15f) ? 0xFFF08C : 0xFFD83C;
  }
}

static void drawBillboard(float wx, float wy, int kind, int col) {
  float dx = wx - px, dy = wy - py, d = sqrtf(dx * dx + dy * dy);
  float a = atan2f(dy, dx) - pa;
  while (a > PI) a -= 2 * PI;
  while (a < -PI) a += 2 * PI;
  if (fabsf(a) > FOV * 0.5f + 0.35f) return;
  float dist = d * cosf(a);
  if (dist < 0.2f || dist > MAXD) return;
  float hU, wU;
  if (kind == PILE) { hU=.25f; wU=.76f; } else if (kind == BOAT) { hU=1.05f; wU=2.45f; } else if (kind == SEATED) {hU=0.65f;wU=0.36f;} else if (kind == PED) { hU = 1.0f; wU = 0.55f; } else if (kind == MARK) { hU = 3.0f; wU = 0.5f; } else { hU = col>=8 ? .91f : .60f; wU = fabsf(sinf(vehicleView)) > 0.65f ? (col>=8?2.0f:1.55f) : 0.95f; }
  float ppu = H / dist;
  int sh = imax((int)(ppu * hU), 2), sw = imax((int)(ppu * wU), 2);
  int cx = (int)((0.5f + a / FOV) * W);
  float base = kind==PILE ? .90f : kind==BOAT ? .94f : .50f;
  int bottom = H / 2 + (int)(ppu * base), top = bottom - sh;
  float ft = dist / MAXD; int ti = (int)(ft * ft * 256); if (ti > 256) ti = 256;
  for (int x = cx - sw / 2; x < cx + sw / 2; x++) {
    if (x < 0 || x >= W) continue;
    float rel = (x - cx) / (float)sw;
    for (int y = imax(top, 0); y < imin(bottom, H); y++) {
      int ray=x/COLW;
      if(backDepth[ray]<dist || (y>=lowTop[ray] && y<lowBottom[ray] && zbuf[ray]<dist)) continue;
      int c = spritePix(kind, col, rel, (y - top) / (float)sh, y);
      if (c < 0) continue;
      int r = c >> 16, g = (c >> 8) & 255, b = c & 255;
      fb[y * W + x] = pack((r * (256 - ti) + FOGR * ti) >> 8, (g * (256 - ti) + FOGG * ti) >> 8, (b * (256 - ti) + FOGB * ti) >> 8);
    }
  }
}

struct SRef { float d, x, y; uint8_t kind, col; float heading; };
static void renderSprites() {
  static const SRef port[] = {
    {0,118.0f,65.5f,BOAT,0,0}, {0,119.5f,74.5f,BOAT,1,0},
    {0,117.7f,78.5f,BOAT,2,0}, {0,121.0f,68.5f,PED,9,0},
    {0,116.5f,68.5f,PED,11,0}, {0,115.5f,73.5f,PED,6,0},
    {0,117.2f,73.5f,PED,12,0}, {0,114.5f,68.5f,PED,3,0},
  };
  SRef list[NE + 1 + sizeof(port)/sizeof(port[0]) + 70]; int n = 0;
  if(indoors<0) for (SRef s : port) {
    float dx=s.x-px, dy=s.y-py;
    s.d=dx*dx+dy*dy;
    if(s.d<MAXD*MAXD) list[n++]=s;
  }
  if(indoors<0) for(int row:pierRows) for(int x=113;x<=121;x+=2) for(float edge:{.08f,.92f}) {
    float wx=x+.5f, wy=row+edge, dx=wx-px,dy=wy-py;
    float d=dx*dx+dy*dy;
    if(d<MAXD*MAXD) list[n++]={d,wx,wy,PILE,0,0};
  }
  for (int i = 0; i < NE; i++) {
    if (!ents[i].alive) continue;
    float dx = ents[i].x - px, dy = ents[i].y - py;
    list[n++] = { dx * dx + dy * dy, ents[i].x, ents[i].y, ents[i].kind, ents[i].col, ents[i].kind==CAR ? ents[i].dir*PI/2 : ents[i].a };
  }
  float tx, ty;
  if (missionTarget(tx, ty)) list[n++] = { (tx - px) * (tx - px) + (ty - py) * (ty - py), tx, ty, MARK, 0 };
  for (int i = 1; i < n; i++) {                   // far to near
    SRef s = list[i]; int j = i - 1;
    while (j >= 0 && list[j].d < s.d) { list[j + 1] = list[j]; j--; }
    list[j + 1] = s;
  }
  for (int i = 0; i < n; i++) {
    vehicleView = list[i].heading - atan2f(py - list[i].y, px - list[i].x);
    drawBillboard(list[i].x, list[i].y, list[i].kind, list[i].col);
  }
}

static void drawMinimap() {
  const int S = 32, ox = W - S - 2, oy = 2;
  fillRect(ox - 1, oy - 1, S + 2, S + 2, pack(0, 0, 0));
  int cx = (int)floorf(px), cy = (int)floorf(py);
  for (int j = 0; j < S; j++) for (int i = 0; i < S; i++) {
    int tx = cx + i - S / 2, ty = cy + j - S / 2;
    if (tx < 0 || ty < 0 || tx >= CITY_SIZE || ty >= CITY_SIZE) continue;
    uint16_t c;
    if (tile(tx, ty) == '.') c = ((tx & 7) >= 4 && (ty & 7) >= 4) ? pack(40, 110, 45) : pack(75, 75, 82);
    else c = pack(150, 150, 160);
    if(indoors<0 && footpath(tx,ty)) c=pack(175,170,155);
    if(indoors<0 && venueAt(tx,ty)>=0 && (tx&7)>=4 && (ty&7)>=4 &&
       ((tx&7)==4 || (tx&7)==7 || (ty&7)==4 || (ty&7)==7)) c=pack(255,200,50);
    if(indoors<0 && harbour(tx,ty)) c=pier(tx,ty)?pack(145,100,55):pack(15,90,170);
    fb[(oy + j) * W + ox + i] = c;
  }
  if (wanted > 0) for (int i = 0; i < NE; i++) if (ents[i].kind == COP && ents[i].alive) {
    int x = (int)(ents[i].x - px) + S / 2, y = (int)(ents[i].y - py) + S / 2;
    if (x >= 0 && y >= 0 && x < S && y < S) fillRect(ox + x, oy + y, 2, 2, ((millis() / 200) & 1) ? pack(60, 100, 255) : pack(255, 40, 40));
  }
  float tx, ty;
  if (missionTarget(tx, ty)) {
    int x = (int)(tx - px) + S / 2, y = (int)(ty - py) + S / 2;
    x = imax(1, imin(S - 3, x)); y = imax(1, imin(S - 3, y));
    fillRect(ox + x, oy + y, 3, 3, pack(255, 230, 40));
  }
  fillRect(ox + S / 2 - 1, oy + S / 2 - 1, 3, 3, pack(255, 40, 40));
  fillRect(ox + S / 2 + (int)(cosf(pa) * 4), oy + S / 2 + (int)(sinf(pa) * 4), 1, 1, pack(255, 255, 255));
}

static void drawHud() {
  uint16_t white = pack(255, 255, 255);
  if (inCar) {
    const uint16_t trim=pack(45,49,57), dark=pack(21,24,31);
    fillRect(0,0,W,5,dark);
    for(int y=5;y<96;y+=2) {
      int edge=4+(90-y)/7;
      fillRect(0,y,edge,2,trim); fillRect(W-edge,y,edge,2,trim);
    }
    fillRect(64,5,32,9,dark);fillRect(67,7,26,4,pack(98,133,155));
    fillRect(0,97,W,23,dark);fillRect(0,97,W,2,trim);
    fillRect(91,103,32,4,trim);fillRect(94,104,26,1,pack(105,110,117));
    for(int y=-16;y<=16;y+=2) for(int x=-16;x<=16;x+=2) {
      int d=x*x+y*y;
      if((d>=120 && d<=270) || (d<120 && (abs(y)<=2 || abs(x)<=2 && y>0)))
        fillRect(38+x,102+y,2,2,d>=205?pack(114,104,99):pack(58,54,54));
    }
    char sb[14]; snprintf(sb,sizeof(sb),"%d KMH",(int)(fabsf(speed)*18));
    text(62,109,sb,pack(100,255,165));
  }
  fillRect(1, 1, 42, 6, pack(60, 0, 0));          // health
  fillRect(2, 2, imax(0, imin(40, health * 40 / 100)), 4, pack(0, 200, 0));
  char mb[16]; snprintf(mb, sizeof(mb), "$%d", money);
  fillRect(1, 9, 4 * (int)strlen(mb) + 1, 7, pack(0, 0, 0)); text(2, 10, mb, pack(120, 255, 120));
  for (int i = 0; i < 3; i++) text(2 + i * 5, 18, "*", i < wanted ? pack(255, 220, 0) : pack(70, 70, 70));
  const char* district = px>=128 && px<144 ? "EAST RIVER" :
    px>=144 && py<128 ? "EASTSIDE TOWERS" :
    px>=176 && px<224 && py>=160 && py<200 ? "RIVERSIDE GARDENS" :
    px>=144 ? "SOUTH BANK" : py>=128 ? "FREIGHT DISTRICT" : px >= 80 && py >= 72 ? "FOUNTAIN PARK" :
    px >= 96 && py >= 64 ? "PORT TERMINAL" :
    px >= 64 && py >= 48 ? "SUNSET HOTEL" :
    px >= 88 ? "SKYLINE TOWER" : px >= 64 ? "CIVIC PALACE" : "OLD PORT CITY";
  text(2, 27, district, pack(255, 240, 180));
  if(indoors>=0) {
    fillRect(0,24,W,14,pack(15,20,25));
    text(2,26,venues[indoors].name,pack(255,225,130));
    char floorLabel[28];snprintf(floorLabel,sizeof(floorLabel),"FLOOR %d  %s",level+1,level?"UPSTAIRS":"LOBBY");text(2,33,floorLabel,white);
  } else if (showMap) drawMinimap();
  fillRect(0, H - 9, W, 9, pack(0, 0, 0));        // mission strip
  text(2, H - 7, indoors>=0 ? (atLift()?"A: USE LIFT":canSit()?"A: SIT AT TABLE":nearbyResident()?"A: TALK":level==0 && py>9 && fabsf(px-5.5f)<1.3f?"A: EXIT BUILDING":"B: MENU") : nearbyDoor()>=0 ? "A: ENTER BUILDING" : missionText(), white);
  float tx, ty;
  if(hotelFloor()){
    int room=min(10,1+(int)px/5)+(sinf(pa)>0?10:0);
    char line[26];snprintf(line,sizeof(line),"FLOOR 2  ROOM %02d",room);
    fillRect(0,10,110,9,pack(24,26,31));text(2,11,line,white);
  }
  if (indoors<0 && nearbyDoor()<0 && missionTarget(tx, ty)) {
    char db[12]; snprintf(db, sizeof(db), "%dM", (int)(sqrtf((tx - px) * (tx - px) + (ty - py) * (ty - py)) * 10));
    text(W - 4 * (int)strlen(db) - 2, H - 7, db, pack(255, 230, 40));
  }
}

static void drawDialog() {
  int lines = 1; for (const char* p = dlg; *p; p++) if (*p == '|') lines++;
  int bh = lines * 7 + 8, by = H - bh - 12;
  fillRect(4, by, W - 8, bh, pack(10, 10, 40));
  fillRect(4, by, W - 8, 1, pack(255, 255, 255)); fillRect(4, by + bh - 1, W - 8, 1, pack(255, 255, 255));
  fillRect(4, by, 1, bh, pack(255, 255, 255));    fillRect(W - 5, by, 1, bh, pack(255, 255, 255));
  char buf[44]; int n = 0, ly = by + 4;
  for (const char* p = dlg;; p++) {
    if (*p == '|' || *p == 0) {
      buf[n] = 0; text(8, ly, buf, pack(255, 255, 255)); ly += 7; n = 0;
      if (*p == 0) break;
    } else if (n < 42) buf[n++] = *p;
  }
  if ((millis() / 400) & 1) text(W - 14, by + bh - 7, ">", pack(255, 230, 40));
}

// Faceless pixel portraits for the cutscene and local broadcasts.
static void portrait(int x,int y,int scale,int look) {
  const uint16_t skin[]={pack(201,151,116),pack(116,75,55),pack(225,175,135),pack(168,112,79)};
  const uint16_t coat[]={pack(66,69,58),pack(52,112,52),pack(113,88,113),pack(79,74,63)};
  auto block=[&](int dx,int dy,int w,int h,uint16_t c){fillRect(x+dx*scale,y+dy*scale,w*scale,h*scale,c);};
  block(3,1,8,9,pack(48,33,27));
  block(4,3,6,7,skin[look]);
  block(3,5,1,2,skin[look]);block(10,5,1,2,skin[look]);
  block(5,10,4,3,skin[look]);
  block(2,12,10,2,coat[look]);block(0,14,14,6,coat[look]);
  block(6,12,2,8,pack(216,207,185));
  if(!look)block(2,15,3,2,pack(92,120,92));
  if(look)block(7,14,1,5,pack(145,67,145));
}

static void drawCRT(int ch) {
  fillRect(27,15,108,59,pack(58,49,42));
  fillRect(34,20,80,43,pack(22,46,55));
  for(int y=21;y<63;y+=3)fillRect(35,y,78,1,pack(38,72,78));
  fillRect(119,26,8,8,pack(174,161,130));
  fillRect(119,41,8,4,pack(109,105,90));
  const char* labels[]={"CH 2 WEATHER","CH 5 TRAFFIC","CH 8 NEWS"};
  text(37,22,labels[ch],pack(244,230,181));
  if(ch==2){
    // Warm studio panels, city skyline, and a period-style lower third.
    fillRect(35,30,78,21,pack(176,143,104));
    fillRect(65,31,18,14,pack(217,194,152));
    fillRect(67,38,4,7,pack(101,87,86));
    fillRect(72,34,5,11,pack(101,87,86));
    fillRect(78,37,3,8,pack(101,87,86));
    portrait(46,30,1,1);portrait(85,30,1,2);
    fillRect(39,46,69,5,pack(117,82,72));
    fillRect(39,46,69,1,pack(210,174,133));
    fillRect(35,52,78,10,pack(165,39,35));
    fillRect(35,61,78,1,pack(235,192,106));
    text(37,53,"BREAKING NEWS",pack(255,245,224));
  } else {
    const bool weather=ch==0;
    fillRect(35,30,78,22,weather?pack(188,169,119):pack(160,146,137));
    fillRect(68,31,42,19,weather?pack(82,136,113):pack(72,77,69));
    if(weather){
      fillRect(80,34,9,8,pack(242,206,74));
      fillRect(86,40,16,5,pack(234,231,214));
      fillRect(90,38,8,3,pack(234,231,214));
    } else {
      fillRect(72,38,34,5,pack(172,165,143));
      fillRect(89,32,5,17,pack(172,165,143));
      fillRect(77,39,8,3,pack(225,174,52));
      fillRect(96,39,6,3,pack(106,172,103));
    }
    portrait(43,30,1,weather?2:3);
    fillRect(39,47,27,4,pack(112,82,65));
    fillRect(35,52,78,10,weather?pack(51,101,68):pack(117,85,52));
    fillRect(35,61,78,1,pack(235,192,106));
    text(37,53,weather?"COAST FORECAST":"PORT ROAD REPORT",pack(255,245,224));
  }
}
static void render() {
  const bool opening = state==ST_DIALOG && prologue>=0;
  const float saveX=px, saveY=py, saveA=pa;
  if(opening && prologue<6){
    fillRect(0,0,W,H,pack(92,139,100));
    for(int x=0;x<W;x+=12)fillRect(x,0,3,82,pack(216,224,180));
    fillRect(0,76,W,52,pack(105,67,46));
    if(prologue<2)drawCRT(prologue?2:(millis()/850)%2);
    else {
      // Reverse angle: Jack seated behind the cluttered desk.
      portrait(59,16,3,0);
      fillRect(18,80,35,12,pack(227,220,192));fillRect(47,77,12,2,pack(192,162,66));
      fillRect(111,72,32,13,pack(45,40,37));fillRect(109,68,36,5,pack(27,25,23));
      if(prologue==2 && (millis()/300)%2)text(101,53,"RING!",pack(255,250,190));
    }
    drawDialog();text(4,H-8,"A: CONTINUE",pack(255,225,160));return;
  }
  if(opening){
    float t=min(1.0f,(millis()-sceneStart)/5500.0f);
    if(prologue==6){px=125.5f-11.0f*t;py=70.1f-0.48f*t;pa=PI+0.65f*t;}
    else {px=111.5f-34*max(0.0f,(t-.2f)/.8f);py=59.4f+9.1f*max(0.0f,1-t*5);pa=t<.2f?-PI/2:PI;}
  }
  renderWorld();
  if(indoors<0) renderSprites();
  else {
    int n;const Resident* r=occupants(n);
    int order[4]={0,1,2,3};
    for(int i=0;i<n;i++)for(int j=i+1;j<n;j++)if(hypotf(r[order[i]].x-px,r[order[i]].y-py)<hypotf(r[order[j]].x-px,r[order[j]].y-py)){int k=order[i];order[i]=order[j];order[j]=k;}
    for(int i=0;i<n;i++){const Resident& q=r[order[i]];drawBillboard(q.x,q.y,PED,q.outfit);}
    if(level==0 && indoors==7){
    // Seated customers remain at their chairs, not wandering outside.
    drawBillboard(8.5f,5.5f,SEATED,1);
    drawBillboard(2.5f,5.5f,SEATED,3);
    drawBillboard(8.5f,8.5f,SEATED,6);
    drawBillboard(2.5f,8.5f,SEATED,0);
    }
  }
  if(opening && prologue==6){fillRect(30,94,100,23,pack(100,66,43));fillRect(26,92,108,4,pack(220,201,154));}
  if(opening && prologue==7){fillRect(0,94,W,34,pack(52,46,41));fillRect(0,18,8,76,pack(52,46,41));fillRect(152,18,8,76,pack(52,46,41));}
  px=saveX; py=saveY; pa=saveA;
  if (state == ST_DIALOG) {
    fillRect(0,0,W,18,pack(9,14,27));
    fillRect(0,H-11,W,11,pack(9,14,27));
    text(5,5,opening?(prologue==6?"PORT CITY - BOAT":"SUNSET HOTEL - TAXI"):"STORY SCENE",pack(255,215,130));
    text(5,H-8,"A: CONTINUE",pack(255,215,130));
    drawDialog();
  } else drawHud();
  if (state == ST_WASTED) { fillRect(0, 48, W, 30, pack(0, 0, 0)); textS(44, 56, "WASTED", pack(255, 30, 30), 3); }
}

// Original pocket street racer: perspective road plus raycast city walls.
static bool offroad=false;
static float ox=3.5f, oy=3.5f, oa=0, ov=0, courseTime=0;
static int checkpoint=0;
static float offroadTilt=0;
static int raceLap=0;
static float nitro=100;
static bool raceFinished=false;
static const float gates[6][2]={{14.5f,3.5f},{27.5f,9.5f},{26.5f,25.5f},{15.5f,27.5f},{3.5f,22.5f},{3.5f,3.5f}};
static int terrain(int x,int y) {
  if(x<1||y<1||x>30||y>30)return 1;
  // Closed asphalt circuit around a solid city block.
  if(x<6||x>25||y<6||y>25)return 0;
  return 1;
}
static void startOffroad() {offroad=true;ox=3.5f;oy=3.5f;oa=0;ov=0;checkpoint=0;courseTime=0;offroadTilt=0;raceLap=0;nitro=100;raceFinished=false;}
static void offroadFrame(float dt,float steer,float throttle) {
  if(!raceFinished)courseTime+=dt;
  bool boost=key('A')&&nitro>0&&throttle<-.15f&&!raceFinished;
  nitro=constrain(nitro+(boost?-32.0f:12.0f)*dt,0.0f,100.0f);
  ov+=(-throttle*(boost?10.0f:6.5f)-ov*0.9f)*dt;
  ov=constrain(ov,-2.0f,boost?10.0f:7.0f);
  if(raceFinished)ov=0;
  oa+=steer*dt*1.7f*(ov<0?-1:1)*(0.25f+fabsf(ov)*0.2f);
  float nx=ox+cosf(oa)*ov*dt,ny=oy+sinf(oa)*ov*dt;
  bool clear=true;
  for(int i=0;i<4;i++) if(terrain((int)(nx+(i&1?0.22f:-0.22f)),(int)(ny+(i&2?0.22f:-0.22f))))clear=false;
  if(clear){ox=nx;oy=ny;}else ov=0;
  if(!raceFinished && hypotf(ox-gates[checkpoint][0],oy-gates[checkpoint][1])<2.3f){
    checkpoint++;
    if(checkpoint==6){checkpoint=0;raceLap++;if(raceLap==3)raceFinished=true;}
  }
  // Chase camera: shorten its boom before an obstacle, without moving the jeep.
  if(key('2')) offroadTilt=constrain(offroadTilt+45.0f*dt,-18.0f,22.0f);
  if(key('8')) offroadTilt=constrain(offroadTilt-45.0f*dt,-18.0f,22.0f);
  if(key('5')) offroadTilt=0;
  float boom=0;
  for(float b=0.1f;b<=2.4f;b+=0.1f) {
    if(terrain((int)floorf(ox-cosf(oa)*b),(int)floorf(oy-sinf(oa)*b)))break;
    boom=b;
  }
  float cx=ox-cosf(oa)*boom,cy=oy-sinf(oa)*boom;
  const float horizon=43+offroadTilt;
  for(int y=0;y<H;y++) {
    if(y<horizon){fillRect(0,y,W,1,pack(95+y,160+y/2,220));continue;}
    float dist=80.0f/(y-horizon+1);
    for(int x=0;x<W;x+=2) {
      float side=((float)x/W-0.5f)*1.15f;
      float wx=cx+dist*(cosf(oa)-sinf(oa)*side),wy=cy+dist*(sinf(oa)+cosf(oa)*side);
      int t=terrain((int)floorf(wx),(int)floorf(wy));
      bool trail=wx<6||wx>26||wy<6||wy>26;
      int grain=(((int)(wx*7)^(int)(wy*7))&3)*7;
      float edge=fminf(fminf(fabsf(wx-1),fabsf(wx-6)),fminf(fabsf(wx-26),fabsf(wx-31)));
      float hedge=fminf(fminf(fabsf(wy-1),fabsf(wy-6)),fminf(fabsf(wy-26),fabsf(wy-31)));
      bool line=(wx>6&&wx<26)?hedge<.12f:(wy>6&&wy<26)?edge<.12f:fminf(edge,hedge)<.12f;
      bool center=((wx<6||wx>26)&&fabsf(wx-(wx<6?3.5f:28.5f))<.07f&&((int)wy%3!=0)) ||
                  ((wy<6||wy>26)&&fabsf(wy-(wy<6?3.5f:28.5f))<.07f&&((int)wx%3!=0));
      uint16_t c=!trail?pack(100,105,115):line?pack(240,240,230):center?pack(245,200,40):pack(48+grain/3,50+grain/3,55+grain/3);
      fillRect(x,y,2,1,c);
    }
  }
  for(int x=0;x<W;x+=2) {
    float angle=oa+atanf(((float)x/W-0.5f)*1.15f),d=0;
    int t=0;
    while(d<22){d+=0.09f;t=terrain((int)floorf(cx+cosf(angle)*d),(int)floorf(cy+sinf(angle)*d));if(t==1||t==2)break;}
    if(d>=22)continue;
    float depth=d*cosf(angle-oa);int height=min(100,(int)((t==1?65:28)/max(0.2f,depth)));
    int bottom=(int)horizon+(int)(80/max(0.2f,depth));
    fillRect(x,bottom-height,2,height,((int)(bottom-height)/6%2)?pack(75,100,135):pack(105,125,150));
    for(int wy=bottom-height+4;wy<bottom-3;wy+=8)fillRect(x,wy,2,2,pack(185,215,235));
  }
  if(checkpoint<6){
    float dx=gates[checkpoint][0]-cx,dy=gates[checkpoint][1]-cy;
    float a=atan2f(dy,dx)-oa;while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;
    if(fabsf(a)<0.5f){int gx=80+(int)(tanf(a)*139);int gh=constrain((int)(100/max(1.0f,hypotf(dx,dy))),4,45);
      fillRect(gx-gh/2,(int)horizon-gh/2,2,gh,pack(255,210,30));fillRect(gx+gh/2,(int)horizon-gh/2,2,gh,pack(255,210,30));fillRect(gx-gh/2,(int)horizon-gh/2,gh,2,pack(255,210,30));}
    text(4,21,a<-.5f?"CHECKPOINT: LEFT":a>.5f?"CHECKPOINT: RIGHT":"CHECKPOINT: AHEAD",pack(255,230,70));
  }
  // Three AI rivals follow the same closed rectangular circuit.
  for(int r=0;r<3;r++) {
    float q=fmodf(courseTime*(4.0f+r*.35f)+12+r*23,100.0f);
    float rx,ry,along=fmodf(q,25.0f);
    if(q<25){rx=3.5f+along;ry=3.0f;}
    else if(q<50){rx=29;ry=3.5f+along;}
    else if(q<75){rx=28.5f-along;ry=29;}
    else{rx=3;ry=28.5f-along;}
    float dx=rx-cx,dy=ry-cy,depth=dx*cosf(oa)+dy*sinf(oa);
    float side=-dx*sinf(oa)+dy*cosf(oa);
    if(depth>1&&fabsf(side/depth)<.65f){
      int w=constrain((int)(72/depth),2,35),sx=80+(int)(side/depth*139),sy=(int)horizon+(int)(80/depth);
      uint16_t col=r==0?pack(245,190,25):r==1?pack(35,135,240):pack(210,210,220);
      fillRect(sx-w/2,sy-w/2,w,w/2,col);
      fillRect(sx-w/3,sy-w*3/4,w*2/3,w/3,pack(30,60,85));
      if(hypotf(rx-ox,ry-oy)<.65f)ov*=.95f;
    }
  }
  // Rear-view sports car, with adjustable camera pitch.
  int jy=constrain((int)(91+offroadTilt),68,113);
  fillRect(53,jy+9,54,5,pack(45,48,33)); // ground shadow
  fillRect(54,jy-10,10,22,pack(24,25,24));
  fillRect(96,jy-10,10,22,pack(24,25,24)); // rear tyres
  fillRect(61,jy-24,38,31,pack(180,24,35));
  fillRect(64,jy-22,32,13,pack(32,62,75)); // rear window
  fillRect(65,jy-21,30,2,pack(145,180,184));
  fillRect(58,jy-6,44,15,pack(225,35,45));
  fillRect(63,jy-7,34,3,pack(35,35,42)); // rear spoiler
  if(boost){fillRect(66,jy+12,5,7,pack(50,160,255));fillRect(90,jy+12,5,7,pack(50,160,255));}
  fillRect(60,jy+1,5,4,pack(230,55,30));
  fillRect(95,jy+1,5,4,pack(230,55,30));
  fillRect(58,jy+9,44,3,pack(170,173,155));
  fillRect(0,0,W,18,pack(15,28,30));char info[42];
  snprintf(info,sizeof(info),"LAP %d/3 %d KM/H %uS",min(raceLap+1,3),(int)(fabsf(ov)*24),(unsigned)courseTime);text(3,3,info,pack(255,230,120));
  text(3,12,"A BOOST  2/8 TILT B MENU",pack(230,235,230));
  fillRect(112,21,44,4,pack(30,35,45));fillRect(112,21,(int)(nitro*.44f),4,pack(30,165,255));
  if(raceFinished){fillRect(10,43,140,28,pack(15,25,45));textS(20,48,"RACE COMPLETE",pack(255,215,50),2);text(24,62,"B: MENU / NEW RACE",pack(255,255,255));}

}

// ===================== MAIN =====================
static unsigned long lastT;
static bool prevAct = false, prevMap = false, prevMenu=false;
static uint16_t prevMenuKeys=0;

// Startup artwork: the A flows into the J hook, whose stem also forms E.
static void startupLogo() {
  const auto white = pack(255,255,255);
  const auto stripe = pack(250,232,167);
  const auto dot = pack(172,205,235);
  const auto star = pack(235,172,172);
  const auto at = pack(165,189,214);
  const float strokes[][4] = {
    {25,76,46,23}, {46,23,65,72}, {33,57,58,57},
    {65,72,69,80}, {69,80,75,83}, {75,83,82,84},
    {82,84,89,82}, {89,82,95,78}, {95,78,98,72},
    {98,72,98,23}, {98,23,136,23}, {98,50,128,50},
    {97,76,136,76}
  };
  const auto navy = pack(15,23,42);
  uint8_t mask[76][16] = {};
  for (int y=16; y<92; ++y) for (int x=18; x<143; ++x) {
    for (const auto& s : strokes) {
      float dx=s[2]-s[0], dy=s[3]-s[1];
      float t=((x-s[0])*dx+(y-s[1])*dy)/(dx*dx+dy*dy);
      t = t<0 ? 0 : (t>1 ? 1 : t);
      float ex=x-s[0]-t*dx, ey=y-s[1]-t*dy;
      if (ex*ex+ey*ey<=16) { mask[y-16][(x-18)/8] |= 1u << ((x-18)%8); break; }
    }
  }
  const unsigned long start = millis();
  for (int frame=0; frame<15; ++frame) {
    fillRect(0,0,W,H,white);
    // Cycle through the original motif types on the white opening screen.
    const int pattern = frame * 4 / 15;
    for (int y=8; y<104; y+=12) {
      for (int x=5+(frame*2+y/12*4)%16; x<W-5; x+=16) {
        switch (pattern) {
          case 0: fillRect(x,y,8,2,stripe); break;
          case 1: fillRect(x,y,2,2,dot); break;
          case 2: text(x,y,"*",star); break;
          case 3: text(x,y,"@",at); break;
        }
      }
    }
    for (int y=16; y<92; ++y) for (int x=18; x<143; ++x)
      if (mask[y-16][(x-18)/8] & (1u << ((x-18)%8))) fb[y*W+x]=navy;
    text(30,112,"AARON JOSEPH ELECTRONICS",navy);
    tftFlush();
    unsigned long target = (frame+1)*100UL;
    unsigned long elapsed = millis()-start;
    if (elapsed<target) delay(target-elapsed);
  }
}

void begin() {
  analogSetAttenuation(ADC_11db);
  analogReadResolution(12);
  calibrateJoystick();
  pinMode(JOY_SW, INPUT_PULLUP);
  for (int i = 0; i < 4; i++) {
    pinMode(rowPins[i], INPUT);
    pinMode(colPins[i], INPUT_PULLUP);
  }
  tftInit();
  startupLogo();
  randomSeed(micros());
  for (int i = 0; i < NE; i++) {
    ents[i].kind = i < NPED ? PED : (i < NPED + NCAR ? CAR : COP);
    ents[i].col = random(8) + (ents[i].kind==CAR ? 8*(i%4) : 0);
    ents[i].alive = false; ents[i].parked = false; ents[i].t = 0;
  }
  newGame();
  menuOpen=true;startingMenu=true;menuSelection=0;menuPage=0;
  menuClickReady=false;menuStickReady=false;
  lastT = millis();
}

void tick() {
  unsigned long now = millis();
  float dt = (now - lastT) / 1000.0f; lastT = now;
  if (dt > 0.05f) dt = 0.05f;

  scanKeys();
  float jx = axis(JOY_X, INVERT_X), jy = axis(JOY_Y, INVERT_Y);
  bool act = (digitalRead(JOY_SW) == LOW) || key('A') || key('5');
  bool actEdge = act && !prevAct; prevAct = act;
  bool menuKey=key('B');
  if(menuKey && !prevMenu) {menuOpen=!menuOpen;menuPage=0;menuSelection=0;menuClickReady=false;menuStickReady=false;}
  prevMenu=menuKey;
  uint16_t mk=(key('1')?1:0)|(key('2')?2:0)|(key('3')?4:0)|(key('4')?8:0)|(key('5')?16:0);
  uint16_t edge=mk & ~prevMenuKeys;prevMenuKeys=mk;
  if(menuOpen) {
    // Require release after entering a menu, so the launching click cannot confirm it.
    if(!act) menuClickReady=true;
    if(fabsf(jy)<0.25f) menuStickReady=true;
    if(menuPage==0 && menuStickReady && fabsf(jy)>0.55f) {
      menuSelection=(menuSelection+(jy>0?1:7))%8;
      menuStickReady=false;
    }
    int chosen=-1;
    if(edge&1) chosen=0;
    if(edge&2) chosen=1;
    if(edge&4) chosen=2;
    if(edge&8) chosen=3;
    if(edge&16) chosen=4;
    bool confirm=actEdge && menuClickReady;
    if(menuPage!=0) {
      if(confirm || (edge&1)) {menuPage=0;menuClickReady=false;}
    } else {
      if(confirm) chosen=menuSelection;
      if(chosen==0) {menuOpen=false;startingMenu=false;}
      if(chosen==1 || chosen==2) {offroad=false;storyMode=(chosen==1);newGame();menuOpen=false;startingMenu=false;}
      if(chosen==3) {menuPage=1;menuClickReady=false;}
      if(chosen==4) showMap=!showMap;
      if(chosen==5) {menuPage=2;menuClickReady=false;}
      if(chosen==6) {startOffroad();menuOpen=false;startingMenu=false;}
      if(chosen==7) {offroad=false;storyMode=true;newGame();menuOpen=false;}
    }
    if(!menuOpen) {if(offroad) offroadFrame(0,0,0);else render();tftFlush();return;}
    fillRect(0,0,W,H,pack(12,22,38));
    textS(8,8,"PORT CITY",pack(255,210,90),2);
    if(menuPage==0) {
      text(8,29,startingMenu?"START MENU":"PAUSED",pack(240,240,240));
      const char* rows[]={startingMenu?"CONTINUE STORY":"RESUME","NEW STORY MODE","NEW FREE MODE","CONTROLS / DOORS","TOGGLE MINIMAP","BUILDING DIRECTORY","NEW STREET RACE","RESTART STORY"};
      for(int i=0;i<8;i++) {
        if(i==menuSelection) fillRect(3,39+i*10,W-6,9,pack(35,65,95));
        text(8,41+i*10,rows[i],pack(230,235,245));
      }
      text(4,113,"STICK SELECT  CLICK OK",pack(255,210,90));
    } else if(menuPage==1) {
      const char* rows[]={"STICK: MOVE AND TURN","CLICK: OK / CAR / DOOR","WALK TO GOLD-FRAMED DOOR","ENTRANCES ON NORTH WALLS","ONLY ENTER ON FOOT","GREEN DOOR: CLICK TO EXIT","B OPENS GAME MENU","CLICK OK: BACK TO MENU"};
      for(int i=0;i<8;i++) text(4,30+i*11,rows[i],pack(240,240,240));
    } else {
      for(int i=0;i<venueCount;i++) { char line[40];snprintf(line,sizeof(line),"%s %d,%d",venues[i].name,venues[i].bx*8+5,venues[i].by*8+3);text(3,26+i*6,line,pack(240,240,240)); }
      text(3,119,"CLICK OK: BACK",pack(255,210,90));
    }
    tftFlush();return;
  }
  if(tvOpen){
    if(key('*'))tvOpen=false;
    if(edge&1)channel=(channel+2)%3;
    if(edge&2)channel=(channel+1)%3;
    static int shown=-1;
    if(!tvOpen)shown=-1;
    else if(shown!=channel){shown=channel;fillRect(0,0,W,H,pack(25,29,35));drawCRT(channel);text(7,90,"1/2: CHANNEL  *: EXIT",pack(255,230,160));tftFlush();}
    return;
  }
  if(seated){
    if(key('*'))standUp();
    else if(foodMenu && (edge&7)){orderItem=edge&1?0:edge&2?1:2;foodMenu=false;}
    else if(orderItem<0 && (long)(now-waiterAt)>=0)foodMenu=true;
    render();
    if(seated){
      // Close tabletop from the player's seated viewpoint.
      for(int y=88;y<H;y++){int inset=(H-y)/2;fillRect(inset,y,W-2*inset,1,pack(181+(y&1)*7,128,77));}
      fillRect(64,93,32,13,pack(235,226,201));
      if(!foodMenu){
        drawBillboard(px+cosf(pa)*1.75f-sinf(pa)*.55f,py+sinf(pa)*1.75f+cosf(pa)*.55f,PED,8);
        text(3,114,orderItem>=0?"ORDER PLACED  * STAND":"WAITER IS COMING...",pack(255,255,255));
      }else{
        fillRect(9,25,W-18,77,pack(23,32,46));
        text(16,32,"WAITER: READY TO ORDER?",pack(255,222,125));
        text(16,47,indoors==0?"1 BURGER       $6":"1 SANDWICH     $5",pack(255,255,255));
        text(16,59,"2 SOUP         $4",pack(255,255,255));
        text(16,71,"3 COFFEE       $2",pack(255,255,255));
        text(16,88,"* STAND UP",pack(215,230,250));
      }
    }
    tftFlush();return;
  }
  if(liftOpen){
    int dest=0;
    if(edge&1)dest=1;if(edge&2)dest=2;if(edge&4)dest=3;
    if(key('*'))liftOpen=false;
    if(dest==2 && indoors==7 && storyMode && !hotelKey){dest=0;liftOpen=false;openDialog("PLEASE CHECK IN AT RECEPTION.");}
    if(dest && dest<=levels()){level=dest-1;px=9.5f;py=8.5f;pa=PI;liftOpen=false;}
    render();
    if(liftOpen){fillRect(16,37,128,64,pack(13,28,48));text(46,43,"LIFT: PICK FLOOR",pack(255,222,130));
    for(int i=0;i<levels();i++){char label[22];snprintf(label,sizeof(label),"%d: %s",i+1,floorNames[indoors][i]);text(22,55+i*10,label,pack(255,255,255));}text(40,87,"*: CANCEL",pack(180,220,250));}
    tftFlush();return;
  }
  if(offroad) {offroadFrame(dt,jx,jy);tftFlush();return;}
  bool mp = key('D'); if (mp && !prevMap) showMap = !showMap; prevMap = mp;

  if (state == ST_PLAY) {
    updatePlayer(dt, jx, jy, actEdge, 0);
    if(indoors<0) updateEnts(dt);
    if (hurtT > 0) hurtT -= dt;
    if (wantedCool > 0) wantedCool -= dt;
    if (wanted > 0) {
      bool near = false;
      for (int i = 0; i < NE; i++) if (ents[i].kind == COP && ents[i].alive) {
        float dx = ents[i].x - px, dy = ents[i].y - py;
        if (dx * dx + dy * dy < 11 * 11) near = true;
      }
      if (near) loseT = 0; else loseT += dt;
      if (loseT > 5) { wanted--; loseT = 0; }
    } else if (health < 100) {
      regenAcc += dt; if (regenAcc >= 1) { regenAcc = 0; health++; }
    }
    if(indoors<0 && state==ST_PLAY) updateMission();
    if (health <= 0) { health = 0; state = ST_WASTED; stateT = 2.5f; }
  } else if (state == ST_DIALOG) {
    if(prologue>=6 && millis()-sceneStart>=5500){
      if(prologue==6){px=114.5f;py=68.5f;pa=PI;mission=20;}
      else {px=77.5f;py=59.4f;pa=PI/2;mission=21;}
      prologue=-1;state=ST_PLAY;respawnAll();
    } else if(actEdge && prologue>=0 && prologue<6){++prologue;openDialog(openingLines[prologue]);}
    else if(actEdge && prologue<0)state=ST_PLAY;
  } else {
    stateT -= dt;
    if (stateT <= 0) {                             // respawn near the diner side
      int keepMission = mission, keepMoney = money / 2;
      newGame();
      mission = keepMission;
      prologue=-1;hotelKey=keepMission>=22;
      if(keepMission==20){px=114.5f;py=68.5f;}
      if(keepMission>=21){px=77.5f;py=59.4f;}
      money = keepMoney;
      state = ST_PLAY;
    }
  }
  render();
  tftFlush();
}

 }
void setup(){PortCity::begin();}
void loop(){PortCity::tick();delay(1);}
```
