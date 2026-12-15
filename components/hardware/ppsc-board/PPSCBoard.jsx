/* eslint-disable */
'use client';

/* The PPSC v2.1 board in CSS 3D: tilt it with the pointer, tour its parts,
   press EN to reset it or BOOT to flash it. Adapted from the SHSI-PORTFOLIO
   hero board (src/components/Hero/PCBScene.jsx). Left out here: the OLED
   arcade and the scroll-driven exploded view, which belong to the portfolio's
   hero. No three.js: every part is a stack of CSS-transformed elements. */
import { useEffect, useRef, useState } from 'react';
import styles from './PPSCBoard.module.css';
import PCBArtwork from './PCBArtwork.jsx';
import { TOUR, tourStop, tourNeighbour, flashFrames } from './boardTour.js';

/* Heights are in board units (the board is 400 wide), like the artwork. */
const EDGE_LAYERS = [0, 1, 2, 3, 4, 5];                              // corner discs through the board's thickness
const MQ_BASE = [1, 3, 5];                                            // bakelite base
const MQ_CAN = Array.from({ length: 11 }, (_, i) => 7.5 + i * 2.5);   // steel can, 7.5 → 32.5

/* What the OLED types on boot. Each line fits the 128×64 screen (≤ 20 chars). */
const SEQUENCE = [
  '> BOOT_SEQ INIT',
  '> SYS_CHECK: OK',
  '> DHT22 + MQ-135 OK',
  '> COLDGRID NODE',
  '> UPLINK: FLEET',
  '> STATUS: ONLINE',
];

// A tour stop's box as CSS: percentages of the board, height as a variable.
const boxStyle = ({ x, y, w, h, z }) => ({
  left: `${x / 4}%`, top: `${y / 4}%`, width: `${w / 4}%`, height: `${h / 4}%`, '--z': z,
});

function useInView() {
  const ref = useRef(null);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, inView];
}

