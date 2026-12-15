/* eslint-disable */
/* The PPSC board's guided tour: what each part does in the node and why that
   part. Adapted from the SHSI-PORTFOLIO hero board (src/components/Hero/boardTour.js). Plain data, so it can be tested and edited without touching
   the scene. `box` is the part's top face on the artwork's 400-unit grid
   (z = its height), which is where PCBScene puts the hotspot and the ring.

   The part facts are from the datasheets. */
export const TOUR = [
  {
    id: 'esp32', ref: 'U1', name: 'ESP32-WROOM-32E', role: 'The brain',
    what: 'Reads both sensors, runs the spoilage model on the board itself, and reports over Wi-Fi.',
    why: 'Wi-Fi, a 12-bit ADC for the gas sensor and enough speed for the maths, in one module that costs a few hundred rupees.',
    specs: ['240 MHz dual-core', 'Wi-Fi + BLE', '3.3 V logic'],
    box: { x: 150, y: 142, w: 120, h: 112, z: 18 },
  },
  {
    id: 'dht22', ref: 'U2', name: 'DHT22', role: 'Temperature and humidity',
    what: 'Temperature sets how fast food spoils. The Arrhenius rate climbs steeply with every degree, so this reading drives the remaining shelf-life estimate.',
    why: '±0.5 °C over a single digital wire, with no ADC channel used. A DHT11 is only good to ±2 °C: too coarse for a rate that steep.',
    specs: ['±0.5 °C', '0–100 % RH', 'one reading / 2 s'],
    box: { x: 28, y: 44, w: 96, h: 76, z: 26 },
  },
  {
    id: 'mq135', ref: 'U3', name: 'MQ-135', role: 'Spoilage gases',
    what: 'Senses ammonia, which food gives off as it breaks down: a second, direct sign of decay beside the temperature model.',
    why: 'Cheap and sensitive to NH₃. Its heater runs on 5 V and its output is analog, hence the R2/R3 divider into the ESP32’s 3.3 V ADC.',
    specs: ['NH₃ 10–300 ppm', '5 V heater', 'analog out'],
    box: { x: 280, y: 48, w: 76, h: 76, z: 34 }, round: true,
  },
  {
    id: 'oled', ref: 'DISP', name: 'SSD1306 OLED', role: 'Local readout',
    what: 'Shows the reading and the node’s status on the device itself, so it is useful with no phone and no network.',
    why: '128×64 pixels over two I²C wires, readable at a glance inside a reefer truck.',
    specs: ['128×64, 1-bit', 'I²C 0x3C', '0.96″'],
    box: { x: 236, y: 284, w: 130, h: 84, z: 12 },
  },
  {
    id: 'led', ref: 'D1', name: 'WS2812 RGB LED', role: 'Status at a glance',
    what: 'One colour for the node’s state, readable from across a room without reading the screen.',
    why: 'A full RGB pixel driven from a single data pin, so it costs one GPIO instead of three.',
    specs: ['1 data pin', '24-bit colour', '5050 package'],
    box: { x: 49, y: 287, w: 22, h: 22, z: 6 },
  },
  {
    id: 'power', ref: 'J3 · U4', name: 'USB-C and regulator', role: 'Power',
    what: '5 V comes in over USB-C. The regulator drops it to 3.3 V for the ESP32, and the gas sensor’s heater takes the 5 V directly.',
    why: 'Any phone charger or power bank can run the node, and the whole bill of materials stays under ₹1000.',
    specs: ['5 V in', 'AMS1117 → 3.3 V', 'BOM < ₹1000'],
    box: { x: 40, y: 360, w: 56, h: 44, z: 20 },
  },
  {
    id: 'en', ref: 'SW1', name: 'EN button', role: 'Reset',
    what: 'Pulls the chip-enable pin low. The ESP32 restarts and the firmware boots from the top.',
    why: 'It recovers a hung node without pulling the cable. Press it and watch the screen.',
    specs: ['active low', 'hard reset'],
    box: { x: 32, y: 158, w: 24, h: 24, z: 8 },
    action: { kind: 'reset', label: 'Press EN' },
  },
  {
    id: 'boot', ref: 'SW2', name: 'BOOT button', role: 'Flash mode',
    what: 'Holds GPIO0 low during reset, which starts the ESP32’s serial bootloader instead of the firmware, ready for a new image.',
    why: 'It is the manual way in when the USB adapter’s auto-reset is not wired. Press it to flash the board.',
    specs: ['GPIO0', 'UART download'],
    box: { x: 32, y: 210, w: 24, h: 24, z: 8 },
    action: { kind: 'flash', label: 'Flash firmware' },
  },
];

export const tourStop = (id) => TOUR.find((s) => s.id === id) || null;

/** The stop `step` places along from this one, wrapping at both ends. */
export function tourNeighbour(id, step) {
  const i = TOUR.findIndex((s) => s.id === id);
  return TOUR[(i + step + TOUR.length) % TOUR.length];
}

const bar = (pct) => `[${'#'.repeat(Math.round(pct / 10))}${'.'.repeat(10 - Math.round(pct / 10))}]`;

/**
 * What the OLED shows while BOOT "flashes" the board: the same steps esptool
 * prints. Each frame is up to three lines (the screen's height) of at most 20
 * characters (its width), held for `ms`.
 */
export function flashFrames() {
  return [
    { lines: ['> GPIO0 LOW · RESET'], ms: 600 },
    { lines: ['> DOWNLOAD MODE', '> WAITING FOR HOST'], ms: 900 },
    { lines: ['> esptool SYNC OK', '> CHIP ESP32-D0WD'], ms: 900 },
    { lines: ['> ERASE 0x10000'], ms: 650 },
    ...[6, 19, 34, 48, 63, 77, 91, 100].map((pct) => ({
      lines: ['> WRITE 0x10000', `  ${bar(pct)}`, `  ${pct}%`], ms: pct === 100 ? 500 : 240,
    })),
    { lines: ['> HASH VERIFIED'], ms: 750 },
    { lines: ['> HARD RESET (RTS)'], ms: 700 },
  ];
}
