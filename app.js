/* ==========================================================================
   RPL EXHIBITION SHOWCASE — TIMELINE, IOT SIMULATOR & MOCKUP CHOREOGRAPHY
   ========================================================================== */

(function () {
  'use strict';

  // --- DOM REFERENCES ---
  const scenes = Array.from(document.querySelectorAll('.scene'));
  const navPills = Array.from(document.querySelectorAll('.nav-pill'));
  const navFills = navPills.map((pill) => pill.querySelector('.nav-fill'));
  const btnPause = document.getElementById('btnPause');
  const btnLoopSlide = document.getElementById('btnLoopSlide');
  const btnExhibitionMode = document.getElementById('btnExhibitionMode');
  const iconPause = document.getElementById('iconPause');
  const iconPlay = document.getElementById('iconPlay');
  const pauseLabel = document.getElementById('pauseLabel');
  const gestureToast = document.getElementById('gestureToast');
  const edgeFlashLeft = document.getElementById('edgeFlashLeft');
  const edgeFlashRight = document.getElementById('edgeFlashRight');

  // SmartNest Elements
  const smartnestFrame = document.getElementById('smartnestFrame');
  const lcdLine1 = document.getElementById('lcdLine1');
  const lcdLine2 = document.getElementById('lcdLine2');
  const chipTemp = document.getElementById('chipTemp');
  const chipDhtWrap = document.getElementById('chipDhtWrap');
  const chipLdr = document.getElementById('chipLdr');
  const valTemp = document.getElementById('valTemp');
  const valHum = document.getElementById('valHum');
  const dhtMetricCard = document.getElementById('dhtMetricCard');
  const dhtTag = document.getElementById('dhtTag');
  const valLdrMode = document.getElementById('valLdrMode');
  const valLux = document.getElementById('valLux');
  const sensorLdr = document.getElementById('sensorLdr');
  const sensorDht = document.getElementById('sensorDht');
  const garageRgbLights = document.getElementById('garageRgbLights');
  const buzzerModule = document.getElementById('buzzerModule');
  const buzzerStatusBadge = document.getElementById('buzzerStatusBadge');
  const btnTriggerBuzzer = document.getElementById('btnTriggerBuzzer');
  const btnToggleRgb = document.getElementById('btnToggleRgb');
  const btnToggleDayNight = document.getElementById('btnToggleDayNight');
  const tempThresholdSlider = document.getElementById('tempThresholdSlider');
  const valThreshold = document.getElementById('valThreshold');
  const roomGroups = Array.from(document.querySelectorAll('.room-group'));
  const iotSwitches = Array.from(document.querySelectorAll('[data-toggle-room]'));

  // SakuKu Elements
  const deviceStage = document.getElementById('deviceStage');
  const sakukuSteps = Array.from(document.querySelectorAll('[data-sakuku-beat]'));
  const desktopSlides = Array.from(document.querySelectorAll('[data-desktop-slide]'));
  const mobileSlides = Array.from(document.querySelectorAll('[data-mobile-slide]'));
  const syncCaption = document.getElementById('syncCaption');
  const desktopCursor = document.getElementById('desktopCursor');
  const desktopClickRing = document.getElementById('desktopClickRing');
  const mobileTap = document.getElementById('mobileTap');

  // --- MASTER SHOWCASE STATE ---
  let currentScene = 0;
  // Playback mode: 'auto' (all slides), 'loop' (repeat current slide), 'paused' (frozen)
  let playbackMode = 'auto';
  let sceneElapsed = 0;
  let lastFrameTime = performance.now();
  let toastTimeout = null;
  let edgeTimeout = null;

  // SmartNest State (All lamps OFF during daytime!)
  const roomState = {
    kamar1: false,
    kamar2: false,
    makan: false,
    tamu: false,
    garasi: false,
  };
  let rgbOn = false;
  let smartnestPhaseApplied = -1;
  let isCurrentlyDusk = false;
  let displayedLux = 620;
  let targetLux = 620;

  // Kitchen DHT Temp & Threshold Alarm State
  let displayedTemp = 26.4;
  let targetTemp = 26.4;
  let tempThreshold = 32;
  let isOverheatAlarm = false;
  let isDoorbellRinging = false;
  let doorbellTimeout = null;
  let scheduledTimers = [];
  let dhtTicker = 0;

  // SakuKu State
  let currentSakukuBeat = 0;
  let sakukuPhaseApplied = -1;
  const sakukuCaptions = [
    'Cross-Platform Sync · Dashboard',
    'Cross-Platform Sync · Transaksi & Input Cepat',
    'Cross-Platform Sync · Financial Reports',
    'Cross-Platform Sync · Target Tabungan (Goals)',
  ];

  /* ========================================================================
     1. SMARTNEST IOT CONTROLLER & SIMULATION
     ======================================================================== */
  function clearScheduledTimers() {
    scheduledTimers.forEach((id) => clearTimeout(id));
    scheduledTimers = [];
  }

  function scheduleAction(fn, delayMs) {
    const id = setTimeout(() => {
      scheduledTimers = scheduledTimers.filter((t) => t !== id);
      fn();
    }, delayMs);
    scheduledTimers.push(id);
  }

  function setRoomLight(roomKey, isOn) {
    roomState[roomKey] = Boolean(isOn);

    const svgRoom = document.getElementById('room-' + roomKey);
    if (svgRoom) {
      svgRoom.classList.toggle('is-lit', roomState[roomKey]);
    }

    const sw = document.querySelector('[data-toggle-room="' + roomKey + '"]');
    if (sw) {
      sw.classList.toggle('is-on', roomState[roomKey]);
    }
  }

  function setAllMainLights(isOn, staggered) {
    const order = ['tamu', 'makan', 'kamar1', 'kamar2', 'garasi'];
    if (!staggered) {
      order.forEach((key) => setRoomLight(key, isOn));
      return;
    }
    order.forEach((key, idx) => {
      scheduleAction(() => setRoomLight(key, isOn), idx * 170);
    });
  }

  function setRgbLights(isOn) {
    rgbOn = Boolean(isOn);
    if (garageRgbLights) {
      garageRgbLights.classList.toggle('is-on', rgbOn);
    }
    if (btnToggleRgb) {
      btnToggleRgb.classList.toggle('is-on', rgbOn);
    }
  }

  function pulseSensor(el, durationMs) {
    if (!el) return;
    el.classList.add('is-sensing');
    scheduleAction(() => {
      el.classList.remove('is-sensing');
    }, durationMs || 2200);
  }

  function setLcdText(line1, line2) {
    if (lcdLine1) lcdLine1.textContent = line1;
    if (lcdLine2) lcdLine2.textContent = line2;
  }

  function updateBuzzerVisuals() {
    const ringing = isOverheatAlarm || isDoorbellRinging;
    if (buzzerModule) buzzerModule.classList.toggle('is-ringing', ringing);
    if (btnTriggerBuzzer) btnTriggerBuzzer.classList.toggle('is-ringing', ringing);

    if (buzzerStatusBadge) {
      buzzerStatusBadge.classList.toggle('is-alert', ringing);
      if (isOverheatAlarm) {
        buzzerStatusBadge.textContent = 'Alarm Suhu Dapur!';
      } else if (isDoorbellRinging) {
        buzzerStatusBadge.textContent = 'Bel Garasi Aktif';
      } else {
        buzzerStatusBadge.textContent = 'Buzzer Standby';
      }
    }
  }

  function evaluateOverheatAlarm() {
    const shouldAlarm = displayedTemp >= tempThreshold;
    if (shouldAlarm === isOverheatAlarm) return;
    isOverheatAlarm = shouldAlarm;

    if (sensorDht) sensorDht.classList.toggle('is-overheat', isOverheatAlarm);
    if (dhtMetricCard) dhtMetricCard.classList.toggle('is-overheat', isOverheatAlarm);
    if (chipDhtWrap) chipDhtWrap.classList.toggle('is-alert', isOverheatAlarm);
    if (dhtTag) {
      dhtTag.textContent = isOverheatAlarm ? 'PANAS!' : 'DHT';
      dhtTag.className = 'metric-tag ' + (isOverheatAlarm ? 'tag-danger' : 'tag-cyan');
    }

    updateBuzzerVisuals();

    if (isOverheatAlarm) {
      setLcdText('WARN: ' + displayedTemp.toFixed(1) + 'C', 'BUZZER GARASI!');
    } else if (!isDoorbellRinging) {
      setLcdText(
        'T:' + displayedTemp.toFixed(1) + 'C H:58%',
        isCurrentlyDusk ? 'NIGHT MODE ON' : 'DAY · LAMPS OFF'
      );
    }
  }

  function triggerDoorbell(durationMs) {
    if (doorbellTimeout) clearTimeout(doorbellTimeout);
    isDoorbellRinging = true;
    updateBuzzerVisuals();
    setLcdText('BEL GARASI', 'DING-DONG!');

    doorbellTimeout = setTimeout(() => {
      isDoorbellRinging = false;
      updateBuzzerVisuals();
      if (!isOverheatAlarm) {
        setLcdText(
          'T:' + displayedTemp.toFixed(1) + 'C H:58%',
          isCurrentlyDusk ? 'NIGHT MODE ON' : 'DAY · LAMPS OFF'
        );
      }
    }, durationMs || 2200);
  }

  function setLdrAtmosphere(isDusk, instant) {
    isCurrentlyDusk = Boolean(isDusk);
    if (smartnestFrame) {
      smartnestFrame.classList.toggle('is-dusk', isCurrentlyDusk);
    }
    targetLux = isCurrentlyDusk ? 48 : 620;
    if (instant) {
      displayedLux = targetLux;
      if (valLux) valLux.textContent = Math.round(displayedLux) + ' lx';
    } else {
      // Pulse LDR sensor in Kamar 1 while capturing light change
      pulseSensor(sensorLdr, 2600);
    }
    if (valLdrMode) valLdrMode.textContent = isCurrentlyDusk ? 'Malam' : 'Siang';
    if (chipLdr) chipLdr.textContent = isCurrentlyDusk ? 'Malam' : 'Siang';
  }

  function animateTelemetryEasing(dtMs) {
    // 1. Smooth LDR Lux ease matching the 2.6s celestial transition
    if (Math.abs(displayedLux - targetLux) >= 0.8) {
      const luxFactor = 1 - Math.exp(-dtMs / 680);
      displayedLux += (targetLux - displayedLux) * luxFactor;
      if (valLux) valLux.textContent = Math.round(displayedLux) + ' lx';
    } else if (displayedLux !== targetLux) {
      displayedLux = targetLux;
      if (valLux) valLux.textContent = Math.round(displayedLux) + ' lx';
    }

    // 2. Smooth DHT Kitchen Temperature ease
    if (Math.abs(displayedTemp - targetTemp) >= 0.04) {
      const tempFactor = 1 - Math.exp(-dtMs / 520);
      displayedTemp += (targetTemp - displayedTemp) * tempFactor;
      const formatted = displayedTemp.toFixed(1) + '°C';
      if (valTemp) valTemp.textContent = formatted;
      if (chipTemp) chipTemp.textContent = formatted;
      evaluateOverheatAlarm();
    } else if (displayedTemp !== targetTemp) {
      displayedTemp = targetTemp;
      const formatted = displayedTemp.toFixed(1) + '°C';
      if (valTemp) valTemp.textContent = formatted;
      if (chipTemp) chipTemp.textContent = formatted;
      evaluateOverheatAlarm();
    }
  }

  function resetSmartNestDemo() {
    clearScheduledTimers();
    if (doorbellTimeout) clearTimeout(doorbellTimeout);
    isDoorbellRinging = false;
    smartnestPhaseApplied = -1;

    // Daytime default: ALL lights OFF (main + RGB), normal kitchen temp
    setAllMainLights(false, false);
    setRgbLights(false);
    setLdrAtmosphere(false, true);

    targetTemp = 26.4;
    displayedTemp = 26.4;
    if (valTemp) valTemp.textContent = '26.4°C';
    if (valHum) valHum.textContent = '58% RH';
    if (chipTemp) chipTemp.textContent = '26.4°C';
    evaluateOverheatAlarm();
    updateBuzzerVisuals();
    setLcdText('T:26.4C H:58%', 'DAY · LAMPS OFF');
  }

  // Automatic 24-second SmartNest narrative loop (calm pacing)
  function updateSmartNestChoreography(elapsedMs) {
    let phase = 0;
    if (elapsedMs >= 19800) {
      phase = 5; // Cool down + Smooth Sunrise -> All lamps OFF (seamless loop!)
    } else if (elapsedMs >= 15200) {
      phase = 4; // Kitchen DHT Overheat -> Garasi Buzzer Alarm!
    } else if (elapsedMs >= 11200) {
      phase = 3; // Night + Main Lamps ON -> 2 RGB Garasi Lights ON!
    } else if (elapsedMs >= 7200) {
      phase = 2; // After night settles -> Main house lamps cascade ON
    } else if (elapsedMs >= 3500) {
      phase = 1; // Smooth Sunset begins (LDR in Kamar 1 senses nightfall)
    }

    if (phase === smartnestPhaseApplied) return;
    smartnestPhaseApplied = phase;

    if (phase === 0) {
      // Bright Daytime: ALL lights OFF, DHT sensing in Ruang Makan
      setLdrAtmosphere(false, true);
      setAllMainLights(false, false);
      setRgbLights(false);
      targetTemp = 26.4;
      pulseSensor(sensorDht, 2000);
      setLcdText('T:26.4C H:58%', 'DAY · LAMPS OFF');
    } else if (phase === 1) {
      // Sunset begins -> Sun sets, Moon & Stars rise, LDR in Kamar 1 captures lux drop
      setLdrAtmosphere(true, false);
      setLcdText('LDR: NIGHT DET', 'LUX DROPPING...');
    } else if (phase === 2) {
      // A moment after night sets -> Main house lights cascade ON smoothly
      setAllMainLights(true, true);
      setLcdText('NIGHT MODE ON', 'MAIN LAMPS: ON');
    } else if (phase === 3) {
      // A moment after main lights are ON (night only!) -> 2 RGB Garasi Party Lights ON
      if (isCurrentlyDusk) {
        setRgbLights(true);
        setLcdText('GARASI RGB: ON', 'PARTY LIGHTS');
      }
    } else if (phase === 4) {
      // Kitchen DHT detects temp above tolerance slider -> Garasi Buzzer rings!
      pulseSensor(sensorDht, 3200);
      targetTemp = Math.max(tempThreshold + 2.5, 34.5);
      if (valHum) valHum.textContent = '46% RH';
    } else if (phase === 5) {
      // Kitchen temp returns to normal & Smooth Sunrise -> ALL lights OFF
      targetTemp = 26.5;
      if (valHum) valHum.textContent = '58% RH';
      setLdrAtmosphere(false, false);
      setRgbLights(false);
      scheduleAction(() => {
        if (!isCurrentlyDusk) {
          setAllMainLights(false, true);
          setLcdText('T:26.5C H:58%', 'DAY · LAMPS OFF');
        }
      }, 900);
    }
  }

  // Periodic calm DHT data-capture wave during normal kitchen monitoring
  function tickDhtTelemetry(dtMs) {
    dhtTicker += dtMs;
    if (dhtTicker < 3400) return;
    dhtTicker = 0;

    if (!isOverheatAlarm && Math.abs(targetTemp - 26.4) < 1.2) {
      pulseSensor(sensorDht, 1600);
      const samples = [
        { t: 26.4, h: '58% RH' },
        { t: 26.6, h: '57% RH' },
        { t: 26.3, h: '59% RH' },
      ];
      const pick = samples[Math.floor((performance.now() / 3400) % samples.length)];
      targetTemp = pick.t;
      if (valHum) valHum.textContent = pick.h;
    }
  }

  // --- INTERACTIVE SMART BOARD CONTROLS ---
  iotSwitches.forEach((btn) => {
    btn.addEventListener('click', () => {
      const room = btn.getAttribute('data-toggle-room');
      const next = !roomState[room];
      setRoomLight(room, next);
      setLcdText(room.toUpperCase() + ': ' + (next ? 'ON' : 'OFF'), 'BLYNK CTRL');
    });
  });

  roomGroups.forEach((group) => {
    group.addEventListener('click', () => {
      const room = group.getAttribute('data-room');
      if (!room) return;
      const next = !roomState[room];
      setRoomLight(room, next);
      setLcdText(room.toUpperCase() + ': ' + (next ? 'ON' : 'OFF'), 'TOUCH CTRL');
    });
  });

  if (btnToggleRgb) {
    btnToggleRgb.addEventListener('click', () => {
      const next = !rgbOn;
      setRgbLights(next);
      setLcdText('RGB GARASI:' + (next ? 'ON' : 'OFF'), 'PARTY MODE');
    });
  }

  if (btnTriggerBuzzer) {
    btnTriggerBuzzer.addEventListener('click', () => {
      triggerDoorbell(2200);
    });
  }

  if (btnToggleDayNight) {
    btnToggleDayNight.addEventListener('click', () => {
      clearScheduledTimers();
      const nextDusk = !isCurrentlyDusk;
      setLdrAtmosphere(nextDusk, false);

      if (nextDusk) {
        // Nightfall: main lamps turn ON after a moment, then RGB Garasi ON shortly after!
        setLcdText('LDR: NIGHT DET', 'WAIT LAMPS...');
        scheduleAction(() => {
          if (!isCurrentlyDusk) return;
          setAllMainLights(true, true);
          setLcdText('NIGHT MODE ON', 'MAIN LAMPS: ON');
        }, 1400);
        scheduleAction(() => {
          if (!isCurrentlyDusk) return;
          setRgbLights(true);
          setLcdText('GARASI RGB: ON', 'PARTY LIGHTS');
        }, 3200);
      } else {
        // Daytime: ALL lights turn OFF!
        setRgbLights(false);
        setAllMainLights(false, true);
        setLcdText('LDR: DAY MODE', 'ALL LAMPS OFF');
      }
    });
  }

  if (tempThresholdSlider) {
    tempThresholdSlider.addEventListener('input', () => {
      tempThreshold = Number(tempThresholdSlider.value);
      if (valThreshold) valThreshold.textContent = tempThreshold + '°C';
      pulseSensor(sensorDht, 1400);
      evaluateOverheatAlarm();
    });
  }

  /* ========================================================================
     2. SAKUKU CROSS-PLATFORM REAL-USAGE CLICK CHOREOGRAPHY
        Exact coordinates from 1280x800 Desktop & 390x844 Mobile viewports
     ======================================================================== */
  const SAKUKU_COORDS = {
    desktopDashboard:    { x: 10.12, y: 18.80 },
    desktopTransactions: { x: 10.12, y: 30.77 },
    desktopSavingGoals:  { x: 10.12, y: 48.86 },
    desktopReports:      { x: 10.12, y: 60.92 },
    mobilePlusBtn:       { x: 50.00, y: 93.84 },
    mobileMenuBtn:       { x: 86.50, y: 93.84 },
    mobileHomeBtn:       { x: 13.50, y: 93.84 },
  };

  function moveDesktopCursor(xPct, yPct, visible) {
    if (!desktopCursor) return;
    desktopCursor.style.left = xPct + '%';
    desktopCursor.style.top = yPct + '%';
    if (visible !== undefined) {
      desktopCursor.classList.toggle('is-visible', Boolean(visible));
    }
  }

  function triggerDesktopClick() {
    if (!desktopCursor || !desktopClickRing) return;
    desktopCursor.classList.add('is-pressing');
    desktopClickRing.classList.remove('is-popping');
    void desktopClickRing.offsetWidth; // restart CSS ripple cleanly
    desktopClickRing.classList.add('is-popping');
    setTimeout(() => {
      desktopCursor.classList.remove('is-pressing');
    }, 180);
  }

  function triggerMobileTap(xPct, yPct) {
    if (!mobileTap) return;
    mobileTap.style.left = xPct + '%';
    mobileTap.style.top = yPct + '%';
    mobileTap.classList.remove('is-tapping');
    void mobileTap.offsetWidth;
    mobileTap.classList.add('is-tapping');
  }

  function setDesktopSlide(idx) {
    desktopSlides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === idx);
    });
  }

  function setMobileSlide(idx) {
    mobileSlides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === idx);
    });
  }

  function setSakukuBeat(beatIndex, desktopOverride) {
    currentSakukuBeat = beatIndex;

    deviceStage.classList.remove('beat-0', 'beat-1', 'beat-2', 'beat-3');
    deviceStage.classList.add('beat-' + beatIndex);

    // Map beat index -> desktop & mobile screens
    const defaultDesktopMap = [0, 1, 2, 4];
    const defaultMobileMap = [0, 1, 2, 0];
    setDesktopSlide(desktopOverride !== undefined ? desktopOverride : defaultDesktopMap[beatIndex]);
    setMobileSlide(defaultMobileMap[beatIndex]);

    sakukuSteps.forEach((step, idx) => {
      step.classList.toggle('is-active', idx === beatIndex);
    });

    if (syncCaption) {
      syncCaption.textContent = sakukuCaptions[beatIndex] || sakukuCaptions[0];
    }
  }

  function resetSakukuDemo() {
    sakukuPhaseApplied = -1;
    setSakukuBeat(0, 0);
    moveDesktopCursor(48, 44, true);
    if (mobileTap) mobileTap.classList.remove('is-tapping');
  }

  // 28-second real-usage timeline: Cursor moves to exact menu -> Clicks -> Screen opens!
  function updateSakukuChoreography(elapsedMs) {
    let phase = 0;
    if (elapsedMs >= 27200) phase = 12;
    else if (elapsedMs >= 26100) phase = 11;
    else if (elapsedMs >= 22000) phase = 10;
    else if (elapsedMs >= 21000) phase = 9;
    else if (elapsedMs >= 19900) phase = 8;
    else if (elapsedMs >= 16800) phase = 7;
    else if (elapsedMs >= 14200) phase = 6;
    else if (elapsedMs >= 13200) phase = 5;
    else if (elapsedMs >= 12100) phase = 4;
    else if (elapsedMs >= 7300) phase = 3;
    else if (elapsedMs >= 6300) phase = 2;
    else if (elapsedMs >= 5200) phase = 1;

    if (phase === sakukuPhaseApplied) return;
    sakukuPhaseApplied = phase;

    switch (phase) {
      case 0:
        // Beat 0: Dashboard overview
        setSakukuBeat(0, 0);
        moveDesktopCursor(48, 44, true);
        break;
      case 1:
        // Glide cursor straight to Sidebar "Transactions"
        moveDesktopCursor(SAKUKU_COORDS.desktopTransactions.x, SAKUKU_COORDS.desktopTransactions.y, true);
        break;
      case 2:
        // Click "Transactions" on Desktop + Tap "+" on Mobile -> Opens Beat 1!
        triggerDesktopClick();
        triggerMobileTap(SAKUKU_COORDS.mobilePlusBtn.x, SAKUKU_COORDS.mobilePlusBtn.y);
        scheduleAction(() => setSakukuBeat(1, 1), 160);
        break;
      case 3:
        // Move cursor gently over transaction table
        moveDesktopCursor(46, 68, true);
        break;
      case 4:
        // Glide cursor straight to Sidebar "Reports"
        moveDesktopCursor(SAKUKU_COORDS.desktopReports.x, SAKUKU_COORDS.desktopReports.y, true);
        break;
      case 5:
        // Click "Reports" on Desktop + Tap Menu on Mobile -> Opens Beat 2 (Line Chart)!
        triggerDesktopClick();
        triggerMobileTap(SAKUKU_COORDS.mobileMenuBtn.x, SAKUKU_COORDS.mobileMenuBtn.y);
        scheduleAction(() => setSakukuBeat(2, 2), 160);
        break;
      case 6:
        // Move cursor over the line chart area
        moveDesktopCursor(54, 42, true);
        break;
      case 7:
        // Smooth scroll-reveal to Reports Donut Chart (desktopSlide = 3)
        moveDesktopCursor(54, 56, true);
        setDesktopSlide(3);
        if (syncCaption) syncCaption.textContent = 'Cross-Platform Sync · Distribusi Kategori';
        break;
      case 8:
        // Glide cursor up to Sidebar "Saving Goals"
        moveDesktopCursor(SAKUKU_COORDS.desktopSavingGoals.x, SAKUKU_COORDS.desktopSavingGoals.y, true);
        break;
      case 9:
        // Click "Saving Goals" on Desktop + Tap Home on Mobile -> Opens Beat 3!
        triggerDesktopClick();
        triggerMobileTap(SAKUKU_COORDS.mobileHomeBtn.x, SAKUKU_COORDS.mobileHomeBtn.y);
        scheduleAction(() => setSakukuBeat(3, 4), 160);
        break;
      case 10:
        // Rest cursor gently over Upgrade Laptop / Dana Darurat cards
        moveDesktopCursor(45, 52, true);
        break;
      case 11:
        // Glide cursor to Sidebar "Dashboard" ahead of loop reset
        moveDesktopCursor(SAKUKU_COORDS.desktopDashboard.x, SAKUKU_COORDS.desktopDashboard.y, true);
        break;
      case 12:
        triggerDesktopClick();
        break;
    }
  }

  sakukuSteps.forEach((btn) => {
    btn.addEventListener('click', () => {
      clearScheduledTimers();
      const beat = Number(btn.getAttribute('data-sakuku-beat'));
      // Snap cursor & screen directly to clicked feature step
      const beatStartMs = [0, 6600, 13600, 21400];
      const beatCursorPos = [
        { x: 48, y: 44 },
        { x: 46, y: 68 },
        { x: 54, y: 44 },
        { x: 45, y: 52 },
      ];
      setSakukuBeat(beat);
      moveDesktopCursor(beatCursorPos[beat].x, beatCursorPos[beat].y, true);
      if (currentScene === 2) {
        sceneElapsed = beatStartMs[beat] || 0;
        sakukuPhaseApplied = beat === 0 ? 0 : beat === 1 ? 3 : beat === 2 ? 6 : 10;
      }
    });
  });

  /* ========================================================================
     3. MASTER SCENE SWITCHING & AUTO-LOOP ENGINE
     ======================================================================== */
  function getSceneDuration(index) {
    const el = scenes[index];
    return Number(el ? el.getAttribute('data-duration') : 10000) || 10000;
  }

  function goToScene(targetIndex) {
    const nextIndex = (targetIndex + scenes.length) % scenes.length;
    const prevIndex = currentScene;

    if (prevIndex !== nextIndex) {
      scenes[prevIndex].classList.remove('is-active');
      scenes[prevIndex].classList.add('is-leaving');
      setTimeout(() => {
        scenes[prevIndex].classList.remove('is-leaving');
      }, 850);
    }

    currentScene = nextIndex;
    sceneElapsed = 0;

    scenes.forEach((scene, idx) => {
      if (idx === currentScene) {
        scene.classList.remove('is-leaving');
        scene.classList.add('is-active');
      } else if (idx !== prevIndex) {
        scene.classList.remove('is-active', 'is-leaving');
      }
    });

    navPills.forEach((pill, idx) => {
      pill.classList.toggle('is-active', idx === currentScene);
      if (navFills[idx]) {
        navFills[idx].style.transform = 'scaleX(' + (idx < currentScene ? '1' : '0') + ')';
      }
    });

    if (currentScene === 1) {
      resetSmartNestDemo();
    } else if (currentScene === 2) {
      clearScheduledTimers();
      resetSakukuDemo();
    } else {
      clearScheduledTimers();
    }
  }

  function showToast(msg) {
    if (!gestureToast) return;
    if (toastTimeout) clearTimeout(toastTimeout);
    gestureToast.textContent = msg;
    gestureToast.classList.add('is-visible');
    toastTimeout = setTimeout(() => {
      gestureToast.classList.remove('is-visible');
    }, 1800);
  }

  function flashEdge(side) {
    const el = side === 'left' ? edgeFlashLeft : edgeFlashRight;
    if (!el) return;
    if (edgeTimeout) clearTimeout(edgeTimeout);
    if (edgeFlashLeft) edgeFlashLeft.classList.remove('is-visible');
    if (edgeFlashRight) edgeFlashRight.classList.remove('is-visible');
    el.classList.add('is-visible');
    edgeTimeout = setTimeout(() => {
      el.classList.remove('is-visible');
    }, 550);
  }

  function syncModeUI() {
    const isPaused = playbackMode === 'paused';
    const isLoop = playbackMode === 'loop';

    if (iconPause) iconPause.style.display = isPaused ? 'none' : 'block';
    if (iconPlay) iconPlay.style.display = isPaused ? 'block' : 'none';
    if (pauseLabel) pauseLabel.textContent = isPaused ? 'Paused' : isLoop ? 'Looping' : 'Auto';

    if (btnPause) {
      btnPause.classList.toggle('is-paused-active', isPaused);
    }
    if (btnLoopSlide) {
      btnLoopSlide.classList.toggle('is-loop-active', isLoop);
    }
  }

  function setPlaybackMode(nextMode, announce) {
    playbackMode = nextMode;
    syncModeUI();
    if (announce) {
      if (playbackMode === 'loop') {
        showToast('Mode Loop: Mengulang Halaman Ini');
      } else if (playbackMode === 'paused') {
        showToast('Mode Paused: Animasi Dijeda');
      } else {
        showToast('Mode Auto: Semua Slide Berjalan');
      }
    }
  }

  function togglePause() {
    if (playbackMode === 'paused') {
      setPlaybackMode('auto', true);
    } else {
      setPlaybackMode('paused', true);
    }
  }

  function toggleLoopSlide() {
    if (playbackMode === 'loop') {
      setPlaybackMode('auto', true);
    } else {
      setPlaybackMode('loop', true);
    }
  }

  function cyclePlaybackMode() {
    if (playbackMode === 'auto') {
      setPlaybackMode('loop', true);
    } else if (playbackMode === 'loop') {
      setPlaybackMode('paused', true);
    } else {
      setPlaybackMode('auto', true);
    }
  }

  navPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      goToScene(Number(pill.getAttribute('data-nav')));
    });
  });

  document.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      goToScene(Number(btn.getAttribute('data-jump')));
    });
  });

  if (btnPause) {
    btnPause.addEventListener('click', togglePause);
  }

  if (btnLoopSlide) {
    btnLoopSlide.addEventListener('click', toggleLoopSlide);
  }

  // --- TOUCHSCREEN & POINTER GESTURE ENGINE ---
  // 1x Tap Left/Right 16% Edge -> Prev/Next Slide
  // 2x Tap anywhere (non-interactive area) -> Cycle Auto -> Loop -> Paused
  let lastTapTime = 0;
  let singleTapTimer = null;

  function isInteractiveTarget(target) {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(
      target.closest(
        'button, input, a, label, .room-group, .bottom-nav, .top-hud, .blynk-panel, .feature-steps, .metric-interactive, .highlight-card'
      )
    );
  }

  document.addEventListener('pointerup', (e) => {
    if (e.button && e.button !== 0) return;
    if (isInteractiveTarget(e.target)) return;

    const now = performance.now();
    const dtTap = now - lastTapTime;
    const xRatio = e.clientX / Math.max(window.innerWidth, 1);

    if (dtTap > 0 && dtTap < 310) {
      // Confirmed Double-Tap! Cancel pending edge single-tap
      if (singleTapTimer) {
        clearTimeout(singleTapTimer);
        singleTapTimer = null;
      }
      lastTapTime = 0;
      cyclePlaybackMode();
      return;
    }

    lastTapTime = now;

    // Check if single tap falls in left 16% or right 16% navigation zone
    if (xRatio <= 0.16 || xRatio >= 0.84) {
      if (singleTapTimer) clearTimeout(singleTapTimer);
      const direction = xRatio <= 0.16 ? -1 : 1;
      singleTapTimer = setTimeout(() => {
        singleTapTimer = null;
        flashEdge(direction < 0 ? 'left' : 'right');
        goToScene(currentScene + direction);
      }, 260);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      togglePause();
    } else if (e.key === 'l' || e.key === 'L') {
      toggleLoopSlide();
    } else if (e.code === 'ArrowRight') {
      goToScene(currentScene + 1);
    } else if (e.code === 'ArrowLeft') {
      goToScene(currentScene - 1);
    } else if (e.key >= '1' && e.key <= '4') {
      goToScene(Number(e.key) - 1);
    }
  });

  // Lightweight 10Hz Timeline Tick (Slashes 4K Android CPU/style work by 83% while staying smooth!)
  function tick() {
    const now = performance.now();
    const dt = Math.min(now - lastFrameTime, 250);
    lastFrameTime = now;

    if (playbackMode !== 'paused') {
      const duration = getSceneDuration(currentScene);
      sceneElapsed += dt;

      const progress = Math.min(sceneElapsed / duration, 1);
      if (navFills[currentScene]) {
        navFills[currentScene].style.transform = 'scaleX(' + progress.toFixed(3) + ')';
      }

      if (currentScene === 1) {
        updateSmartNestChoreography(sceneElapsed);
        tickDhtTelemetry(dt);
      } else if (currentScene === 2) {
        updateSakukuChoreography(sceneElapsed);
      }

      if (sceneElapsed >= duration) {
        if (playbackMode === 'loop') {
          // Loop current scene seamlessly without switching pages!
          sceneElapsed = 0;
          if (currentScene === 1) {
            resetSmartNestDemo();
          } else if (currentScene === 2) {
            resetSakukuDemo();
          }
        } else {
          goToScene(currentScene + 1);
        }
      }
    }

    // Keep smooth Lux & Kitchen Temp easing responsive even when paused
    if (currentScene === 1) {
      animateTelemetryEasing(dt);
    }
  }

  // --- HIDDEN COMMITTEE PWA INSTALL & FULLSCREEN TRIGGER ("EXHIBITION DISPLAY") ---
  let deferredInstallPrompt = null;

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
  });

  function toggleFullscreen() {
    const docEl = document.documentElement;
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (!fsEl) {
      const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
      if (req) {
        Promise.resolve(req.call(docEl)).catch(() => {});
      }
    } else {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) {
        Promise.resolve(exit.call(document)).catch(() => {});
      }
    }
  }

  if (btnExhibitionMode) {
    btnExhibitionMode.addEventListener('click', async () => {
      // If browser offers PWA install prompt and not yet standalone, trigger install first
      const isStandalone = window.matchMedia('(display-mode: fullscreen)').matches || window.matchMedia('(display-mode: standalone)').matches;
      if (deferredInstallPrompt && !isStandalone) {
        deferredInstallPrompt.prompt();
        try {
          await deferredInstallPrompt.userChoice;
        } catch (_) {}
        deferredInstallPrompt = null;
        return;
      }
      toggleFullscreen();
    });
  }

  // Pre-decode SakuKu PNGs asynchronously so transitions never stutter on Android
  if (typeof HTMLImageElement !== 'undefined' && 'decode' in HTMLImageElement.prototype) {
    document.querySelectorAll('.screen-slide img').forEach((img) => {
      if (img.decode) img.decode().catch(() => {});
    });
  }

  // Initialize cleanly (Daytime, all lamps OFF)
  syncModeUI();
  resetSmartNestDemo();
  resetSakukuDemo();
  setInterval(tick, 100);
})();