export default function PPSCBoard() {
  const tRef = useRef(null);
  const hRef = useRef(null);
  const pcbRef = useRef(null);
  const sheenRef = useRef(null);
  const rectRef = useRef(null);
  const rafRef = useRef(null);

  const [stageRef, isIntersecting] = useInView();
  const isIntersectingRef = useRef(isIntersecting);
  useEffect(() => { isIntersectingRef.current = isIntersecting; }, [isIntersecting]);

  const [oledLines, setOledLines] = useState(['']);
  const [isHovering, setIsHovering] = useState(false);
  const [bootCount, setBootCount] = useState(0);

  // ── the tour ──
  const [stopId, setStopId] = useState(null);         // which part's card is open
  const stop = stopId ? tourStop(stopId) : null;
  const [mode, setMode] = useState('run');             // 'run' | 'reset' | 'flash': what the firmware is doing
  const flashingRef = useRef(false);                   // the boot typer yields the screen while this is set
  const timersRef = useRef([]);
  const later = (fn, ms) => { timersRef.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => { timersRef.current.forEach(clearTimeout); }, []);

  const restartTyping = () => {
    setOledLines(['> REBOOTING...']);
    later(() => setBootCount((c) => c + 1), 600);
  };

  // EN: a hard reset. The LED drops out for a moment and the firmware boots again.
  const pressEn = () => {
    if (flashingRef.current) return;
    setMode('reset');
    restartTyping();
    later(() => setMode('run'), 650);
  };

  // BOOT: into the serial bootloader, a new image is written, then a reset.
  const pressBoot = () => {
    if (flashingRef.current) return;
    flashingRef.current = true;
    setMode('flash');
    let at = 0;
    for (const frame of flashFrames()) {
      later(() => setOledLines(frame.lines), at);
      at += frame.ms;
    }
    later(() => {
      flashingRef.current = false;
      setMode('run');
      restartTyping();
    }, at);
  };

  const runAction = (kind) => {
    if (kind === 'reset') pressEn();
    else if (kind === 'flash') pressBoot();
  };

  // Clicking a part opens its card; the two buttons also do what they do.
  const choose = (s) => {
    setStopId(s.id);
    if (s.action) runAction(s.action.kind);
  };

  // The OLED's boot text, and a slowly drifting cargo-hold reading.
  useEffect(() => {
    let mounted = true;
    let seqIdx = 0;
    let charIdx = 0;
    let currentLine = '';
    let isTyping = true;
    let timeoutId;

    setOledLines(['']);

    const type = () => {
      if (!mounted) return;
      if (!isIntersectingRef.current || flashingRef.current || document.hidden) {
        timeoutId = setTimeout(type, 250);
        return;
      }
      if (isTyping) {
        const fullLine = SEQUENCE[seqIdx];
        if (charIdx < fullLine.length) {
          currentLine += fullLine.charAt(charIdx);
          charIdx++;
          setOledLines((prev) => {
            const next = [...prev];
            next[next.length - 1] = currentLine;
            return next;
          });
          timeoutId = setTimeout(type, 30 + Math.random() * 50);
        } else {
          isTyping = false;
          timeoutId = setTimeout(type, 800);
        }
      } else {
        seqIdx++;
        if (seqIdx >= SEQUENCE.length) {
          timeoutId = setTimeout(() => {
            if (!mounted) return;
            seqIdx = 0;
            charIdx = 0;
            currentLine = '';
            isTyping = true;
            setOledLines(['']);
            type();
          }, 3000);
        } else {
          setOledLines((prev) => (prev.length >= 3 ? [...prev.slice(1), ''] : [...prev, '']));
          currentLine = '';
          charIdx = 0;
          isTyping = true;
          timeoutId = setTimeout(type, 200);
        }
      }
    };

    timeoutId = setTimeout(type, 800);

    const id = setInterval(() => {
      if (!mounted || !isIntersectingRef.current || document.hidden) return;
      const temp = (4.2 + Math.sin(Date.now() / 9000) * 0.6 + Math.random() * 0.1).toFixed(1);
      const hum = Math.round(88 + Math.sin(Date.now() / 11000) * 3 + Math.random());
      if (tRef.current) tRef.current.textContent = `${temp}°C`;
      if (hRef.current) hRef.current.textContent = `${hum}%`;
    }, 800);

    return () => {
      mounted = false;
      clearInterval(id);
      clearTimeout(timeoutId);
    };
  }, [bootCount]);

  const handleMouseEnter = () => {
    setIsHovering(true);
    if (stageRef.current) rectRef.current = stageRef.current.getBoundingClientRect();
  };

  const handleMouseMove = (e) => {
    if (!pcbRef.current || !rectRef.current) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const rect = rectRef.current;
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      const rotX = 58 - (y / rect.height) * 20;
      const rotY = (x / rect.width) * 15;
      const rotZ = -22 - (x / rect.width) * 15;
      if (pcbRef.current) {
        pcbRef.current.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg) translateZ(10px)`;
        // The gloss on the soldermask slides as the board tilts under the light.
        if (sheenRef.current) sheenRef.current.style.transform = `translateX(${((x / rect.width) * 44 - (y / rect.height) * 18).toFixed(1)}%)`;
      }
    });
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (pcbRef.current) {
      pcbRef.current.style.transform = '';
      if (sheenRef.current) sheenRef.current.style.transform = '';
    }
  };

  // Keep the cached rect right if the page scrolls or resizes while hovering.
  useEffect(() => {
    if (!isHovering) return undefined;
    const refresh = () => {
      if (stageRef.current) rectRef.current = stageRef.current.getBoundingClientRect();
    };
    window.addEventListener('resize', refresh);
    window.addEventListener('scroll', refresh, true);
    return () => {
      window.removeEventListener('resize', refresh);
      window.removeEventListener('scroll', refresh, true);
    };
  }, [isHovering]);

  return (
    <div className={styles.root}>
      <div
        className={`${styles.stage} ${stop ? styles.touring : ''}`}
        ref={stageRef}
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <span className={`${styles.corner} ${styles.c1}`} aria-hidden="true" />
        <span className={`${styles.corner} ${styles.c2}`} aria-hidden="true" />
        <span className={`${styles.corner} ${styles.c3}`} aria-hidden="true" />
        <span className={`${styles.corner} ${styles.c4}`} aria-hidden="true" />

        {!stop && (
          <button type="button" className={styles.tourBtn} onClick={() => setStopId(TOUR[0].id)}>
            <span aria-hidden="true">▸</span> Tour the board
          </button>
        )}

        <div className={`${styles.readout} ${styles.readoutA}`} aria-hidden="true">
          <b>◉ PPSC v2.1</b> · cart node
        </div>
        <div className={`${styles.readout} ${styles.readoutB}`} aria-hidden="true">
          T<b ref={tRef}>4.2°C</b> · H<b ref={hRef}>88%</b>
        </div>
        <div className={`${styles.readout} ${styles.readoutD}`} aria-hidden="true">BOM &lt; ₹1000</div>

        <div
          className={`${styles.pcb} ${!isHovering ? styles.floating : ''} ${mode === 'reset' ? styles.modeReset : ''} ${mode === 'flash' ? styles.modeFlash : ''}`}
          ref={pcbRef}
        >
          {/* Everything drawn here is decoration to a screen reader; the tour's
              buttons at the end of this block are the board's real controls. */}
          <div className={styles.scenery} aria-hidden="true">
            {/* 1.6 mm of FR-4: the two edges that face the camera, and the rounded
                corners between them built from a short stack of discs */}
            <i className={styles.edgeS} />
            <i className={styles.edgeW} />
            {['cSW', 'cSE', 'cNW'].map((corner) => EDGE_LAYERS.map((k) => (
              <i key={`${corner}${k}`} className={`${styles.cornerDisc} ${styles[corner]}`} style={{ '--k': k }} />
            )))}

            <div className={styles.board}>
              <PCBArtwork />
              <span className={styles.sheen} ref={sheenRef} />
            </div>

            {/* DHT22: white vented housing lying on the board */}
            <div className={`${styles.part} ${styles.dht}`}>
              <i className={styles.wS} /><i className={styles.wW} />
              <span className={styles.dhtGrille} />
              <span className={styles.dhtLbl}>AM2302</span>
            </div>

            {/* MQ-135: bakelite base, steel can, mesh cap. A cylinder is a stack of
                discs: each one adds a sliver of side wall. */}
            <div className={`${styles.part} ${styles.mq}`}>
              {MQ_BASE.map((z) => <i key={`b${z}`} className={styles.mqBase} style={{ '--z': z }} />)}
              {MQ_CAN.map((z) => <i key={`c${z}`} className={styles.mqCan} style={{ '--z': z }} />)}
              <i className={styles.mqTop} />
            </div>

            {/* ESP32-WROOM module: its own little PCB with a trace antenna and
                castellated edges, and the stamped RF shield standing on it */}
            <div className={`${styles.part} ${styles.esp}`}>
              <i className={`${styles.wS} ${styles.espS}`} /><i className={styles.wW} />
              <svg className={styles.espArt} viewBox="0 0 170 120" preserveAspectRatio="none">
                <path className={styles.antTrace} d="M40 112 H34 V14 H28 V100 H22 V14 H16 V100 H10 V14 H5 V112" />
                <path className={styles.antFeed} d="M40 112 V104 H46" />
                {Array.from({ length: 14 }, (_, i) => 47.6 + i * 8.6).map((x) => (
                  <g key={x}>
                    <rect className={styles.castle} x={x} y="0" width="4.8" height="4.6" />
                    <rect className={styles.castle} x={x} y="115.4" width="4.8" height="4.6" />
                  </g>
                ))}
                {Array.from({ length: 10 }, (_, i) => 10.6 + i * 10.4).map((y) => (
                  <rect key={y} className={styles.castle} x="165.4" y={y} width="4.6" height="4.8" />
                ))}
              </svg>
              <div className={`${styles.part} ${styles.shield}`}>
                <i className={`${styles.wS} ${styles.shieldS}`} /><i className={`${styles.wW} ${styles.shieldW}`} />
                <span className={styles.shieldMark}>
                  <b>ESP32-WROOM-32E</b>
                  <span>Wi-Fi · BT 4.2 · 8MB</span>
                  <span>LOT 2645 · XX0H32</span>
                </span>
              </div>
            </div>

            {/* USB-C receptacle hanging over the board edge, port facing the camera */}
            <div className={`${styles.part} ${styles.usb}`}>
              <i className={`${styles.wS} ${styles.usbFront}`} /><i className={`${styles.wW} ${styles.usbSide}`} />
            </div>

            {/* WS2812 status LED */}
            <div className={`${styles.part} ${styles.rgb}`}>
              <i className={`${styles.wS} ${styles.rgbS}`} /><i className={`${styles.wW} ${styles.rgbW}`} />
              <span className={styles.rgbLens} />
            </div>

            {/* SSD1306 OLED module */}
            <div className={`${styles.part} ${styles.oled}`}>
              <i className={`${styles.wS} ${styles.oledS}`} /><i className={`${styles.wW} ${styles.oledW}`} />
              <span className={styles.oledPins}><i /><i /><i /><i /></span>
              <span className={styles.oledSilk}>GND VCC SCL SDA</span>
              <span className={styles.oledFlex} />
              <div className={styles.oledGlass}>
                <div className={styles.oledScreen}>
                  {oledLines.map((line, i) => (
                    <div key={i} className={`${styles.oledLine} ${line.includes('COLDGRID') ? styles.cgpaLine : ''}`}>
                      {line}
                      {i === oledLines.length - 1 && <span className={styles.oledCursor}>_</span>}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className={`${styles.label} ${styles.l1}`}>
              SENSOR_IN <span className={styles.v}>· DHT22</span>
            </div>
            <div className={`${styles.label} ${styles.l2}`}>
              GAS <span className={styles.v}>· MQ-135</span>
            </div>
            <div className={`${styles.label} ${styles.l3}`}>
              I²C <span className={styles.v}>· OLED 128x64</span>
            </div>
            <div className={`${styles.label} ${styles.l4}`}>
              STATUS <span className={styles.v}>· RGB LED</span>
            </div>
          </div>

          {/* The tour's controls: one invisible button over each part, and a
              ring that glides to whichever part is selected. */}
          {TOUR.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`${styles.hot} ${s.round ? styles.round : ''}`}
              style={boxStyle(s.box)}
              aria-label={`${s.name}: ${s.role}`}
              aria-pressed={stopId === s.id}
              onClick={() => choose(s)}
            />
          ))}
          {stop && <span className={`${styles.ring} ${stop.round ? styles.round : ''}`} style={boxStyle(stop.box)} aria-hidden="true" />}
        </div>
        <div className={styles.shadow} aria-hidden="true" />
      </div>

      {stop && (
        <div
          className={styles.tourCard}
          role="region"
          aria-label={`Board tour: ${stop.name}`}
          aria-live="polite"
          onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setStopId(null); } }}
        >
          <div className={styles.tourHead}>
            <span className={styles.tourRef}>{stop.ref}</span>
            <h3 className={styles.tourName}>{stop.name}</h3>
            <span className={styles.tourRole}>{stop.role}</span>
            <span className={styles.tourStep}>{TOUR.indexOf(stop) + 1} / {TOUR.length}</span>
            <button type="button" className={styles.tourNav} onClick={() => setStopId(tourNeighbour(stop.id, -1).id)} aria-label="Previous part">←</button>
            <button type="button" className={styles.tourNav} onClick={() => setStopId(tourNeighbour(stop.id, 1).id)} aria-label="Next part">→</button>
            <button type="button" className={styles.tourNav} onClick={() => setStopId(null)} aria-label="Close the tour">×</button>
          </div>
          <div className={styles.tourBody}>
            <p><b>What it does</b>{stop.what}</p>
            <p><b>Why this part</b>{stop.why}</p>
          </div>
          <div className={styles.tourFoot}>
            <ul className={styles.tourSpecs}>
              {stop.specs.map((spec) => <li key={spec}>{spec}</li>)}
            </ul>
            {stop.action && (
              <button type="button" className={styles.tourAction} onClick={() => runAction(stop.action.kind)} disabled={mode === 'flash'}>
                {mode === 'flash' && stop.action.kind === 'flash' ? 'Flashing…' : stop.action.label}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
