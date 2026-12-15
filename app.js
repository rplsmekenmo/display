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
  const iconPause = document.getElementById('iconPause');
  const iconPlay = document.getElementById('iconPlay');
  const pauseLabel = document.getElementById('pauseLabel');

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
  const laptopSlides = Array.from(document.querySelectorAll('.laptop-screen .screen-slide'));
  const phoneSlides = Array.from(document.querySelectorAll('.phone-screen .screen-slide'));
  const syncCaption = document.getElementById('syncCaption');

  // --- MASTER SHOWCASE STATE ---
  let currentScene = 0;
  let isPaused = false;
  let sceneElapsed = 0;
  let lastFrameTime = performance.now();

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
  const sakukuCaptions = [
    'Cross-Platform Sync · Dashboard',
    'Cross-Platform Sync · Transaksi & Input',
    'Cross-Platform Sync · Financial Reports',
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

  // Automatic 18-second SmartNest narrative loop
  function updateSmartNestChoreography(elapsedMs) {
    let phase = 0;
    if (elapsedMs >= 14600) {
      phase = 5; // Cool down + Smooth Sunrise -> All lamps OFF
    } else if (elapsedMs >= 10800) {
      phase = 4; // Kitchen DHT Overheat -> Garasi Buzzer Alarm!
    } else if (elapsedMs >= 7800) {
      phase = 3; // Night + Main Lamps ON -> 2 RGB Garasi Lights ON!
    } else if (elapsedMs >= 5000) {
      phase = 2; // After night settles -> Main house lamps cascade ON
    } else if (elapsedMs >= 2800) {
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
     2. SAKUKU CROSS-PLATFORM MOCKUP CHOREOGRAPHY
     ======================================================================== */
  function setSakukuBeat(beatIndex) {
    if (beatIndex === currentSakukuBeat && deviceStage.classList.contains('beat-' + beatIndex)) {
      return;
    }
    currentSakukuBeat = beatIndex;

    deviceStage.classList.remove('beat-0', 'beat-1', 'beat-2');
    deviceStage.classList.add('beat-' + beatIndex);

    laptopSlides.forEach((slide, idx) => {
      slide.classList.toggle('is-active', idx === beatIndex);
    });
    phoneSlides.forEach((slide, idx) => {
      slide.classList.toggle('is-active', idx === beatIndex);
    });
    sakukuSteps.forEach((step, idx) => {
      step.classList.toggle('is-active', idx === beatIndex);
    });

    if (syncCaption) {
      syncCaption.textContent = sakukuCaptions[beatIndex] || sakukuCaptions[0];
    }
  }

  function updateSakukuChoreography(elapsedMs, totalDurationMs) {
    const ratio = elapsedMs / totalDurationMs;
    if (ratio < 0.32) {
      setSakukuBeat(0);
    } else if (ratio < 0.64) {
      setSakukuBeat(1);
    } else {
      setSakukuBeat(2);
    }
  }

  sakukuSteps.forEach((btn) => {
    btn.addEventListener('click', () => {
      const beat = Number(btn.getAttribute('data-sakuku-beat'));
      setSakukuBeat(beat);
      if (currentScene === 2) {
        const dur = getSceneDuration(2);
        sceneElapsed = beat === 0 ? 0 : beat === 1 ? dur * 0.34 : dur * 0.66;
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
        navFills[idx].style.width = idx < currentScene ? '100%' : '0%';
      }
    });

    if (currentScene === 1) {
      resetSmartNestDemo();
    } else if (currentScene === 2) {
      clearScheduledTimers();
      setSakukuBeat(0);
    } else {
      clearScheduledTimers();
    }
  }

  function togglePause() {
    isPaused = !isPaused;
    if (iconPause) iconPause.style.display = isPaused ? 'none' : 'block';
    if (iconPlay) iconPlay.style.display = isPaused ? 'block' : 'none';
    if (pauseLabel) pauseLabel.textContent = isPaused ? 'Paused' : 'Auto';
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

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      togglePause();
    } else if (e.code === 'ArrowRight') {
      goToScene(currentScene + 1);
    } else if (e.code === 'ArrowLeft') {
      goToScene(currentScene - 1);
    } else if (e.key >= '1' && e.key <= '4') {
      goToScene(Number(e.key) - 1);
    }
  });

  function tick(now) {
    const dt = Math.min(now - lastFrameTime, 120);
    lastFrameTime = now;

    if (!isPaused) {
      const duration = getSceneDuration(currentScene);
      sceneElapsed += dt;

      const progress = Math.min(sceneElapsed / duration, 1);
      if (navFills[currentScene]) {
        navFills[currentScene].style.width = (progress * 100).toFixed(2) + '%';
      }

      if (currentScene === 1) {
        updateSmartNestChoreography(sceneElapsed);
        tickDhtTelemetry(dt);
      } else if (currentScene === 2) {
        updateSakukuChoreography(sceneElapsed, duration);
      }

      if (sceneElapsed >= duration) {
        goToScene(currentScene + 1);
      }
    }

    // Keep smooth Lux & Kitchen Temp easing responsive even when paused
    if (currentScene === 1) {
      animateTelemetryEasing(dt);
    }

    requestAnimationFrame(tick);
  }

  // Initialize cleanly (Daytime, all lamps OFF)
  resetSmartNestDemo();
  setSakukuBeat(0);
  requestAnimationFrame(tick);
})();
