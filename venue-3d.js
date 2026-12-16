/* venue-3d.js */
const canvas = document.getElementById('gameCanvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070d1a);
scene.fog = new THREE.FogExp2(0x070d1a, 0.009);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 190);

function makeBannerTexture(title, subtitle, bg = '#090d16', border = '#fbbf24', titleCol = '#fef08a', subCol = '#38bdf8') {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = border;
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, c.width - 24, c.height - 24);

  ctx.fillStyle = titleCol;
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 512, 112);

  ctx.fillStyle = subCol;
  ctx.font = 'bold 26px monospace';
  ctx.fillText(subtitle, 512, 184);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeMachineNumberTexture(numStr, accentHex = '#fbbf24') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, c.width - 12, c.height - 12);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 72px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`#${numStr}`, c.width / 2, c.height / 2 + 4);
  ctx.textBaseline = 'alphabetic';
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const kioskScreens = [];

function drawKioskScreenToCanvas(ctx, w, h, cust) {
  ctx.fillStyle = '#060c18';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 12;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(24, 24, w - 48, 56);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('KIOSK • GUEST OR MEMBER LOGIN', w / 2, 60);

  if (!cust) {
    ctx.fillStyle = '#10b981';
    ctx.fillRect(48, 108, w - 96, 86);
    ctx.fillStyle = '#021a11';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('GUEST CHECK-IN (ANONYMOUS)', w / 2, 146);
    ctx.font = 'bold 16px monospace';
    ctx.fillText('TAP GUEST → PRINT PIN SLIP', w / 2, 174);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(48, 214, w - 96, 134);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 214, w - 96, 134);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('MEMBER LOGIN', w / 2, 246);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('USERNAME + DOB PIN (****)', w / 2, 282);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px sans-serif';
    ctx.fillText('No registration on public kiosk', w / 2, 322);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('READY FOR CUSTOMER', w / 2, 415);
    return;
  }

  const modeLabel = cust.accountType === 'member' ? 'MEMBER LOGIN' : 'GUEST CHECK-IN (NO NAME)';
  ctx.fillStyle = cust.accountType === 'member' ? '#0284c7' : '#d97706';
  ctx.fillRect(36, 96, w - 72, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(modeLabel, w / 2, 124);

  ctx.fillStyle = '#111827';
  ctx.fillRect(36, 162, w - 72, 240);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 162, w - 72, 240);

  ctx.fillStyle = '#6ee7b7';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(`PRINTED SLIP • SLOT #0${cust.slotNumber}`, w / 2, 224);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px monospace';
  ctx.fillText(`SESSION PIN: ${cust.pin}`, w / 2, 282);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('ENTER THIS PIN AT THE MACHINE TO UNLOCK', w / 2, 344);
}

function refreshKioskScreens() {
  const activeKioskCust = state.floorCustomers.find(c => c.stage === 'atKiosk') || null;
  kioskScreens.forEach(ks => {
    drawKioskScreenToCanvas(ks.ctx, ks.canvas.width, ks.canvas.height, activeKioskCust);
    ks.texture.needsUpdate = true;
  });
}

function normalizePortraitSpec(specOrJacket, hairHex = 0x1d4ed8, hasCap = false) {
  if (specOrJacket && typeof specOrJacket === 'object') {
    return {
      shortName: specOrJacket.shortName || specOrJacket.name || 'Guest',
      skinHex: specOrJacket.skinHex || 0xfdba74,
      jacketHex: specOrJacket.jacketHex || 0x0284c7,
      hairHex: specOrJacket.hairHex || 0x1d4ed8,
      eyeHex: specOrJacket.eyeHex || 0x2563eb,
      eyeLabel: specOrJacket.eyeLabel || 'Blue Eyes',
      markType: specOrJacket.markType || 'none',
      markHex: specOrJacket.markHex || 0x0ea5e9,
      markLabel: specOrJacket.markLabel || 'No Mark',
      facialHair: specOrJacket.facialHair || 'None',
      hasCap: Boolean(specOrJacket.hasCap)
    };
  }
  return {
    shortName: 'Guest',
    skinHex: 0xfdba74,
    jacketHex: specOrJacket || 0x0284c7,
    hairHex: hairHex || 0x1d4ed8,
    eyeHex: 0x2563eb,
    eyeLabel: 'Blue Eyes',
    markType: 'freckles',
    markHex: 0x9a3412,
    markLabel: 'Amber Freckles',
    facialHair: 'Clean-Shaven',
    hasCap: Boolean(hasCap)
  };
}

function drawMarkOnPortrait(ctx, cx, headY, headR, markType, markHex) {
  if (!markType || markType === 'none') return;
  ctx.fillStyle = markHex;
  if (markType === 'freckles') {
    const rDot = Math.max(2, headR * 0.085);
    ctx.beginPath();
    ctx.arc(cx - headR * 0.44, headY + headR * 0.22, rDot, 0, Math.PI * 2);
    ctx.arc(cx - headR * 0.28, headY + headR * 0.30, rDot, 0, Math.PI * 2);
    ctx.arc(cx - headR * 0.38, headY + headR * 0.38, rDot * 0.85, 0, Math.PI * 2);
    ctx.fill();
  } else if (markType === 'mole' || markType === 'spot') {
    const rSpot = Math.max(3, headR * 0.13);
    ctx.beginPath();
    ctx.arc(cx - headR * 0.36, headY + headR * 0.34, rSpot, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(cx - headR * 0.56, headY + headR * 0.14, Math.max(3, headR * 0.14), Math.max(7, headR * 0.42));
  }
}

function drawPortraitOnCanvas(ctx, x, y, size, spec) {
  const p = normalizePortraitSpec(spec);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, size, size);
  ctx.clip();

  ctx.fillStyle = '#071022';
  ctx.fillRect(x, y, size, size);

  const jHex = '#' + (p.jacketHex || 0x0284c7).toString(16).padStart(6, '0');
  const hHex = '#' + (p.hairHex || 0x1d4ed8).toString(16).padStart(6, '0');
  const sHex = '#' + (p.skinHex || 0xfdba74).toString(16).padStart(6, '0');
  const eHex = '#' + (p.eyeHex || 0x2563eb).toString(16).padStart(6, '0');
  const mHex = '#' + (p.markHex || 0x0ea5e9).toString(16).padStart(6, '0');

  const cx = x + size * 0.5;
  const headY = y + size * 0.43;
  const headR = size * 0.22;

  ctx.fillStyle = jHex;
  ctx.beginPath();
  ctx.ellipse(cx, y + size * 0.94, size * 0.36, size * 0.28, 0, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(cx - headR * 0.22, headY + headR * 0.78, headR * 0.44, headR * 0.22);

  ctx.fillStyle = sHex;
  ctx.fillRect(cx - headR * 0.32, headY + headR * 0.72, headR * 0.64, headR * 0.45);
  ctx.beginPath();
  ctx.arc(cx, headY, headR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hHex;
  ctx.beginPath();
  ctx.arc(cx, headY - headR * 0.12, headR * 1.04, Math.PI, 0);
  ctx.fill();

  if (p.hasCap) {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cx - headR * 1.05, headY - headR * 0.78, headR * 2.1, headR * 0.32);
  }

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - headR * 0.36, headY - headR * 0.04, Math.max(2.5, headR * 0.16), 0, Math.PI * 2);
  ctx.arc(cx + headR * 0.36, headY - headR * 0.04, Math.max(2.5, headR * 0.16), 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = eHex;
  ctx.beginPath();
  ctx.arc(cx - headR * 0.36, headY - headR * 0.04, Math.max(1.5, headR * 0.095), 0, Math.PI * 2);
  ctx.arc(cx + headR * 0.36, headY - headR * 0.04, Math.max(1.5, headR * 0.095), 0, Math.PI * 2);
  ctx.fill();

  drawMarkOnPortrait(ctx, cx, headY, headR, p.markType, mHex);

  ctx.restore();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, size, size);
}

function drawScrambledPortraitOnCanvas(ctx, x, y, size, seedStr = 'x') {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, size, size);
  ctx.clip();

  const palette = ['#0f172a', '#1e293b', '#334155', '#0284c7', '#f59e0b', '#8b5cf6', '#10b981', '#0ea5e9'];
  const grid = 6;
  const cell = size / grid;
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let gy = 0; gy < grid; gy++) {
    for (let gx = 0; gx < grid; gx++) {
      hash ^= gx * 37 + gy * 911;
      hash = Math.imul(hash, 16777619);
      const col = palette[Math.abs(hash) % palette.length];
      ctx.fillStyle = col;
      ctx.fillRect(x + gx * cell, y + gy * cell, cell + 0.5, cell + 0.5);
    }
  }

  ctx.fillStyle = 'rgba(7, 13, 25, 0.58)';
  ctx.fillRect(x, y + size * 0.66, size, size * 0.34);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SCRAMBLED', x + size / 2, y + size * 0.88);

  ctx.restore();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, size, size);
}

const recPcCanvas = document.createElement('canvas');
recPcCanvas.width = 1024;
recPcCanvas.height = 640;
const recPcCtx = recPcCanvas.getContext('2d');
const recPcTexture = new THREE.CanvasTexture(recPcCanvas);
recPcTexture.needsUpdate = true;

let pcHitBoxes = [];

const PENUMBRA_TABS = [
  { id: 'checkin', label: 'Check In' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'selfexclude', label: 'Self-Exclude' },
  { id: 'excludedlist', label: 'Self-Excluded' },
  { id: 'newreg', label: 'New Reg' },
  { id: 'members', label: 'Members' },
  { id: 'ex2', label: 'Example 2' },
  { id: 'ex3', label: 'Example 3' },
  { id: 'ex4', label: 'Example 4' },
  { id: 'audit', label: 'Logs' }
];

function registerPcHitBox(x, y, w, h, action, payload = null) {
  pcHitBoxes.push({ x, y, w, h, action, payload });
}

function drawPcButton(ctx, x, y, w, h, text, fillHex, textHex, borderHex, action, payload = null, fontSize = 16, disabled = false) {
  ctx.fillStyle = fillHex;
  ctx.fillRect(x, y, w, h);
  if (borderHex) {
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }
  ctx.fillStyle = textHex;
  ctx.font = `bold ${fontSize}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  if (action && !disabled) {
    registerPcHitBox(x, y, w, h, action, payload);
  }
}

function drawWrappedCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text || '').split(' ');
  let line = '';
  let lineCount = 0;
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    if (ctx.measureText(testLine).width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, y + lineCount * lineHeight);
      line = words[n] + ' ';
      lineCount++;
      if (lineCount >= maxLines) return;
    } else {
      line = testLine;
    }
  }
  if (lineCount < maxLines) {
    ctx.fillText(line.trim(), x, y + lineCount * lineHeight);
  }
}

function toggleScrambleExcludedPhoto(recordId) {
  const rec = state.selfExcludedCustomers.find(x => x.id === recordId);
  if (!rec) return;
  sfxClick();
  rec.photoRevealed = !rec.photoRevealed;
  rec.unscrambling = false;
  logStaffNotification(
    rec.photoRevealed ? 'PORTRAIT UNSCRAMBLED' : 'PORTRAIT SCRAMBLED',
    rec.photoRevealed
      ? `Unscrambled portrait for ${rec.name} (logged via ${rec.channel}).`
      : `Re-scrambled portrait for ${rec.name} back to mosaic state.`,
    rec.photoRevealed ? 'green' : 'amber'
  );
  drawReceptionPcScreen();
}

function drawReceptionPcScreen() {
  const ctx = recPcCtx;
  const w = recPcCanvas.width;
  const h = recPcCanvas.height;
  pcHitBoxes = [];

  const tab = state.pcActiveTab || 'checkin';

  ctx.fillStyle = '#070d19';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#0b1426';
  ctx.fillRect(0, 0, w, 46);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 46); ctx.lineTo(w, 46); ctx.stroke();

  const tabObj = PENUMBRA_TABS.find(t => t.id === tab) || PENUMBRA_TABS[0];
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`PENUMBRA OS // ${tabObj.label.toUpperCase()} (${STAFF_NAME.toUpperCase()})`, 18, 31);

  const deskCust = getActiveDeskCustomer();
  const waitingCount = getWaitingDeskCustomers().length;
  if (deskCust && deskCust.atDeskFront && deskCust.requestTriggered && deskCust.lockedRequest) {
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'right';
    const qSuffix = waitingCount > 0 ? ` • ${waitingCount} QUEUED` : '';
    const activeLabel = getCustomerDisplayLabel(deskCust).toUpperCase();
    ctx.fillText(`ACTIVE: ${activeLabel} (${deskCust.lockedRequest.toUpperCase()})${qSuffix}`, w - 18, 30);
  }

  const tabCols = 5;
  const tabW = 194;
  const tabH = 36;
  const tabStartX = 14;
  const tabStartY = 54;

  PENUMBRA_TABS.forEach((t, idx) => {
    const c = idx % tabCols;
    const r = Math.floor(idx / tabCols);
    const tx = tabStartX + c * (tabW + 6);
    const ty = tabStartY + r * (tabH + 6);
    const isActive = t.id === tab;
    const hasTaskAlert = t.id === 'tasks' && getUnresolvedSlotTasks().length > 0;
    const isCustomerMatchedTab = Boolean(
      deskCust &&
      deskCust.atDeskFront &&
      deskCust.requestTriggered &&
      ((deskCust.lockedRequest === 'Guest Check-In' && t.id === 'checkin') ||
       (deskCust.lockedRequest === 'Self-Exclude' && t.id === 'selfexclude') ||
       (deskCust.lockedRequest === 'Member Registration' && t.id === 'newreg') ||
       ((deskCust.lockedRequest === 'eVoucher Payout' || deskCust.lockedRequest === 'Member Check-In & Top-Up') && t.id === 'members'))
    );

    const labelTxt = hasTaskAlert ? `${t.label} (!)` : t.label;
    const bgCol = isActive
      ? '#06b6d4'
      : (hasTaskAlert ? '#7f1d1d' : (isCustomerMatchedTab ? '#78350f' : '#162033'));
    const txtCol = isActive ? '#03151c' : (isCustomerMatchedTab ? '#fde68a' : '#f8fafc');
    const brdCol = isActive ? '#67e8f9' : (hasTaskAlert ? '#f87171' : (isCustomerMatchedTab ? '#f59e0b' : '#334155'));

    drawPcButton(ctx, tx, ty, tabW, tabH, labelTxt, bgCol, txtCol, brdCol, 'switchTab', t.id, 16);
  });

  const bodyY = 146;
  const bodyX = 18;
  const bodyW = w - 36;

  if (tab === 'checkin') {
    const g = state.guestCheckIn;
    const activeGuestCust = state.floorCustomers.find(c => c.id === g.customerId) ||
      (deskCust && deskCust.atDeskFront && deskCust.requestTriggered && deskCust.lockedRequest === 'Guest Check-In' ? deskCust : null);
    const guestLabel = activeGuestCust ? getCustomerDisplayLabel(activeGuestCust) : (g.customerName || 'Ready for Guest');
    const targetSlot = activeGuestCust ? activeGuestCust.slotNumber : (g.targetSlot || 2);
    const canPrintPin = Boolean(g.photoReady && !g.burstRunning && !g.pinPrinted);

    ctx.fillStyle = '#111b2e';
    ctx.fillRect(bodyX, bodyY, bodyW, 74);
    ctx.strokeStyle = '#1e293b';
    ctx.strokeRect(bodyX, bodyY, bodyW, 74);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 21px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Guest Check-In • ${guestLabel} • Slot #0${targetSlot}`, bodyX + 16, bodyY + 31);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '16px sans-serif';
    ctx.fillText(
      activeGuestCust
        ? 'Checks self-exclusion & 24h cooling-off DB automatically • No name collected'
        : 'Screen ready • Checks self-exclusion & 24h cooling-off DB before issuing PIN',
      bodyX + 16,
      bodyY + 57
    );

    drawPcButton(
      ctx,
      bodyX,
      bodyY + 88,
      (bodyW - 16) / 2,
      68,
      g.burstRunning ? '📸 CAPTURING BURST...' : '📷 TAKE PHOTO',
      g.burstRunning ? '#0369a1' : '#0284c7',
      '#ffffff',
      '#38bdf8',
      'guestTakePhoto',
      null,
      22,
      g.burstRunning
    );

    drawPcButton(
      ctx,
      bodyX + (bodyW - 16) / 2 + 16,
      bodyY + 88,
      (bodyW - 16) / 2,
      68,
      canPrintPin ? '🖨️ PRINT PIN' : (g.pinPrinted ? '✓ PIN PRINTED' : '🔒 PRINT PIN (PHOTO REQUIRED)'),
      canPrintPin ? '#10b981' : '#1b2232',
      canPrintPin ? '#021a11' : '#64748b',
      canPrintPin ? '#6ee7b7' : '#283548',
      'guestPrintPin',
      null,
      canPrintPin ? 22 : 17,
      !canPrintPin
    );

    ctx.fillStyle = '#0b1222';
    ctx.fillRect(bodyX, bodyY + 170, bodyW, 206);
    ctx.strokeStyle = g.pinPrinted ? '#10b981' : (g.photoReady ? '#38bdf8' : '#334155');
    ctx.lineWidth = 2;
    ctx.strokeRect(bodyX, bodyY + 170, bodyW, 206);

    if (g.burstRunning) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 22px monospace';
      ctx.fillText('FLASHING & CYCLING BURST SHOTS...', w / 2, bodyY + 255);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '17px sans-serif';
      ctx.fillText('Capturing guest image for check-in confirmation', w / 2, bodyY + 295);
    } else if (g.pinPrinted) {
      if (g.capturedProfile) {
        drawPortraitOnCanvas(ctx, bodyX + 22, bodyY + 194, 156, g.capturedProfile);
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6ee7b7';
      ctx.font = 'bold 21px monospace';
      ctx.fillText(`4-DIGIT GUEST PIN PRINTED: ${g.printedPin} (ANONYMOUS)`, bodyX + 198, bodyY + 234);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '17px sans-serif';
      ctx.fillText(`Self-exclusion & 24h cooling-off DB clear • Collecting slip for Slot #0${targetSlot}.`, bodyX + 198, bodyY + 272);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '15px sans-serif';
      ctx.fillText('Temporary photo buffer clears automatically on reset.', bodyX + 198, bodyY + 306);
    } else if (g.photoReady) {
      if (g.capturedProfile) {
        drawPortraitOnCanvas(ctx, bodyX + 22, bodyY + 194, 156, g.capturedProfile);
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = '#67e8f9';
      ctx.font = 'bold 21px monospace';
      ctx.fillText('GUEST PHOTO CAPTURED ON SCREEN', bodyX + 198, bodyY + 234);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '17px sans-serif';
      ctx.fillText('PRINT PIN is now unlocked — click PRINT PIN to issue the slip.', bodyX + 198, bodyY + 272);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '15px sans-serif';
      ctx.fillText(
        g.capturedProfile ? `${g.capturedProfile.eyeLabel} • ${g.capturedProfile.markLabel}` : 'No name stored',
        bodyX + 198,
        bodyY + 306
      );
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#94a3b8';
      ctx.font = '19px sans-serif';
      ctx.fillText('Step 1: Click TAKE PHOTO to show guest photo on screen', w / 2, bodyY + 254);
      ctx.fillStyle = '#64748b';
      ctx.font = '16px monospace';
      ctx.fillText('Step 2: PRINT PIN unlocks once photo & DB checks pass', w / 2, bodyY + 292);
    }
  } else if (tab === 'tasks') {
    const tasks = state.pendingSlotTasks;
    if (state.staffCheckModalStep === 'investigateFile' && tasks.length > 0) {
      const t = tasks.find(x => !x.resolved) || tasks[0];
      const checkedLabel = getProfileDisplayLabel(t.checkedInProfile, t.isGuest);
      ctx.fillStyle = 'rgba(127, 29, 29, 0.85)';
      ctx.fillRect(bodyX, bodyY, bodyW, 74);
      ctx.fillStyle = '#fef2f2';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`ROUTINE CHECK — SLOT #0${t.slotNumber} (PIN ${t.pin})`, bodyX + 14, bodyY + 26);
      ctx.font = '15px sans-serif';
      ctx.fillText('Ask name -> Thank you -> "Do you have any photo ID on you today please sir?"', bodyX + 14, bodyY + 54);

      drawPortraitOnCanvas(ctx, bodyX + 18, bodyY + 88, 96, t.checkedInProfile);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`System Check-In Photo: ${checkedLabel}`, bodyX + 132, bodyY + 120);
      ctx.fillStyle = '#fde68a';
      ctx.font = '15px sans-serif';
      ctx.fillText('Look over at the machine on the floor to compare against the person seated.', bodyX + 132, bodyY + 148);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px sans-serif';
      ctx.fillText(`Reference traits: ${t.checkedInProfile.eyeLabel} • ${t.checkedInProfile.markLabel}`, bodyX + 132, bodyY + 172);

      drawPcButton(
        ctx,
        bodyX,
        bodyY + 200,
        bodyW,
        48,
        '🪪 Photo ID Shown -> Place Account on Hold (Up to 48h) & Offer Guest Check-In',
        '#d97706',
        '#1c1002',
        '#fde68a',
        'completeRoutineHold',
        { taskId: t.id, hadPhotoId: true },
        16
      );
      drawPcButton(
        ctx,
        bodyX,
        bodyY + 256,
        bodyW,
        48,
        '🚫 No Photo ID -> Place Account on Hold (Up to 48h) & Offer Guest Check-In',
        '#dc2626',
        '#ffffff',
        '#fca5a5',
        'completeRoutineHold',
        { taskId: t.id, hadPhotoId: false },
        16
      );
      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('If asked "What about my account?": explain we need up to 48 hours to look into the image mismatch.', bodyX + 6, bodyY + 330);
    } else if (tasks.length === 0) {
      ctx.fillStyle = '#111b2e';
      ctx.fillRect(bodyX, bodyY, bodyW, 112);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 19px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('No machine PIN-unlock tasks waiting right now.', bodyX + 18, bodyY + 38);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px sans-serif';
      ctx.fillText('When customers check in, unlock slots, or swap seats, a single check-in photo appears here.', bodyX + 18, bodyY + 68);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '15px monospace';
      ctx.fillText('TIP: Look over at the numbered machines (#1–#4) to visually verify who is playing.', bodyX + 18, bodyY + 96);
    } else {
      tasks.slice(0, 3).forEach((t, idx) => {
        const ry = bodyY + idx * 116;
        const checkedLabel = getProfileDisplayLabel(t.checkedInProfile, t.isGuest);
        ctx.fillStyle = t.resolved ? 'rgba(16, 185, 129, 0.14)' : 'rgba(127, 29, 29, 0.45)';
        ctx.fillRect(bodyX, ry, bodyW, 104);
        ctx.strokeStyle = t.resolved ? '#10b981' : '#f87171';
        ctx.lineWidth = 2;
        ctx.strokeRect(bodyX, ry, bodyW, 104);

        drawPortraitOnCanvas(ctx, bodyX + 12, ry + 10, 84, t.checkedInProfile);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`SLOT #0${t.slotNumber} • PIN ${t.pin} (${t.sourceChannel || 'KIOSK'})`, bodyX + 112, ry + 34);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '16px sans-serif';
        ctx.fillText(`Checked in: ${checkedLabel}`, bodyX + 112, ry + 62);
        ctx.fillStyle = '#fde68a';
        ctx.font = '14px sans-serif';
        ctx.fillText(`Look at Slot #${t.slotNumber} on floor to check person (${t.checkedInProfile.eyeLabel} • ${t.checkedInProfile.markLabel})`, bodyX + 112, ry + 86);

        if (!t.resolved) {
          drawPcButton(ctx, bodyX + bodyW - 280, ry + 12, 130, 80, '✅ MATCHED', '#10b981', '#021a11', '#6ee7b7', 'taskMatch', t.id, 16);
          drawPcButton(ctx, bodyX + bodyW - 140, ry + 12, 128, 80, '🔍 INVESTIGATE', '#dc2626', '#ffffff', '#fca5a5', 'taskInvestigate', t.id, 15);
        } else {
          ctx.fillStyle = '#6ee7b7';
          ctx.font = 'bold 16px monospace';
          ctx.textAlign = 'right';
          ctx.fillText(t.outcome || 'RESOLVED', bodyX + bodyW - 18, ry + 56);
        }
      });
    }
  } else if (tab === 'selfexclude') {
    const f = state.selfExcludeFlow;
    ctx.fillStyle = '#111b2e';
    ctx.fillRect(bodyX, bodyY, bodyW, 46);
    ctx.strokeStyle = f.coolingOffApplied ? '#ef4444' : '#334155';
    ctx.strokeRect(bodyX, bodyY, bodyW, 46);
    ctx.fillStyle = f.coolingOffApplied ? '#fca5a5' : '#f8fafc';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'left';
    const statusHeadline = f.coolingOffApplied
      ? '24-HOUR COOLING-OFF LOCK ACTIVE (DECLINED SELF-EXCLUSION T&Cs)'
      : `Member Status: ${f.askedMember ? (f.isMember ? 'YES (Member — Username & DOB)' : 'NO (Non-Member — Name, DOB, Phone, Email)') : 'Talk to active desk customer first'}`;
    ctx.fillText(statusHeadline, bodyX + 14, bodyY + 29);

    const fields = [
      { label: f.isMember ? 'USERNAME' : 'FULL NAME (NOT USERNAME)', val: f.isMember ? f.username : f.name },
      { label: 'DATE OF BIRTH', val: f.dob },
      { label: 'TELEPHONE NUMBER', val: f.phone ? maskPhoneLastThree(f.phone) : (f.isMember ? 'N/A (Member)' : '') },
      { label: 'EMAIL ADDRESS', val: f.email || (f.isMember ? 'N/A (Member)' : '') }
    ];
    fields.forEach((fld, idx) => {
      const fc = idx % 2;
      const fr = Math.floor(idx / 2);
      const fx = bodyX + fc * ((bodyW - 12) / 2 + 12);
      const fy = bodyY + 56 + fr * 62;
      const fw = (bodyW - 12) / 2;
      ctx.fillStyle = '#0b1222';
      ctx.fillRect(fx, fy, fw, 54);
      ctx.strokeStyle = '#334155';
      ctx.strokeRect(fx, fy, fw, 54);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(fld.label, fx + 10, fy + 20);
      ctx.fillStyle = fld.val ? '#6ee7b7' : '#64748b';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(fld.val || '— auto-fills from customer —', fx + 10, fy + 43);
    });

    const durations = ['6 months', '1 year', '5 years', 'Indefinite'];
    durations.forEach((d, idx) => {
      const dw = (bodyW - 24) / 4;
      const dx = bodyX + idx * (dw + 8);
      const dy = bodyY + 190;
      const active = f.duration === d;
      drawPcButton(ctx, dx, dy, dw, 42, d, active ? '#f59e0b' : '#1e293b', active ? '#1c1002' : '#f8fafc', active ? '#fde68a' : '#475569', 'setExDuration', d, 16);
    });

    drawPcButton(ctx, bodyX, bodyY + 244, bodyW, 48, '🛑 SELF-EXCLUDE (SHOW TERMS & CONDITIONS)', '#dc2626', '#ffffff', '#fca5a5', 'hitSelfExclude', null, 18);

    if (f.termsShown) {
      ctx.fillStyle = f.coolingOffApplied ? 'rgba(127, 29, 29, 0.55)' : '#1e293b';
      ctx.fillRect(bodyX, bodyY + 300, bodyW, 74);

      const decided = f.customerAnswer !== null && !f.deciding && !f.coolingOffApplied;
      const yesAllowed = decided && f.customerAnswer === true;
      const noAllowed = decided && f.customerAnswer === false;

      ctx.fillStyle = f.coolingOffApplied ? '#fca5a5' : '#fde68a';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'left';
      if (f.coolingOffApplied) {
        ctx.fillText('24-HOUR COOL-OFF LOCKED: Blocks Guest Check-In & Member Registration for 24h.', bodyX + 14, bodyY + 332);
      } else if (f.deciding) {
        ctx.fillText('Customer is deciding...', bodyX + 14, bodyY + 332);
      } else if (f.customerAnswer === true) {
        ctx.fillText('Customer said YES -> Click YES (PRINT)', bodyX + 14, bodyY + 332);
      } else if (f.customerAnswer === false) {
        ctx.fillText('Customer declined -> Click DECLINE (triggers 24h cool-off lock)', bodyX + 14, bodyY + 332);
      } else {
        ctx.fillText('Ask customer first — buttons unlock after their decision', bodyX + 14, bodyY + 332);
      }

      drawPcButton(
        ctx,
        bodyX + bodyW - 350,
        bodyY + 312,
        165,
        48,
        'YES (PRINT)',
        yesAllowed ? '#10b981' : '#1b2232',
        yesAllowed ? '#021a11' : '#64748b',
        yesAllowed ? '#6ee7b7' : '#283548',
        'agreeExTerms',
        true,
        16,
        !yesAllowed
      );
      drawPcButton(
        ctx,
        bodyX + bodyW - 175,
        bodyY + 312,
        165,
        48,
        f.coolingOffApplied ? '24H LOCKED' : 'DECLINE',
        noAllowed ? '#475569' : '#1b2232',
        noAllowed ? '#ffffff' : (f.coolingOffApplied ? '#fca5a5' : '#64748b'),
        noAllowed ? '#94a3b8' : (f.coolingOffApplied ? '#ef4444' : '#283548'),
        'agreeExTerms',
        false,
        16,
        !noAllowed
      );
    }
  } else if (tab === 'excludedlist') {
    const combinedRows = [
      ...state.coolingOffCustomers.map(c => ({ ...c, _recordKind: 'cooloff' })),
      ...state.selfExcludedCustomers.map(e => ({ ...e, _recordKind: 'excluded' }))
    ];

    combinedRows.slice(0, 4).forEach((item, idx) => {
      const ry = bodyY + idx * 96;
      const isCoolOff = item._recordKind === 'cooloff';

      ctx.fillStyle = isCoolOff ? 'rgba(180, 83, 9, 0.34)' : 'rgba(127, 29, 29, 0.35)';
      ctx.fillRect(bodyX, ry, bodyW, 88);
      ctx.strokeStyle = isCoolOff ? '#f59e0b' : (item.photoRevealed ? '#10b981' : '#f59e0b');
      ctx.lineWidth = 2;
      ctx.strokeRect(bodyX, ry, bodyW, 88);

      const thumbX = bodyX + 10;
      const thumbY = ry + 10;
      const thumbSize = 68;

      if (isCoolOff) {
        if (item.profile) {
          drawPortraitOnCanvas(ctx, thumbX, thumbY, thumbSize, item.profile);
        } else {
          drawScrambledPortraitOnCanvas(ctx, thumbX, thumbY, thumbSize, item.id);
        }

        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 17px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`⏳ 24-HOUR COOLING-OFF LOCK // ${item.name}`, bodyX + 90, ry + 30);

        ctx.fillStyle = '#fca5a5';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(`Reason: ${item.reason} • Logged ${item.loggedAt} • Expires ${item.expiresAt}`, bodyX + 90, ry + 53);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '14px sans-serif';
        ctx.fillText('Blocks Guest Check-In (Desk & Kiosk) and Member Registration for 24 hours.', bodyX + 90, ry + 76);
        return;
      }

      if (item.photoRevealed && item.profile) {
        drawPortraitOnCanvas(ctx, thumbX, thumbY, thumbSize, item.profile);
      } else {
        drawScrambledPortraitOnCanvas(ctx, thumbX, thumbY, thumbSize, item.id);
      }
      registerPcHitBox(thumbX, thumbY, thumbSize, thumbSize, 'toggleScrambleExcludedPhoto', item.id);

      const channelLine = item.channel === 'Reception Desk' && item.staffName
        ? `Via: Reception Desk • Staff Member: ${item.staffName}`
        : `Via: ${item.channel || 'Mobile Phone'} • Staff Member: None (Self-Service)`;

      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 17px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${item.name} (${item.username}) • ${item.duration} (Until ${item.excludedUntil || '11/12/2027'})`, bodyX + 90, ry + 30);

      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`${channelLine} • Logged ${item.loggedAt}`, bodyX + 90, ry + 53);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '14px sans-serif';
      const statusNote = item.photoRevealed
        ? `DOB: ${item.dob} • Tel: ${maskPhoneLastThree(item.phone)} • Unscrambled (click to re-scramble)`
        : `DOB: ${item.dob} • Tel: ${maskPhoneLastThree(item.phone)} • Scrambled (click to unscramble)`;
      ctx.fillText(statusNote, bodyX + 90, ry + 76);

      drawPcButton(
        ctx,
        bodyX + bodyW - 166,
        ry + 22,
        154,
        44,
        item.photoRevealed ? '🔒 SCRAMBLE' : '🔓 UNSCRAMBLE',
        item.photoRevealed ? '#334155' : '#0284c7',
        item.photoRevealed ? '#fde68a' : '#ffffff',
        item.photoRevealed ? '#f59e0b' : '#38bdf8',
        'toggleScrambleExcludedPhoto',
        item.id,
        15,
        false
      );
    });
  } else if (tab === 'newreg') {
    const r = state.memberRegFlow;
    const detailsComplete = Boolean(r.name && r.dob && r.email && r.phone && !r.replyingDetails);
    const canTakePhoto = Boolean(detailsComplete && !r.photoBurstRunning && !r.photoTaken);

    drawPcButton(
      ctx,
      bodyX,
      bodyY,
      bodyW,
      44,
      r.photoBurstRunning
        ? '📸 CAPTURING MEMBER PHOTO...'
        : (r.photoTaken
            ? '✓ PHOTO CAPTURED & SYSTEM CHECKED'
            : (canTakePhoto ? '📸 TAKE PICTURE & CHECK SYSTEM' : '🔒 TAKE PICTURE & CHECK SYSTEM (ASK DETAILS FIRST)')),
      r.photoBurstRunning ? '#0369a1' : (r.photoTaken ? '#065f46' : (canTakePhoto ? '#0284c7' : '#1b2232')),
      r.photoTaken ? '#6ee7b7' : (canTakePhoto ? '#ffffff' : '#64748b'),
      r.photoTaken ? '#10b981' : (canTakePhoto ? '#38bdf8' : '#283548'),
      'regPhoto',
      null,
      canTakePhoto ? 17 : 15,
      !canTakePhoto
    );

    const regFields = [
      { label: 'NAME', val: r.name, waiting: r.replyingDetails && r.replyStep === 0 },
      { label: 'DATE OF BIRTH', val: r.dob, waiting: r.replyingDetails && r.replyStep === 1 },
      { label: 'EMAIL', val: r.email, waiting: r.replyingDetails && r.replyStep === 2 },
      { label: 'TELEPHONE', val: r.phone ? maskPhoneLastThree(r.phone) : '', waiting: r.replyingDetails && r.replyStep === 3 }
    ];
    regFields.forEach((fld, idx) => {
      const fc = idx % 2;
      const fr = Math.floor(idx / 2);
      const fx = bodyX + fc * ((bodyW - 12) / 2 + 12);
      const fy = bodyY + 52 + fr * 54;
      const fw = (bodyW - 12) / 2;
      ctx.fillStyle = '#0b1222';
      ctx.fillRect(fx, fy, fw, 48);
      ctx.strokeStyle = fld.val ? '#10b981' : (fld.waiting ? '#f59e0b' : '#334155');
      ctx.strokeRect(fx, fy, fw, 48);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(fld.label, fx + 10, fy + 17);
      ctx.fillStyle = fld.val ? '#6ee7b7' : (fld.waiting ? '#fde68a' : '#64748b');
      ctx.font = 'bold 15px monospace';
      ctx.fillText(
        fld.val || (fld.waiting ? 'customer replying...' : '— ask customer for details —'),
        fx + 10,
        fy + 38
      );
    });

    const photoBoxY = bodyY + 166;
    const photoBoxH = 98;
    ctx.fillStyle = '#0b1222';
    ctx.fillRect(bodyX, photoBoxY, bodyW, photoBoxH);
    ctx.strokeStyle = r.photoTaken ? (r.conflictFound ? '#ef4444' : '#10b981') : '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(bodyX, photoBoxY, bodyW, photoBoxH);

    if (r.photoBurstRunning) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('FLASHING & CAPTURING CUSTOMER PHOTO ON SCREEN...', w / 2, photoBoxY + 55);
    } else if (r.photoTaken && r.capturedProfile) {
      drawPortraitOnCanvas(ctx, bodyX + 12, photoBoxY + 9, 80, r.capturedProfile);
      ctx.textAlign = 'left';
      ctx.fillStyle = r.conflictFound ? '#fca5a5' : '#6ee7b7';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(`PHOTO CAPTURED • ${r.capturedProfile.name.toUpperCase()}`, bodyX + 106, photoBoxY + 34);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '15px sans-serif';
      ctx.fillText(r.conflictReason, bodyX + 106, photoBoxY + 60);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '13px monospace';
      ctx.fillText(
        r.conflictFound
          ? `Excluded / Locked Until: ${r.excludedUntilLabel}`
          : `${r.capturedProfile.eyeLabel} • ${r.capturedProfile.markLabel}`,
        bodyX + 106,
        photoBoxY + 83
      );
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#94a3b8';
      ctx.font = '15px sans-serif';
      ctx.fillText('Customer photo will appear on screen here once TAKE PICTURE & CHECK SYSTEM is clicked.', w / 2, photoBoxY + 55);
    }

    const canShowTerms = Boolean(detailsComplete && r.photoTaken && !r.photoBurstRunning && !r.conflictFound && !r.termsShown && !r.createdMember);
    drawPcButton(
      ctx,
      bodyX,
      bodyY + 272,
      bodyW,
      44,
      r.conflictFound
        ? `⛔ BLOCKED (${r.excludedUntilLabel}) — EXPLAIN & ASK FOR PHOTO ID`
        : (r.termsShown
            ? '📜 MEMBERSHIP TERMS & CONDITIONS SHOWN BELOW'
            : (canShowTerms ? '📜 SHOW MEMBERSHIP TERMS & CONDITIONS' : '🔒 SHOW TERMS & CONDITIONS (COMPLETE DETAILS & PHOTO CHECK)')),
      r.conflictFound ? '#450a0a' : (r.termsShown ? '#1e293b' : (canShowTerms ? '#0284c7' : '#1b2232')),
      r.conflictFound ? '#fca5a5' : (r.termsShown ? '#fde68a' : (canShowTerms ? '#ffffff' : '#64748b')),
      r.conflictFound ? '#ef4444' : (r.termsShown ? '#f59e0b' : (canShowTerms ? '#38bdf8' : '#283548')),
      'regShowTerms',
      null,
      canShowTerms ? 17 : 15,
      !canShowTerms
    );

    if (r.termsShown) {
      const decided = r.customerAnswer !== null && !r.deciding;
      const acceptAllowed = decided && r.customerAnswer === true;
      const declineAllowed = decided && r.customerAnswer === false;

      ctx.fillStyle = '#111b2e';
      ctx.fillRect(bodyX, bodyY + 322, bodyW, 54);
      ctx.strokeStyle = '#334155';
      ctx.strokeRect(bodyX, bodyY + 322, bodyW, 54);

      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'left';
      const promptText = r.deciding
        ? 'Customer is deciding...'
        : (r.offeredGuestFallback
            ? 'Member T&Cs declined -> Ask if they want Guest Check-In instead'
            : (r.customerAnswer === true
                ? 'Customer accepted T&Cs -> Click ACCEPT & CREATE'
                : (r.customerAnswer === false
                    ? 'Customer declined T&Cs -> Click DECLINE'
                    : 'Ask customer first — buttons unlock after their decision')));
      ctx.fillText(promptText, bodyX + 12, bodyY + 354);

      drawPcButton(
        ctx,
        bodyX + bodyW - 340,
        bodyY + 328,
        180,
        42,
        'ACCEPT & CREATE',
        acceptAllowed ? '#10b981' : '#1b2232',
        acceptAllowed ? '#021a11' : '#64748b',
        acceptAllowed ? '#6ee7b7' : '#283548',
        'regTermsDecision',
        true,
        15,
        !acceptAllowed
      );
      drawPcButton(
        ctx,
        bodyX + bodyW - 150,
        bodyY + 328,
        138,
        42,
        'DECLINE',
        declineAllowed ? '#dc2626' : '#1b2232',
        declineAllowed ? '#ffffff' : '#64748b',
        declineAllowed ? '#fca5a5' : '#283548',
        'regTermsDecision',
        false,
        15,
        !declineAllowed
      );
    }
  } else if (tab === 'members') {
    const openedRec = state.openedMemberId
      ? state.registeredMembers.find(m => m.id === state.openedMemberId)
      : null;

    if (openedRec) {
      const subTab = state.memberProfileTab || 'home';
      const ev = openedRec.evoucher || null;
      const topFlow = state.memberTopUpFlow;
      const isTopUpActiveForThisMember = Boolean(topFlow.customerId && topFlow.memberId === openedRec.id);

      ctx.fillStyle = '#111b2e';
      ctx.fillRect(bodyX, bodyY, bodyW, 44);
      ctx.strokeStyle = '#334155';
      ctx.strokeRect(bodyX, bodyY, bodyW, 44);

      drawPcButton(ctx, bodyX + 8, bodyY + 6, 118, 32, '← MEMBERS', '#1e293b', '#fde68a', '#f59e0b', 'closeMemberProfile', null, 14);
      drawPcButton(
        ctx,
        bodyX + 136,
        bodyY + 6,
        130,
        32,
        'HOME',
        subTab === 'home' ? '#06b6d4' : '#1e293b',
        subTab === 'home' ? '#03151c' : '#f8fafc',
        subTab === 'home' ? '#67e8f9' : '#334155',
        'switchMemberSubTab',
        'home',
        14
      );
      drawPcButton(
        ctx,
        bodyX + 274,
        bodyY + 6,
        215,
        32,
        'TRANSACTION HISTORY',
        subTab === 'history' ? '#06b6d4' : '#1e293b',
        subTab === 'history' ? '#03151c' : '#f8fafc',
        subTab === 'history' ? '#67e8f9' : '#334155',
        'switchMemberSubTab',
        'history',
        14
      );

      ctx.fillStyle = '#6ee7b7';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${openedRec.name.toUpperCase()} • ${openedRec.memberNumber} • BAL: £${Number(openedRec.balancePounds || 0).toFixed(2)}`, bodyX + bodyW - 14, bodyY + 28);

      const pSize = 96;
      const pX = bodyX + bodyW - pSize - 12;
      const pY = bodyY + 54;
      if (openedRec.photoRevealed && openedRec.profile) {
        drawPortraitOnCanvas(ctx, pX, pY, pSize, openedRec.profile);
      } else {
        drawScrambledPortraitOnCanvas(ctx, pX, pY, pSize, openedRec.id);
      }
      registerPcHitBox(pX, pY, pSize, pSize, 'toggleOpenedProfilePortraitScramble', openedRec.id);

      drawPcButton(
        ctx,
        pX - 10,
        pY + pSize + 6,
        pSize + 20,
        30,
        openedRec.photoRevealed ? '🔒 SCRAMBLE' : '🔓 UNSCRAMBLE',
        openedRec.photoRevealed ? '#334155' : '#0284c7',
        openedRec.photoRevealed ? '#fde68a' : '#ffffff',
        openedRec.photoRevealed ? '#f59e0b' : '#38bdf8',
        'toggleOpenedProfilePortraitScramble',
        openedRec.id,
        13
      );

      const leftColW = bodyW - pSize - 34;

      if (subTab === 'home') {
        ctx.fillStyle = '#0b1222';
        ctx.fillRect(bodyX, bodyY + 54, leftColW, 212);
        ctx.strokeStyle = '#334155';
        ctx.strokeRect(bodyX, bodyY + 54, leftColW, 212);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 16px monospace';
        ctx.fillText(`MEMBER DETAILS // ${openedRec.memberNumber}`, bodyX + 14, bodyY + 80);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '15px sans-serif';
        ctx.fillText(`Name: ${openedRec.name}   |   Username: ${openedRec.username}`, bodyX + 14, bodyY + 106);
        ctx.fillText(`DOB: ${openedRec.dob}   |   Deposit Limit: ${openedRec.depositLimit || 'None'}`, bodyX + 14, bodyY + 130);
        ctx.fillText(`Email: ${openedRec.email}   |   Tel: ${maskPhoneLastThree(openedRec.phone)}`, bodyX + 14, bodyY + 154);

        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 15px monospace';
        ctx.fillText(`Opened via: ${openedRec.openedVia || 'Reception'}   |   Staff name: ${openedRec.staffName || STAFF_NAME}`, bodyX + 14, bodyY + 186);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '15px monospace';
        ctx.fillText(`Date opened: ${openedRec.dateOpened || DATE_OPENED_STR}   |   Time opened: ${openedRec.timeOpened || '11:15:00'}`, bodyX + 14, bodyY + 212);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '14px sans-serif';
        ctx.fillText(`Chip & PIN top-ups credit account immediately; payment card numbers are never stored.`, bodyX + 14, bodyY + 242);
      } else {
        ctx.fillStyle = '#0b1222';
        ctx.fillRect(bodyX, bodyY + 54, leftColW, 212);
        ctx.strokeStyle = '#334155';
        ctx.strokeRect(bodyX, bodyY + 54, leftColW, 212);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 15px monospace';
        const hdrText = ev
          ? `TIMESTAMPED ACTIVITY — ${ev.terminalLabel.toUpperCase()} (CASHOUT ${ev.cashoutTime})`
          : `TIMESTAMPED ACCOUNT ACTIVITY — ${openedRec.name.toUpperCase()}`;
        ctx.fillText(hdrText, bodyX + 12, bodyY + 76);

        const txs = openedRec.transactions || [];
        if (txs.length === 0) {
          ctx.fillStyle = '#94a3b8';
          ctx.font = '15px sans-serif';
          ctx.fillText('No card deposits or terminal transactions recorded yet.', bodyX + 16, bodyY + 120);
        } else {
          txs.slice(0, 4).forEach((tx, idx) => {
            const ty = bodyY + 90 + idx * 40;
            ctx.fillStyle = idx % 2 === 0 ? '#0f172a' : '#131d33';
            ctx.fillRect(bodyX + 10, ty, leftColW - 20, 35);
            ctx.fillStyle = '#fde68a';
            ctx.font = 'bold 13px monospace';
            ctx.fillText(`[${tx.time}] ${tx.type} (${tx.terminal})`, bodyX + 16, ty + 15);
            ctx.fillStyle = '#e2e8f0';
            ctx.font = '13px sans-serif';
            drawWrappedCanvasText(ctx, `${tx.detail} — ${tx.amount} [${tx.status}]`, bodyX + 16, ty + 30, leftColW - 34, 14, 1);
          });
        }
      }

      const actY = bodyY + 276;
      if (ev) {
        ctx.fillStyle = '#111b2e';
        ctx.fillRect(bodyX, actY, bodyW, 96);
        ctx.strokeStyle = ev.status === 'Processing Payout' ? '#10b981' : '#f59e0b';
        ctx.strokeRect(bodyX, actY, bodyW, 96);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 16px monospace';
        ctx.fillText(`eVOUCHER: £${Number(ev.amountPounds || 200).toFixed(2)} • ${ev.terminalLabel} @ ${ev.cashoutTime} • STATUS: ${ev.status.toUpperCase()}`, bodyX + 14, actY + 26);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '14px sans-serif';
        ctx.fillText(`Cardholder Name Match: "${ev.cardholderName}" == "${openedRec.name}" (Physical bank card checked; card number NOT stored).`, bodyX + 14, actY + 50);

        const alreadyProcessing = ev.status === 'Processing Payout';
        drawPcButton(
          ctx,
          bodyX + 14,
          actY + 58,
          240,
          30,
          '✓ VERIFY VOUCHER & CARD NAME',
          '#1e293b',
          '#67e8f9',
          '#06b6d4',
          'verifyEvoucherAndCardholder',
          openedRec.id,
          13,
          false
        );
        drawPcButton(
          ctx,
          bodyX + 266,
          actY + 58,
          260,
          30,
          alreadyProcessing ? '✓ PROCESSING PAYOUT' : '💷 PROCESS EVOUCHER',
          alreadyProcessing ? '#065f46' : '#10b981',
          alreadyProcessing ? '#6ee7b7' : '#021a11',
          alreadyProcessing ? '#34d399' : '#6ee7b7',
          'processMemberEvoucher',
          openedRec.id,
          14,
          alreadyProcessing
        );
      } else {
        ctx.fillStyle = '#111b2e';
        ctx.fillRect(bodyX, actY, bodyW, 96);
        ctx.strokeStyle = topFlow.paymentProcessed ? '#10b981' : (topFlow.addPaymentClicked ? '#38bdf8' : '#f59e0b');
        ctx.strokeRect(bodyX, actY, bodyW, 96);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 16px monospace';
        const payHeadline = topFlow.paymentProcessed
          ? `CARD TOP-UP CREDITED: +£100.00 • BALANCE: £${Number(openedRec.balancePounds || 0).toFixed(2)}`
          : (topFlow.customerPinEntered
              ? 'CHIP & PIN VERIFIED (£100.00) — CLICK PROCESS TO CREDIT ACCOUNT'
              : (topFlow.addPaymentClicked
                  ? 'AWAITING CUSTOMER: INSERT CARD & ENTER PIN ON DESK CHIP & PIN TERMINAL'
                  : `ACCOUNT FUNDING // DEPOSIT LIMIT: ${openedRec.depositLimit || 'None'}`));
        ctx.fillText(payHeadline, bodyX + 14, actY + 26);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '14px sans-serif';
        const paySub = topFlow.addPaymentClicked
          ? 'Amount: £100.00 via Reception Chip & PIN terminal (card digits not stored).'
          : 'Click ADD PAYMENT below to start a £100.00 Chip & PIN card deposit for this member.';
        ctx.fillText(paySub, bodyX + 14, actY + 50);

        drawPcButton(
          ctx,
          bodyX + 14,
          actY + 58,
          220,
          30,
          topFlow.addPaymentClicked ? '✓ ADD PAYMENT (£100.00)' : '💳 ADD PAYMENT (£100.00)',
          topFlow.addPaymentClicked ? '#1e293b' : '#0284c7',
          topFlow.addPaymentClicked ? '#67e8f9' : '#ffffff',
          '#38bdf8',
          'clickAddPaymentUnderMember',
          openedRec.id,
          14,
          false
        );

        const canProcess = Boolean(isTopUpActiveForThisMember && topFlow.customerPinEntered && !topFlow.paymentProcessed);
        drawPcButton(
          ctx,
          bodyX + 248,
          actY + 58,
          260,
          30,
          topFlow.paymentProcessed
            ? '✓ £100.00 CREDITED'
            : (canProcess ? '✅ PROCESS £100.00 PAYMENT' : '🔒 PROCESS (AWAITING PIN)'),
          topFlow.paymentProcessed ? '#065f46' : (canProcess ? '#10b981' : '#1b2232'),
          topFlow.paymentProcessed ? '#6ee7b7' : (canProcess ? '#021a11' : '#64748b'),
          topFlow.paymentProcessed ? '#34d399' : (canProcess ? '#6ee7b7' : '#283548'),
          'clickProcessCardTopUp',
          openedRec.id,
          14,
          !canProcess
        );
      }
    } else {
      const s = state.memberSearch;
      ctx.fillStyle = '#111b2e';
      ctx.fillRect(bodyX, bodyY, bodyW, 82);
      ctx.strokeStyle = '#06b6d4';
      ctx.strokeRect(bodyX, bodyY, bodyW, 82);

      const f1X = bodyX + 10;
      const f2X = bodyX + 236;
      const f3X = bodyX + 446;
      const fY = bodyY + 10;

      const searchInputs = [
        { x: f1X, w: 218, lbl: 'NAME / USERNAME', val: s.nameOrUser, key: 'nameOrUser' },
        { x: f2X, w: 202, lbl: 'MEMBER NUMBER', val: s.memberNumber, key: 'memberNumber' },
        { x: f3X, w: 186, lbl: 'DATE OF BIRTH', val: s.dob, key: 'dob' }
      ];
      searchInputs.forEach(inp => {
        ctx.fillStyle = '#070d19';
        ctx.fillRect(inp.x, fY, inp.w, 60);
        ctx.strokeStyle = inp.val ? '#10b981' : '#334155';
        ctx.strokeRect(inp.x, fY, inp.w, 60);
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(inp.lbl, inp.x + 8, fY + 18);
        ctx.fillStyle = inp.val ? '#6ee7b7' : '#64748b';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(inp.val || 'Any / Click to cycle', inp.x + 8, fY + 44);
        registerPcHitBox(inp.x, fY, inp.w, 60, 'cycleSearchField', inp.key);
      });

      drawPcButton(ctx, bodyX + 642, fY + 6, 118, 48, '🔍 FIND', '#10b981', '#021a11', '#6ee7b7', 'runMemberSearchFind', null, 15, false);
      drawPcButton(ctx, bodyX + 768, fY + 6, 110, 48, 'CLEAR', '#1e293b', '#f8fafc', '#475569', 'clearMemberSearch', null, 14, false);

      const listRows = getFilteredMembers();
      if (listRows.length === 0) {
        ctx.fillStyle = '#111b2e';
        ctx.fillRect(bodyX, bodyY + 92, bodyW, 110);
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('No matching members found for current search criteria.', bodyX + 18, bodyY + 132);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '15px sans-serif';
        ctx.fillText('Click CLEAR or adjust Name / Username, Member Number, or Date of Birth and click FIND.', bodyX + 18, bodyY + 164);
      } else {
        listRows.slice(0, 3).forEach((m, idx) => {
          const ry = bodyY + 92 + idx * 94;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
          ctx.fillRect(bodyX, ry, bodyW, 86);
          ctx.strokeStyle = m.photoRevealed ? '#10b981' : '#334155';
          ctx.lineWidth = 2;
          ctx.strokeRect(bodyX, ry, bodyW, 86);

          const tX = bodyX + 10;
          const tY = ry + 9;
          const tSize = 68;
          if (m.photoRevealed && m.profile) {
            drawPortraitOnCanvas(ctx, tX, tY, tSize, m.profile);
          } else {
            drawScrambledPortraitOnCanvas(ctx, tX, tY, tSize, m.id);
          }
          registerPcHitBox(tX, tY, tSize, tSize, 'toggleMemberListPortraitScramble', m.id);

          ctx.fillStyle = '#6ee7b7';
          ctx.font = 'bold 17px monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`${m.name} (${m.username}) [${m.memberNumber}]`, bodyX + 90, ry + 30);

          ctx.fillStyle = '#cbd5e1';
          ctx.font = '14px sans-serif';
          const statusTxt = m.evoucher
            ? `eVoucher: £${Number(m.evoucher.amountPounds || 200).toFixed(2)} (${m.evoucher.status})`
            : `Balance: £${Number(m.balancePounds || 0).toFixed(2)} • Limit: ${m.depositLimit || 'None'}`;
          ctx.fillText(`DOB: ${m.dob} • ${statusTxt}`, bodyX + 90, ry + 54);

          ctx.fillStyle = '#94a3b8';
          ctx.font = '13px monospace';
          ctx.fillText(`Opened: ${m.dateOpened || DATE_OPENED_STR} ${m.timeOpened || ''} via ${m.openedVia || 'Reception'}`, bodyX + 90, ry + 76);

          drawPcButton(
            ctx,
            bodyX + bodyW - 278,
            ry + 22,
            122,
            42,
            m.photoRevealed ? '🔒 SCRAMBLE' : '🔓 UNSCRAMBLE',
            '#1e293b',
            m.photoRevealed ? '#fde68a' : '#67e8f9',
            m.photoRevealed ? '#f59e0b' : '#06b6d4',
            'toggleMemberListPortraitScramble',
            m.id,
            13,
            false
          );
          drawPcButton(
            ctx,
            bodyX + bodyW - 148,
            ry + 22,
            136,
            42,
            'OPEN PROFILE',
            '#0284c7',
            '#ffffff',
            '#38bdf8',
            'openMemberProfile',
            m.id,
            14,
            false
          );
        });
      }
    }
  } else if (tab === 'ex2' || tab === 'ex3' || tab === 'ex4') {
    const names = { ex2: 'Example 2', ex3: 'Example 3', ex4: 'Example 4' };
    ctx.fillStyle = '#111b2e';
    ctx.fillRect(bodyX, bodyY, bodyW, 130);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(bodyX, bodyY, bodyW, 130);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`PENUMBRA OS // ${names[tab].toUpperCase()}`, bodyX + 20, bodyY + 50);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px sans-serif';
    ctx.fillText('Independent module tab ready for custom tools.', bodyX + 20, bodyY + 88);
  } else {
    state.auditLogs.slice(0, 5).forEach((item, idx) => {
      const ry = bodyY + idx * 74;
      const isPayAction = item.kind === 'Payment Action';
      ctx.fillStyle = isPayAction ? 'rgba(6, 78, 59, 0.35)' : '#0f172a';
      ctx.fillRect(bodyX, ry, bodyW, 66);
      ctx.strokeStyle = isPayAction ? '#10b981' : (item.level === 'red' ? '#ef4444' : (item.level === 'amber' ? '#f59e0b' : '#38bdf8'));
      ctx.lineWidth = 2;
      ctx.strokeRect(bodyX, ry, bodyW, 66);

      ctx.fillStyle = isPayAction ? '#6ee7b7' : '#38bdf8';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`[${item.time}] [${item.kind || 'Staff Notification'}] [${item.tag}]`, bodyX + 12, ry + 23);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '14px sans-serif';
      drawWrappedCanvasText(ctx, item.msg, bodyX + 12, ry + 46, bodyW - 24, 18, 1);
    });
  }

  ctx.fillStyle = '#050a14';
  ctx.fillRect(0, h - 48, w, 48);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, h - 48); ctx.lineTo(w, h - 48); ctx.stroke();

  drawPcButton(ctx, 14, h - 41, 150, 34, '⏻ STEP BACK', '#7f1d1d', '#fef2f2', '#f87171', 'exitPc', null, 16);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Drag / Look Pad / [A][D] to glance left at Customer & back to Monitor', w / 2 + 25, h - 18);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 19px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(nowTime(), w - 18, h - 17);

  recPcTexture.needsUpdate = true;
}

function handle3dPcMonitorTap(hit) {
  if (!hit || !hit.uv) return;
  const px = hit.uv.x * recPcCanvas.width;
  const py = (1 - hit.uv.y) * recPcCanvas.height;
  executePcActionAtCoords(px, py);
}

function executePcActionAtCoords(px, py) {
  for (let i = pcHitBoxes.length - 1; i >= 0; i--) {
    const box = pcHitBoxes[i];
    if (px >= box.x && px <= box.x + box.w && py >= box.y && py <= box.y + box.h) {
      const act = box.action;
      const pay = box.payload;

      if (act === 'exitPc') {
        exitPcView();
        return;
      }
      if (act === 'switchTab') {
        sfxClick();
        state.pcActiveTab = pay;
        state.staffCheckModalStep = 'intro';
        if (pay === 'newreg') {
          promptMemberRegDetailsDialogueIfNeeded();
        }
        drawReceptionPcScreen();
        return;
      }
      if (act === 'cycleSearchField') {
        sfxClick();
        const candidates = state.registeredMembers.map(m =>
          pay === 'nameOrUser' ? m.name : (pay === 'memberNumber' ? m.memberNumber : m.dob)
        );
        const curVal = state.memberSearch[pay] || '';
        const idx = candidates.indexOf(curVal);
        state.memberSearch[pay] = (idx + 1 < candidates.length) ? candidates[idx + 1] : '';
        drawReceptionPcScreen();
        return;
      }
      if (act === 'runMemberSearchFind') {
        runMemberSearchFind();
        return;
      }
      if (act === 'clearMemberSearch') {
        clearMemberSearch();
        return;
      }
      if (act === 'openMemberProfile') {
        openMemberProfile(pay);
        return;
      }
      if (act === 'closeMemberProfile') {
        sfxClick();
        state.openedMemberId = null;
        drawReceptionPcScreen();
        return;
      }
      if (act === 'switchMemberSubTab') {
        sfxClick();
        state.memberProfileTab = pay;
        if (state.evoucherFlow.memberId === state.openedMemberId) {
          state.evoucherFlow.profileSubTab = pay;
        }
        drawReceptionPcScreen();
        return;
      }
      if (act === 'toggleMemberListPortraitScramble') {
        toggleMemberListPortraitScramble(pay);
        return;
      }
      if (act === 'toggleOpenedProfilePortraitScramble') {
        toggleOpenedProfilePortraitScramble(pay);
        return;
      }
      if (act === 'clickAddPaymentUnderMember') {
        clickAddPaymentUnderMember(pay);
        return;
      }
      if (act === 'clickProcessCardTopUp') {
        clickProcessCardTopUp(pay);
        return;
      }
      if (act === 'verifyEvoucherAndCardholder') {
        verifyEvoucherAndCardholder(pay);
        return;
      }
      if (act === 'processMemberEvoucher') {
        processMemberEvoucher(pay);
        return;
      }
      if (act === 'guestTakePhoto') {
        clickGuestTakePhoto();
        return;
      }
      if (act === 'guestPrintPin') {
        clickGuestPrintPin();
        return;
      }
      if (act === 'taskMatch') {
        resolveTaskVisualMatch(pay);
        return;
      }
      if (act === 'taskInvestigate') {
        startTaskInvestigate(pay);
        return;
      }
      if (act === 'completeRoutineHold') {
        completeStaffRoutineHold(pay.taskId, pay.hadPhotoId);
        return;
      }
      if (act === 'setExDuration') {
        setExclusionDurationChoice(pay);
        return;
      }
      if (act === 'hitSelfExclude') {
        hitSelfExcludeButton();
        return;
      }
      if (act === 'agreeExTerms') {
        if (state.selfExcludeFlow.coolingOffApplied || state.selfExcludeFlow.customerAnswer === null || state.selfExcludeFlow.deciding || state.selfExcludeFlow.customerAnswer !== Boolean(pay)) {
          sfxBlocked();
          return;
        }
        customerAgreeTerms(pay);
        return;
      }
      if (act === 'toggleScrambleExcludedPhoto') {
        toggleScrambleExcludedPhoto(pay);
        return;
      }
      if (act === 'regPhoto') {
        takeMemberRegPhoto();
        return;
      }
      if (act === 'regShowTerms') {
        showMemberRegTerms();
        return;
      }
      if (act === 'regTermsDecision') {
        if (state.memberRegFlow.customerAnswer === null || state.memberRegFlow.deciding || state.memberRegFlow.customerAnswer !== Boolean(pay)) {
          sfxBlocked();
          return;
        }
        respondMemberTermsDecision(pay);
        return;
      }
    }
  }
}

scene.add(new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.95));
const sunLight = new THREE.DirectionalLight(0xfffbeb, 0.85);
sunLight.position.set(18, 34, 24);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -45;
sunLight.shadow.camera.right = 45;
sunLight.shadow.camera.top = 45;
sunLight.shadow.camera.bottom = -45;
scene.add(sunLight);

const interiorWarm = new THREE.PointLight(0xfbbf24, 1.8, 28);
interiorWarm.position.set(0, 6.5, -8);
scene.add(interiorWarm);

const interiorCool = new THREE.PointLight(0x38bdf8, 1.8, 34);
interiorCool.position.set(0, 6.5, -22);
scene.add(interiorCool);

const parkLight = new THREE.PointLight(0xa7f3d0, 1.3, 38);
parkLight.position.set(0, 6.5, 22);
scene.add(parkLight);

const interactiveMeshes = [];
function registerInteractable(mesh, userData) {
  mesh.userData = userData;
  interactiveMeshes.push(mesh);
}

const REEL_SYMBOLS = ['🍒', '🍋', '🔔', 'BAR', '7️⃣', '💎'];
const slotCabinets = [];

function drawSlotCabinetCanvas(cab) {
  const ctx = cab.ctx;
  const w = 512, h = 512;
  const occ = state.slotOccupants[cab.slotNumber];
  const unlocked = Boolean(occ && occ.unlockedByPin && occ.pinVerifiedAtMachine);

  ctx.fillStyle = '#070b16';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = unlocked ? cab.accentHex : '#ef4444';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = unlocked ? cab.accentHex : '#dc2626';
  ctx.fillRect(22, 22, w - 44, 64);
  ctx.fillStyle = unlocked ? '#050811' : '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cab.headerTitle, w / 2, 63);

  const reelW = 136;
  const reelH = 228;
  const reelY = 112;
  const startX = 36;
  const gap = 16;

  for (let i = 0; i < 3; i++) {
    const rx = startX + i * (reelW + gap);
    const grad = ctx.createLinearGradient(0, reelY, 0, reelY + reelH);
    grad.addColorStop(0, unlocked ? '#cbd5e1' : '#1e293b');
    grad.addColorStop(0.5, unlocked ? '#ffffff' : '#0f172a');
    grad.addColorStop(1, unlocked ? '#94a3b8' : '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(rx, reelY, reelW, reelH);

    ctx.strokeStyle = unlocked ? '#1e293b' : '#475569';
    ctx.lineWidth = 5;
    ctx.strokeRect(rx, reelY, reelW, reelH);

    if (unlocked) {
      const symIdx = cab.reelIndices[i];
      ctx.font = 'bold 64px sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(REEL_SYMBOLS[symIdx], rx + reelW / 2, reelY + reelH / 2);
      ctx.textBaseline = 'alphabetic';
    } else {
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 54px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🔒', rx + reelW / 2, reelY + reelH / 2 - 14);
      ctx.font = 'bold 18px monospace';
      ctx.fillText('PIN LOCK', rx + reelW / 2, reelY + reelH / 2 + 42);
      ctx.textBaseline = 'alphabetic';
    }
  }

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(26, 356, w - 52, 66);
  ctx.textAlign = 'center';

  if (unlocked && occ) {
    const chTag = occ.sourceChannel || 'KIOSK';
    const seatedLabel = getProfileDisplayLabel(occ.seatedProfile, occ.isGuest && !occ.mismatch).toUpperCase();
    ctx.fillStyle = !occ.faceCheckResolved ? '#fde68a' : '#6ee7b7';
    ctx.font = 'bold 19px monospace';
    ctx.fillText(`${chTag} • ${seatedLabel}`, w / 2, 397);

    ctx.fillStyle = !occ.faceCheckResolved ? '#f59e0b' : '#0284c7';
    ctx.fillRect(60, 434, w - 120, 52);
    ctx.fillStyle = !occ.faceCheckResolved ? '#1c1002' : '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(!occ.faceCheckResolved ? '⚠️ CHECK IN PENUMBRA TASKS' : 'IN PLAY • CHECKED', w / 2, 468);
  } else {
    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('LOCKED • NO CHECK-IN / PIN ENTRY', w / 2, 397);

    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(60, 434, w - 120, 52);
    ctx.fillStyle = '#fef2f2';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('LOCKED UNTIL PIN ENTRY', w / 2, 468);
  }

  cab.texture.needsUpdate = true;
}

function createSlotCabinet3D({ x, z, rotationY = 0, bodyHex, accentHex, headerTitle, venueType, slotNumber }) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rotationY;

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.35, metalness: 0.3 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.85, 3.35, 1.3), bodyMat);
  body.position.y = 1.675;
  body.castShadow = true;
  grp.add(body);

  const numSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.56, 0.14),
    new THREE.MeshBasicMaterial({ map: makeMachineNumberTexture(String(slotNumber), accentHex) })
  );
  numSign.position.set(0, 3.82, 0.25);
  grp.add(numSign);

  const beaconMat = new THREE.MeshBasicMaterial({ color: accentHex });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.22, 14), beaconMat);
  beacon.position.set(0, 3.45, -0.18);
  grp.add(beacon);

  const scrCanvas = document.createElement('canvas');
  scrCanvas.width = 512;
  scrCanvas.height = 512;
  const ctx = scrCanvas.getContext('2d');
  const texture = new THREE.CanvasTexture(scrCanvas);
  texture.needsUpdate = true;

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.52, 1.56),
    new THREE.MeshBasicMaterial({ map: texture })
  );
  screenMesh.position.set(0, 2.25, 0.665);
  grp.add(screenMesh);

  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 0.18, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 })
  );
  deck.position.set(0, 1.24, 0.82);
  grp.add(deck);

  const cableMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.65, metalness: 0.2 });

  const matBorder = new THREE.Mesh(
    new THREE.BoxGeometry(1.81, 0.045, 1.51),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 })
  );
  matBorder.position.set(0, 0.018, 1.55);
  grp.add(matBorder);

  const weightedMat = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.04, 1.45),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.15 })
  );
  weightedMat.position.set(0, 0.02, 1.55);
  weightedMat.receiveShadow = true;
  grp.add(weightedMat);

  const matCableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.45, 0.04, 1.05),
    new THREE.Vector3(0.52, 0.05, 0.78),
    new THREE.Vector3(0.48, 0.14, 0.58)
  ]);
  const matCable = new THREE.Mesh(new THREE.TubeGeometry(matCableCurve, 12, 0.024, 8, false), cableMat);
  grp.add(matCable);

  const chairGrp = new THREE.Group();
  chairGrp.position.set(0, 0.04, 1.58);
  const chairSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.12, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
  );
  chairSeat.position.y = 0.62;
  chairSeat.castShadow = true;
  const chairBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.68, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
  );
  chairBack.position.set(0, 1.0, 0.3);
  chairGrp.add(chairSeat, chairBack);
  [[-0.3, -0.28], [0.3, -0.28], [-0.3, 0.28], [0.3, 0.28]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.58, 10), cableMat);
    leg.position.set(lx, 0.29, lz);
    chairGrp.add(leg);
  });
  grp.add(chairGrp);

  const scannerPod = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.34, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.5 })
  );
  scannerPod.position.set(1.06, 1.68, 0.48);
  grp.add(scannerPod);

  const scannerWindow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.16, 0.16),
    new THREE.MeshBasicMaterial({ color: 0x00ffff })
  );
  scannerWindow.position.set(1.06, 1.68, 0.595);
  grp.add(scannerWindow);

  const scannerCableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.06, 1.51, 0.46),
    new THREE.Vector3(1.16, 1.26, 0.32),
    new THREE.Vector3(0.96, 1.18, 0.18)
  ]);
  const scannerCable = new THREE.Mesh(new THREE.TubeGeometry(scannerCableCurve, 14, 0.022, 8, false), cableMat);
  grp.add(scannerCable);

  scene.add(grp);

  const cab = {
    grp,
    screenMesh,
    beaconMat,
    ctx,
    texture,
    accentHex,
    headerTitle,
    venueType,
    slotNumber,
    reelIndices: [0, 2, 4]
  };

  drawSlotCabinetCanvas(cab);
  slotCabinets.push(cab);

  registerInteractable(screenMesh, { interactType: 'slotInspect', slotNumber });
  registerInteractable(body, { interactType: 'slotInspect', slotNumber });
  registerInteractable(numSign, { interactType: 'slotInspect', slotNumber });

  return cab;
}

function refreshAll3DSlotCabinets() {
  slotCabinets.forEach(cab => drawSlotCabinetCanvas(cab));
}

const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x263042, roughness: 0.8 });
const parkGrassMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.9 });
const parkPathMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });

const frontSidewalk = new THREE.Mesh(new THREE.PlaneGeometry(76, 8), sidewalkMat);
frontSidewalk.rotation.x = -Math.PI / 2;
frontSidewalk.position.set(0, 0, 4);
frontSidewalk.receiveShadow = true;
scene.add(frontSidewalk);

const parkLawn = new THREE.Mesh(new THREE.PlaneGeometry(76, 26), parkGrassMat);
parkLawn.rotation.x = -Math.PI / 2;
parkLawn.position.set(0, -0.01, 21);
parkLawn.receiveShadow = true;
scene.add(parkLawn);

const parkWalkway = new THREE.Mesh(new THREE.PlaneGeometry(54, 2.6), parkPathMat);
parkWalkway.rotation.x = -Math.PI / 2;
parkWalkway.position.set(0, 0.01, 14);
parkWalkway.receiveShadow = true;
scene.add(parkWalkway);

function createParkTree(x, z, scale = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.4, 2.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 })
  );
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  tree.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 });
  const crown1 = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.6, 12), foliageMat);
  crown1.position.y = 3.1;
  crown1.castShadow = true;
  const crown2 = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.1, 12), foliageMat);
  crown2.position.y = 4.4;
  crown2.castShadow = true;
  tree.add(crown1, crown2);

  scene.add(tree);
}

function createParkBench(x, z, rotY = 0) {
  const bench = new THREE.Group();
  bench.position.set(x, 0, z);
  bench.rotation.y = rotY;

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.62), woodMat);
  seat.position.y = 0.52;
  seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.58, 0.12), woodMat);
  back.position.set(0, 0.88, -0.25);
  back.rotation.x = -0.14;
  back.castShadow = true;

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.56), legMat);
  legL.position.set(-0.85, 0.26, 0);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.56), legMat);
  legR.position.set(0.85, 0.26, 0);

  bench.add(seat, back, legL, legR);
  scene.add(bench);
}

[
  [-22, 18, 1.15],
  [-12, 24, 0.95],
  [-4, 19, 1.2],
  [6, 23, 1.05],
  [15, 18, 1.15],
  [24, 24, 1.0]
].forEach(([tx, tz, sc]) => createParkTree(tx, tz, sc));

[
  [-9, 16.2, 0],
  [9, 16.2, 0],
  [0, 22.5, Math.PI]
].forEach(([bx, bz, ry]) => createParkBench(bx, bz, ry));

const carpet = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 30), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.72 }));
carpet.rotation.x = -Math.PI / 2;
carpet.position.set(0, 0.02, -15);
carpet.receiveShadow = true;
scene.add(carpet);

const venueFloor = new THREE.Mesh(new THREE.PlaneGeometry(34, 30), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
venueFloor.rotation.x = -Math.PI / 2;
venueFloor.position.set(0, 0.01, -15);
venueFloor.receiveShadow = true;
scene.add(venueFloor);

const facadeMat = new THREE.MeshStandardMaterial({ color: 0x172033, roughness: 0.4, metalness: 0.3 });
const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.8 });

const fWallL = new THREE.Mesh(new THREE.BoxGeometry(14, 9, 0.8), facadeMat);
fWallL.position.set(-10, 4.5, 0);
fWallL.castShadow = true;
scene.add(fWallL);

const fWallR = new THREE.Mesh(new THREE.BoxGeometry(14, 9, 0.8), facadeMat);
fWallR.position.set(10, 4.5, 0);
fWallR.castShadow = true;
scene.add(fWallR);

const headerBeam = new THREE.Mesh(new THREE.BoxGeometry(34, 3.6, 1.1), facadeMat);
headerBeam.position.set(0, 7.2, 0);
scene.add(headerBeam);

const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.8, 9, 30), facadeMat);
wallL.position.set(-17, 4.5, -15);
scene.add(wallL);

const wallR = new THREE.Mesh(new THREE.BoxGeometry(0.8, 9, 30), facadeMat);
wallR.position.set(17, 4.5, -15);
scene.add(wallR);

const wallB = new THREE.Mesh(new THREE.BoxGeometry(34, 9, 0.8), facadeMat);
wallB.position.set(0, 4.5, -30);
scene.add(wallB);

const ceiling = new THREE.Mesh(new THREE.BoxGeometry(34, 0.6, 30), new THREE.MeshStandardMaterial({ color: 0x0b1120 }));
ceiling.position.set(0, 9.2, -15);
scene.add(ceiling);

const mainSign = new THREE.Mesh(
  new THREE.BoxGeometry(19.5, 2.5, 0.3),
  new THREE.MeshBasicMaterial({
    map: makeBannerTexture('PIN-PROTECTED SLOTS™', 'KIOSK • MOBILE • RECEPTION DESK • PENUMBRA OS', '#090d16', '#f59e0b', '#fde68a', '#38bdf8')
  })
);
mainSign.position.set(0, 7.3, 0.65);
scene.add(mainSign);

[-3.2, 3.2].forEach(x => {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.6, 16), goldMat);
  p.position.set(x, 2.8, 0.35);
  scene.add(p);
});

const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.32, roughness: 0.1 });
const doorLeft = new THREE.Mesh(new THREE.BoxGeometry(2.9, 5.2, 0.12), glassMat);
doorLeft.position.set(-1.45, 2.6, 0);
scene.add(doorLeft);

const doorRight = new THREE.Mesh(new THREE.BoxGeometry(2.9, 5.2, 0.12), glassMat);
doorRight.position.set(1.45, 2.6, 0);
scene.add(doorRight);

const REC_X = 7.2;
const REC_Z = -9.2;
const STAFF_HOME_X = REC_X + 1.55;
const STAFF_HOME_Z = REC_Z - 1.1;

const deskGroup = new THREE.Group();
deskGroup.position.set(REC_X, 0, REC_Z);
deskGroup.rotation.y = -Math.PI / 2;

const recDesk = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.25, 1.75), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
recDesk.position.set(0, 0.625, 0);
recDesk.castShadow = true;
deskGroup.add(recDesk);

const recTop = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.14, 1.95), goldMat);
recTop.position.set(0, 1.3, 0);
registerInteractable(recTop, { interactType: 'receptionDesk' });
registerInteractable(recDesk, { interactType: 'receptionDesk' });
deskGroup.add(recTop);

const pcGroup = new THREE.Group();
pcGroup.position.set(-1.48, 1.37, 0.08);
pcGroup.rotation.y = Math.PI - 0.52;

const pcStandBase = new THREE.Mesh(
  new THREE.BoxGeometry(0.52, 0.05, 0.36),
  new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 })
);
pcStandBase.position.set(0, 0.025, -0.14);
pcGroup.add(pcStandBase);

const pcStandNeck = new THREE.Mesh(
  new THREE.BoxGeometry(0.14, 0.56, 0.1),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.35 })
);
pcStandNeck.position.set(0, 0.3, -0.18);
pcGroup.add(pcStandNeck);

const pcBezel = new THREE.Mesh(
  new THREE.BoxGeometry(1.88, 1.24, 0.12),
  new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.4 })
);
pcBezel.position.set(0, 0.92, -0.09);
pcGroup.add(pcBezel);

drawReceptionPcScreen();
const pcScreen = new THREE.Mesh(
  new THREE.PlaneGeometry(1.76, 1.12),
  new THREE.MeshBasicMaterial({ map: recPcTexture })
);
pcScreen.position.set(0, 0.92, -0.025);
pcGroup.add(pcScreen);

const pcTopCamGroup = new THREE.Group();
pcTopCamGroup.position.set(0, 1.62, -0.09);
const camHousing = new THREE.Mesh(
  new THREE.BoxGeometry(0.32, 0.16, 0.18),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 })
);
const camLens = new THREE.Mesh(
  new THREE.CylinderGeometry(0.055, 0.055, 0.06, 14),
  new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0284c7, emissiveIntensity: 0.6 })
);
camLens.rotation.x = Math.PI / 2;
camLens.position.set(0, 0, -0.1);
pcTopCamGroup.add(camHousing, camLens);
pcGroup.add(pcTopCamGroup);

deskGroup.add(pcGroup);

registerInteractable(pcScreen, { interactType: 'pcDesktop' });
registerInteractable(pcBezel, { interactType: 'pcDesktop' });

const deskIdCardMesh = new THREE.Mesh(
  new THREE.BoxGeometry(0.34, 0.014, 0.22),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
);
deskIdCardMesh.position.set(0.76, 1.377, 0.42);
deskIdCardMesh.visible = false;
deskGroup.add(deskIdCardMesh);

const chipPinCanvas = document.createElement('canvas');
chipPinCanvas.width = 256;
chipPinCanvas.height = 192;
const chipPinCtx = chipPinCanvas.getContext('2d');
const chipPinTexture = new THREE.CanvasTexture(chipPinCanvas);
chipPinTexture.needsUpdate = true;

function refreshChipPinScreen() {
  const ctx = chipPinCtx;
  const w = chipPinCanvas.width;
  const h = chipPinCanvas.height;
  const st = state.chipPinState || { stage: 'idle', amountPounds: 100 };

  ctx.fillStyle = '#071022';
  ctx.fillRect(0, 0, w, h);

  const borderCol = st.stage === 'approved'
    ? '#10b981'
    : (st.stage === 'pinEntered' ? '#38bdf8' : (st.stage === 'awaitingCustomer' ? '#f59e0b' : '#334155'));
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(14, 14, w - 28, 36);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CHIP & PIN TERMINAL', w / 2, 38);

  if (st.stage === 'awaitingCustomer') {
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('£100.00', w / 2, 84);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('INSERT CARD &', w / 2, 120);
    ctx.fillText('ENTER PIN [****]', w / 2, 146);
  } else if (st.stage === 'pinEntered') {
    ctx.fillStyle = '#67e8f9';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('PIN: **** OK', w / 2, 84);
    ctx.fillStyle = '#6ee7b7';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('CLICK PROCESS ON PC', w / 2, 126);
  } else if (st.stage === 'approved') {
    ctx.fillStyle = '#10b981';
    ctx.fillRect(22, 62, w - 44, 96);
    ctx.fillStyle = '#021a11';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('APPROVED £100.00', w / 2, 104);
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('REMOVE BANK CARD', w / 2, 134);
  } else {
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('READY', w / 2, 98);
    ctx.fillStyle = '#64748b';
    ctx.font = '14px sans-serif';
    ctx.fillText('No card data stored', w / 2, 132);
  }

  chipPinTexture.needsUpdate = true;
}

const chipPinGroup = new THREE.Group();
chipPinGroup.position.set(0.32, 1.37, 0.44);
chipPinGroup.rotation.y = 0.25;

const cpBase = new THREE.Mesh(
  new THREE.BoxGeometry(0.46, 0.14, 0.56),
  new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.45 })
);
cpBase.position.y = 0.07;
cpBase.castShadow = true;
chipPinGroup.add(cpBase);

const cpScreenBezel = new THREE.Mesh(
  new THREE.BoxGeometry(0.42, 0.28, 0.08),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3 })
);
cpScreenBezel.position.set(0, 0.24, -0.14);
cpScreenBezel.rotation.x = -0.35;
chipPinGroup.add(cpScreenBezel);

refreshChipPinScreen();
const cpScreenMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.36, 0.22),
  new THREE.MeshBasicMaterial({ map: chipPinTexture })
);
cpScreenMesh.position.set(0, 0.245, -0.095);
cpScreenMesh.rotation.x = -0.35;
chipPinGroup.add(cpScreenMesh);

const cpKeypad = new THREE.Mesh(
  new THREE.BoxGeometry(0.36, 0.04, 0.24),
  new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
);
cpKeypad.position.set(0, 0.15, 0.11);
chipPinGroup.add(cpKeypad);

const cpCardSlot = new THREE.Mesh(
  new THREE.BoxGeometry(0.24, 0.03, 0.06),
  new THREE.MeshBasicMaterial({ color: 0x06b6d4 })
);
cpCardSlot.position.set(0, 0.06, 0.28);
chipPinGroup.add(cpCardSlot);

registerInteractable(cpBase, { interactType: 'chipPinTerminal' });
registerInteractable(cpScreenMesh, { interactType: 'chipPinTerminal' });
deskGroup.add(chipPinGroup);

const deskPrinterGroup = new THREE.Group();
deskPrinterGroup.position.set(1.22, 1.37, 0.42);
deskPrinterGroup.rotation.y = 0;

const printerBody = new THREE.Mesh(
  new THREE.BoxGeometry(0.66, 0.24, 0.54),
  new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.25 })
);
printerBody.position.y = 0.12;
printerBody.castShadow = true;
deskPrinterGroup.add(printerBody);

const printerTray = new THREE.Mesh(
  new THREE.BoxGeometry(0.56, 0.04, 0.24),
  new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
);
printerTray.position.set(0, 0.25, 0.24);
deskPrinterGroup.add(printerTray);

const printedSlipMesh = new THREE.Mesh(
  new THREE.BoxGeometry(0.24, 0.015, 0.34),
  new THREE.MeshBasicMaterial({ color: 0xfef08a })
);
printedSlipMesh.position.set(0, 0.275, 0.28);
printedSlipMesh.visible = false;
registerInteractable(printedSlipMesh, { interactType: 'collectDeskSlip' });
deskPrinterGroup.add(printedSlipMesh);

deskGroup.add(deskPrinterGroup);
scene.add(deskGroup);

[-6.2, -4.2].forEach(kx => {
  const stand = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.95, 0.85), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
  stand.position.set(kx, 1.475, -11.5);
  stand.castShadow = true;
  scene.add(stand);

  const kCanvas = document.createElement('canvas');
  kCanvas.width = 512;
  kCanvas.height = 512;
  const kCtx = kCanvas.getContext('2d');
  drawKioskScreenToCanvas(kCtx, 512, 512, null);
  const kTex = new THREE.CanvasTexture(kCanvas);
  kTex.needsUpdate = true;

  const scr = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 1.56),
    new THREE.MeshBasicMaterial({ map: kTex })
  );
  scr.position.set(kx, 2.02, -11.5 + 0.435);
  scene.add(scr);
  kioskScreens.push({ canvas: kCanvas, ctx: kCtx, texture: kTex });
});

SLOT_COORDS.forEach(s => {
  createSlotCabinet3D({
    x: s.x,
    z: s.z,
    rotationY: 0,
    bodyHex: 0x1e1b4b,
    accentHex: s.id === 2 ? '#f59e0b' : '#10b981',
    headerTitle: `PIN-PROTECTED #0${s.id}`,
    venueType: 'pinVenue',
    slotNumber: s.id
  });
});

const COFFEE_X = 11.8;
const COFFEE_Z = -13.5;

function makeCoffeeButtonTexture(label, accentHex = '#f59e0b', active = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = active ? '#10b981' : '#0f172a';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = active ? '#6ee7b7' : accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);
  ctx.fillStyle = active ? '#021a11' : '#f8fafc';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, c.width / 2, c.height / 2 + 2);
  ctx.textBaseline = 'alphabetic';
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const coffeeMachineGroup = new THREE.Group();
coffeeMachineGroup.position.set(COFFEE_X, 0, COFFEE_Z);
coffeeMachineGroup.rotation.y = -Math.PI / 2.6;
coffeeMachineGroup.scale.setScalar(1.32);

const cmBase = new THREE.Mesh(
  new THREE.BoxGeometry(1.75, 1.05, 1.45),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.4 })
);
cmBase.position.y = 0.525;
cmBase.castShadow = true;
coffeeMachineGroup.add(cmBase);

const cmBody = new THREE.Mesh(
  new THREE.BoxGeometry(1.56, 1.56, 1.15),
  new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.65 })
);
cmBody.position.set(0, 1.82, 0);
cmBody.castShadow = true;
coffeeMachineGroup.add(cmBody);

const trayLedge = new THREE.Mesh(
  new THREE.BoxGeometry(1.12, 0.14, 0.56),
  new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.6 })
);
trayLedge.position.set(0, 1.06, 0.62);
coffeeMachineGroup.add(trayLedge);

const nozzleTip = new THREE.Mesh(
  new THREE.CylinderGeometry(0.06, 0.08, 0.16, 12),
  new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.2 })
);
nozzleTip.position.set(0, 1.54, 0.62);
coffeeMachineGroup.add(nozzleTip);

const pourStreamMat = new THREE.MeshBasicMaterial({
  color: 0xd97706,
  transparent: true,
  opacity: 0.9
});
const pourStreamMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(0.028, 0.028, 0.34, 10),
  pourStreamMat
);
pourStreamMesh.position.set(0, 1.32, 0.62);
pourStreamMesh.visible = false;
coffeeMachineGroup.add(pourStreamMesh);

const cmStatusLed = new THREE.Mesh(
  new THREE.SphereGeometry(0.095, 14, 14),
  new THREE.MeshBasicMaterial({ color: 0x10b981 })
);
cmStatusLed.position.set(0, 2.54, 0.59);
coffeeMachineGroup.add(cmStatusLed);

const machineDrinkButtons = [];
COFFEE_MENU.forEach((opt, idx) => {
  const col = idx % 2;
  const row = Math.floor(idx / 2);
  const bx = (col === 0 ? -0.44 : 0.44);
  const by = 2.30 - row * 0.25;

  const btnMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.19),
    new THREE.MeshBasicMaterial({ map: makeCoffeeButtonTexture(opt.shortBtn, '#f59e0b', false) })
  );
  btnMesh.position.set(bx, by, 0.585);
  registerInteractable(btnMesh, { interactType: 'coffeeDrinkBtn', drinkName: opt.name });
  coffeeMachineGroup.add(btnMesh);
  machineDrinkButtons.push({ drinkName: opt.name, shortBtn: opt.shortBtn, mesh: btnMesh });
});

function buildSteamingCup3D(liquidHex = 0xd97706) {
  const grp = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const liqMat = new THREE.MeshStandardMaterial({ color: liquidHex, roughness: 0.2 });

  const cupWall = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.32, 16), wallMat);
  cupWall.position.y = 0.16;
  const cupLiquid = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.142, 0.045, 16), liqMat);
  cupLiquid.position.y = 0.305;
  grp.add(cupWall, cupLiquid);

  const steamPuffs = [];
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.55
  });

  for (let i = 0; i < 5; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.055 + i * 0.008, 10, 10), steamMat.clone());
    puff.userData.phase = i * 0.22;
    puff.userData.baseX = (i - 2) * 0.035;
    puff.userData.baseZ = ((i % 2) - 0.5) * 0.04;
    grp.add(puff);
    steamPuffs.push(puff);
  }

  return { grp, cupLiquid, steamPuffs };
}

function animateSteamPuffs(steamPuffs, dt) {
  steamPuffs.forEach(p => {
    p.userData.phase = (p.userData.phase + dt * 0.65) % 1;
    const t = p.userData.phase;
    p.position.y = 0.36 + t * 0.72;
    p.position.x = p.userData.baseX + Math.sin(t * Math.PI * 2 + p.userData.baseX * 15) * 0.06;
    p.position.z = p.userData.baseZ + Math.cos(t * Math.PI * 2) * 0.04;
    const s = 0.65 + t * 0.9;
    p.scale.setScalar(s);
    p.material.opacity = (1 - t) * 0.52;
  });
}

const machineCup3D = buildSteamingCup3D(0xd97706);
machineCup3D.grp.position.set(0, 1.13, 0.62);
machineCup3D.grp.visible = false;
registerInteractable(machineCup3D.grp.children[0], { interactType: 'collectMachineCup' });
registerInteractable(machineCup3D.grp.children[1], { interactType: 'collectMachineCup' });
coffeeMachineGroup.add(machineCup3D.grp);

scene.add(coffeeMachineGroup);

const deskCup3D = buildSteamingCup3D(0xd97706);
deskCup3D.grp.position.set(-0.25, 1.37, 0.35);
deskCup3D.grp.visible = false;
registerInteractable(deskCup3D.grp.children[0], { interactType: 'receptionDesk' });
deskGroup.add(deskCup3D.grp);

/* ==========================================================================
   UPGRADED ARTICULATED CHARACTER RIGS (COLLAR, BROWS, ELBOWS, KNEES & IDLE BREATH)
   ========================================================================== */
const FORWARD_ARM_PITCH = 0.68;

function createCharacterMesh(profileOrJacket, hairHex = 0x1d4ed8) {
  const p = normalizePortraitSpec(profileOrJacket, hairHex);
  const grp = new THREE.Group();
  const jMat = new THREE.MeshStandardMaterial({ color: p.jacketHex, roughness: 0.42, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const pMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
  const sMat = new THREE.MeshStandardMaterial({ color: p.skinHex, roughness: 0.48 });
  const hMat = new THREE.MeshStandardMaterial({ color: p.hairHex, roughness: 0.58 });
  const eMat = new THREE.MeshBasicMaterial({ color: p.eyeHex });

  // Torso + collar trim + belt
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 1.38;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.92, 0.38), jMat);
  torso.castShadow = true;
  torsoGroup.add(torso);

  const collarBand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.40), trimMat);
  collarBand.position.set(0, 0.41, 0);
  torsoGroup.add(collarBand);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.40), shoeMat);
  belt.position.set(0, -0.41, 0);
  torsoGroup.add(belt);

  grp.add(torsoGroup);

  // Head + hair + brows + eyes + marks + optional cap
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.86, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.265, 20, 20), sMat);
  head.position.y = 0.26;
  head.castShadow = true;
  headPivot.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 20, 0, Math.PI * 2, 0, Math.PI * 0.58), hMat);
  hair.position.set(0, 0.30, 0.03);
  headPivot.add(hair);

  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, 0.025), hMat);
  browL.position.set(-0.085, 0.325, -0.252);
  const browR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, 0.025), hMat);
  browR.position.set(0.085, 0.325, -0.252);
  headPivot.add(browL, browR);

  const scleraL = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.062, 0.02), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  scleraL.position.set(-0.085, 0.27, -0.252);
  const scleraR = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.062, 0.02), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  scleraR.position.set(0.085, 0.27, -0.252);
  headPivot.add(scleraL, scleraR);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.052, 0.026), eMat);
  eyeL.position.set(-0.085, 0.27, -0.256);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.052, 0.026), eMat);
  eyeR.position.set(0.085, 0.27, -0.256);
  headPivot.add(eyeL, eyeR);

  const markGroup = new THREE.Group();
  const mMat = new THREE.MeshBasicMaterial({ color: p.markHex || 0x0ea5e9 });
  if (p.markType === 'freckles') {
    const d1 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 0.024), mMat);
    d1.position.set(-0.115, 0.20, -0.252);
    const d2 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 0.024), mMat);
    d2.position.set(-0.075, 0.185, -0.256);
    const d3 = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.024), mMat);
    d3.position.set(-0.10, 0.165, -0.252);
    markGroup.add(d1, d2, d3);
  } else if (p.markType === 'mole' || p.markType === 'spot') {
    const spot = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.026), mMat);
    spot.position.set(-0.095, 0.175, -0.254);
    markGroup.add(spot);
  } else if (p.markType === 'scar') {
    const scarLine = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.095, 0.025), mMat);
    scarLine.position.set(-0.135, 0.21, -0.246);
    scarLine.rotation.z = -0.25;
    markGroup.add(scarLine);
  }
  headPivot.add(markGroup);

  const capGroup = new THREE.Group();
  const capDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.285, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b })
  );
  capDome.position.set(0, 0.34, 0);
  const capBrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.04, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b })
  );
  capBrim.position.set(0, 0.32, -0.26);
  capGroup.add(capDome, capBrim);
  capGroup.visible = Boolean(p.hasCap);
  headPivot.add(capGroup);

  grp.add(headPivot);

  // Articulated legs with knee pivot + shoes
  function makeLeg(sideX) {
    const hipP = new THREE.Group();
    hipP.position.set(sideX, 0.92, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.26), pMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    hipP.add(thigh);

    const kneeP = new THREE.Group();
    kneeP.position.set(0, -0.42, 0);
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.24), pMat);
    shin.position.y = -0.21;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.34), shoeMat);
    shoe.position.set(0, -0.40, -0.04);
    kneeP.add(shin, shoe);
    hipP.add(kneeP);

    return { hipP, kneeP };
  }

  const leftLeg = makeLeg(-0.18);
  const rightLeg = makeLeg(0.18);
  grp.add(leftLeg.hipP, rightLeg.hipP);

  // Articulated arms with elbow pivot + hands
  function makeArm(sideX) {
    const shP = new THREE.Group();
    shP.position.set(sideX, 1.78, 0);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.36, 0.20), jMat);
    upper.position.y = -0.17;
    upper.castShadow = true;
    shP.add(upper);

    const elbowP = new THREE.Group();
    elbowP.position.set(0, -0.34, 0);
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.18), jMat);
    forearm.position.y = -0.17;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.13, 0.15), sMat);
    hand.position.y = -0.36;
    elbowP.add(forearm, hand);
    shP.add(elbowP);

    return { shP, elbowP };
  }

  const leftArm = makeArm(-0.46);
  const rightArm = makeArm(0.46);
  grp.add(leftArm.shP, rightArm.shP);

  const lLegP = leftLeg.hipP;
  const rLegP = rightLeg.hipP;
  const lArmP = leftArm.shP;
  const rArmP = rightArm.shP;

  const heldCup = buildSteamingCup3D(0xd97706);
  heldCup.grp.position.set(0, -0.36, -0.22);
  heldCup.grp.visible = false;
  rightArm.elbowP.add(heldCup.grp);

  const heldSlip = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.015, 0.3),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  heldSlip.position.set(0, -0.35, -0.24);
  heldSlip.visible = false;
  rightArm.elbowP.add(heldSlip);

  const heldPhone = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.025, 0.28),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  heldPhone.position.set(0, -0.36, -0.24);
  heldPhone.visible = false;
  rightArm.elbowP.add(heldPhone);

  return {
    grp,
    torsoGroup,
    torso,
    headPivot,
    hair,
    capGroup,
    lLegP,
    rLegP,
    lKneeP: leftLeg.kneeP,
    rKneeP: rightLeg.kneeP,
    lArmP,
    rArmP,
    lElbowP: leftArm.elbowP,
    rElbowP: rightArm.elbowP,
    heldCup,
    heldSlip,
    heldPhone,
    jMat
  };
}

// Staff member: Kalean Vex
const playerRig = createCharacterMesh({
  shortName: STAFF_NAME,
  skinHex: 0xfdba74,
  hairHex: 0x1d4ed8,
  eyeHex: 0x2563eb,
  markType: 'freckles',
  markHex: 0x9a3412,
  jacketHex: 0xf59e0b
}, 0x1d4ed8);
const player = playerRig.grp;
player.position.set(STAFF_HOME_X, 0, STAFF_HOME_Z);
player.rotation.y = Math.PI / 2;
scene.add(player);

function clearTimeoutsList() {
  while (spawnTimeouts.length > 0) {
    clearTimeout(spawnTimeouts.pop());
  }
}

function clearFloorCustomers() {
  state.floorCustomers.forEach(c => scene.remove(c.rig.grp));
  state.floorCustomers = [];
  state.slotReservations = { 1: null, 2: null, 3: null, 4: null };
  state.slotOccupants = { 1: null, 2: null, 3: null, 4: null };
  state.pendingSlotTasks = [];
  state.staffCheckModalStep = 'intro';
  state.inspectedCustomerId = null;
  state.activeDeskCustomerId = null;
  state.openedMemberId = null;
  state.memberProfileTab = 'home';
  state.memberSearch = { nameOrUser: '', memberNumber: '', dob: '', applied: false, matchedIds: null };
  state.selfExcludeFlow = createFreshSelfExcludeFlow();
  state.memberRegFlow = createFreshMemberRegFlow();
  state.memberTopUpFlow = createFreshMemberTopUpFlow();
  state.evoucherFlow = createFreshEvoucherFlow();
  state.selfExcludedCustomers = createInitialExcludedRecords();
  state.coolingOffCustomers = [];
  state.registeredMembers = createInitialRegisteredMembers();
  resetGuestCheckInScreen('Shift reset');
}

function releaseSlotForCustomer(custId, slotNumber) {
  if (state.slotReservations[slotNumber] === custId) {
    state.slotReservations[slotNumber] = null;
  }
  if (state.slotOccupants[slotNumber] && state.slotOccupants[slotNumber].customerId === custId) {
    state.slotOccupants[slotNumber] = null;
  }
}

function getUnreservedSlotNumber() {
  const free = [1, 2, 3, 4].filter(n => !state.slotOccupants[n] && !state.slotReservations[n]);
  if (free.length > 0) return free[0];
  return null;
}

function pickNextDeskRequestCategory() {
  const categories = ['Member Registration', 'Member Check-In & Top-Up', 'Hot Drink', 'Self-Exclude', 'Guest Check-In'];
  const chosen = categories[state.deskCycleIndex % categories.length];
  state.deskCycleIndex++;
  return chosen;
}

function spawnCustomer(channel = null, forcedCategory = null, customSpec = null, opts = {}) {
  const targetSlot = opts.preferredSlot || getUnreservedSlotNumber();
  if (!targetSlot) return null;

  const seqNum = state.floorCustomerCounter;
  const channels = ['desk', 'kiosk', 'desk', 'mobile'];
  const chosenChannel = channel || channels[(seqNum - 1) % channels.length];
  const profileKeys = ['nadia', 'sam', 'rory', 'dave'];
  const chosenProfile = customSpec
    ? { ...customSpec }
    : { ...PERSON_PROFILES[profileKeys[(seqNum - 1) % profileKeys.length]] };

  const resolvedCategory = chosenChannel === 'desk'
    ? (forcedCategory || pickNextDeskRequestCategory())
    : forcedCategory;

  const pin = Math.floor(1000 + Math.random() * 9000).toString();
  const custId = 'cust_' + Date.now() + '_' + seqNum + '_' + Math.random().toString(36).slice(2, 5);
  state.floorCustomerCounter++;
  state.slotReservations[targetSlot] = custId;

  const rig = createCharacterMesh(chosenProfile, chosenProfile.hairHex);
  rig.grp.position.set(0, 0, 5.4);
  scene.add(rig.grp);

  const isMobile = chosenChannel === 'mobile';
  rig.heldPhone.visible = isMobile;
  if (isMobile) {
    rig.rArmP.rotation.x = FORWARD_ARM_PITCH;
    rig.rElbowP.rotation.x = -0.35;
  }

  const cust = {
    id: custId,
    name: chosenProfile.shortName,
    guestLabel: `Guest #${seqNum}`,
    channel: chosenChannel,
    accountType: (chosenChannel === 'mobile' || resolvedCategory === 'Member Check-In & Top-Up' || resolvedCategory === 'eVoucher Payout') ? 'member' : 'guest',
    memberRecordId: null,
    fundedTopUpAmount: 0,
    willPlayWinAndReturnEvoucher: false,
    returningWithEvoucher: false,
    queueJoinedAt: 0,
    pin,
    slotNumber: targetSlot,
    rig,
    stage: 'entering',
    atDeskFront: false,
    requestTriggered: false,
    postCoffeeAsked: false,
    postCoffeeFollowup: null,
    timer: 0,
    walkPhase: 0,
    profile: chosenProfile,
    seatedProfile: { ...chosenProfile },
    forcedCategory: resolvedCategory,
    requestCycleTimer: 0,
    requestCycleIndex: 0,
    lockedRequest: null,
    drinkCycleTimer: 0,
    drinkCycleIndex: 0,
    lockedDrink: null,
    requestFulfilled: false,
    holdingCup: false,
    holdingSlip: false,
    holdingPhone: isMobile,
    drinkingTimer: 0,
    willSwapAfterUnlock: Boolean(opts.willSwapAfterUnlock),
    swapCompanionProfile: opts.swapCompanionProfile ? { ...opts.swapCompanionProfile } : null,
    swapTriggered: false
  };

  const custHit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.5, 1.4), new THREE.MeshBasicMaterial({ visible: false }));
  custHit.position.set(0, 1.25, 0);
  registerInteractable(custHit, { interactType: 'customerClick', customerId: cust.id });
  rig.grp.add(custHit);

  state.floorCustomers.push(cust);
  return cust;
}

function spawnFloorSwapCompanion(targetSlot, pin, checkedInProfile, swapProfile, originCustId) {
  const compId = 'cust_swap_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
  const rig = createCharacterMesh(swapProfile, swapProfile.hairHex);
  rig.grp.position.set(0, 0, 5.4);
  scene.add(rig.grp);

  const comp = {
    id: compId,
    name: swapProfile.shortName,
    guestLabel: 'Floor Companion',
    channel: 'kiosk',
    accountType: 'guest',
    pin,
    slotNumber: targetSlot,
    rig,
    stage: 'walkingToSwapSlot',
    atDeskFront: false,
    requestTriggered: true,
    postCoffeeAsked: false,
    postCoffeeFollowup: null,
    timer: 0,
    walkPhase: 0,
    profile: { ...swapProfile },
    seatedProfile: { ...swapProfile },
    checkedInProfile: { ...checkedInProfile },
    originCustId,
    forcedCategory: null,
    requestCycleTimer: 0,
    requestCycleIndex: 0,
    lockedRequest: 'Guest Check-In',
    drinkCycleTimer: 0,
    drinkCycleIndex: 0,
    lockedDrink: null,
    requestFulfilled: true,
    holdingCup: false,
    holdingSlip: false,
    holdingPhone: false,
    drinkingTimer: 0
  };

  const custHit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.5, 1.4), new THREE.MeshBasicMaterial({ visible: false }));
  custHit.position.set(0, 1.25, 0);
  registerInteractable(custHit, { interactType: 'customerClick', customerId: comp.id });
  rig.grp.add(custHit);

  state.floorCustomers.push(comp);
  return comp;
}

function triggerCustomerRequest(cust) {
  if (!cust || cust.stage !== 'deskQueue' || !cust.atDeskFront || cust.requestFulfilled) return;
  const activeDesk = getActiveDeskCustomer();
  if (!activeDesk || activeDesk.id !== cust.id) return;

  cust.requestTriggered = true;
  if (!cust.lockedRequest) {
    cust.requestCycleTimer = 0.22;
    cust.requestCycleIndex = 0;
    cust.drinkCycleTimer = 0.22;
    cust.drinkCycleIndex = 0;
  }
  state.inspectedCustomerId = cust.id;
  updateHud();
}

function triggerOrTalkToDeskCustomer() {
  const cust = getActiveDeskCustomer();
  if (!cust || !cust.atDeskFront) return;
  sfxClick();
  if (!cust.requestTriggered) {
    triggerCustomerRequest(cust);
    return;
  }
  state.inspectedCustomerId = cust.id;
  if (state.pcFocused) {
    state.pcPanYaw = 0.72;
    state.pcPanPitch = -0.04;
  } else {
    const dx = cust.rig.grp.position.x - player.position.x;
    const dz = cust.rig.grp.position.z - player.position.z;
    player.rotation.y = Math.atan2(-dx, -dz);
    camYawOffset = 0;
  }
  syncRpgDialogueDom();
}

function closeCustomerPopup() {
  state.inspectedCustomerId = null;
  syncRpgDialogueDom();
}

function initializeFlowForRequest(cust, reqType) {
  const isGuest = reqType === 'Guest Check-In';
  const displayLabel = getCustomerDisplayLabel(cust);

  if (isGuest || reqType === 'Member Registration') {
    const coolHit = findCoolingOffMatch({ profile: cust.profile });
    if (coolHit) {
      blockDueToCoolingOff(cust, coolHit, reqType);
      return;
    }
  }

  if (isGuest) {
    const excludedHit = findSelfExclusionMatch({ profile: cust.profile });
    if (excludedHit) {
      blockGuestCheckInDueToExclusion(cust, excludedHit, 'Guest Check-In');
      return;
    }
    cust.accountType = 'guest';
    state.guestCheckIn = {
      ...createFreshGuestCheckInState(),
      customerId: cust.id,
      customerName: displayLabel,
      printedPin: cust.pin,
      targetSlot: cust.slotNumber
    };
    state.pcActiveTab = 'checkin';
    logStaffNotification('GUEST CHECK-IN READY', `Self-exclusion & 24h cooling-off DB clear for ${displayLabel} • Penumbra OS -> Check In ready.`, 'amber');
  } else if (reqType === 'Member Check-In & Top-Up') {
    let memRec = state.registeredMembers.find(
      m => m.profile?.key === cust.profile?.key || m.name.toLowerCase() === cust.name.toLowerCase()
    );
    if (!memRec) {
      memRec = createMemberRecordFromProfile(cust.profile, '10:08:51', false);
      state.registeredMembers.unshift(memRec);
    }
    cust.accountType = 'member';
    cust.memberRecordId = memRec.id;
    state.memberTopUpFlow = {
      ...createFreshMemberTopUpFlow(),
      customerId: cust.id,
      memberId: memRec.id,
      routeType: 'checkin',
      sessionPinIssued: cust.pin
    };
    state.openedMemberId = null;
    state.pcActiveTab = 'members';
    logStaffNotification(
      'MEMBER CHECK-IN + £100 TOP-UP',
      `${memRec.name} [${memRec.memberNumber}] at desk for Member Check-In + £100.00 card top-up • Penumbra OS -> Members search ready.`,
      'amber'
    );
  } else if (reqType === 'eVoucher Payout') {
    let memRec = state.registeredMembers.find(
      m => m.id === cust.memberRecordId || m.profile?.key === cust.profile?.key || m.name.toLowerCase() === cust.name.toLowerCase()
    );
    if (!memRec) {
      memRec = createMemberRecordFromProfile(cust.profile, '11:15:00', true);
      state.registeredMembers.unshift(memRec);
    }
    if (!memRec.evoucher) {
      const termStr = String(cust.slotNumber || 2).padStart(2, '0');
      memRec.evoucher = {
        amountPounds: 200.00,
        terminalNumber: cust.slotNumber || 2,
        terminalLabel: `Terminal #${termStr}`,
        cashoutTime: nowTime(),
        cardholderName: memRec.name,
        status: 'Ready for Verification'
      };
    }
    state.evoucherFlow = {
      ...createFreshEvoucherFlow(),
      customerId: cust.id,
      memberId: memRec.id,
      returnedWithVoucherAndCard: true
    };
    state.openedMemberId = null;
    state.pcActiveTab = 'members';
    logStaffNotification(
      'EVOUCHER PAYOUT REQUEST AT DESK',
      `${memRec.name} [${memRec.memberNumber}] returned from ${memRec.evoucher.terminalLabel} with £200.00 eVoucher (cashed out ${memRec.evoucher.cashoutTime}) and physical bank card.`,
      'amber'
    );
  } else if (reqType === 'Self-Exclude') {
    state.selfExcludeFlow = {
      ...createFreshSelfExcludeFlow(),
      customerId: cust.id
    };
    state.pcActiveTab = 'selfexclude';
    logStaffNotification('SELF-EXCLUSION READY', `${cust.name} on Self-Exclusion • Penumbra OS -> Self-Exclude ready.`, 'amber');
  } else if (reqType === 'Member Registration') {
    state.memberRegFlow = {
      ...createFreshMemberRegFlow(),
      customerId: cust.id,
      printedPin: cust.pin
    };
    state.pcActiveTab = 'newreg';
    logStaffNotification('MEMBER REGISTRATION READY', `${cust.name} wants full membership • Penumbra OS -> New Reg ready.`, 'amber');
  } else if (reqType === 'Hot Drink') {
    logStaffNotification('HOT DRINK REQUEST', `${cust.name} wants a hot drink.`, 'info');
  }
}

function advanceDeskQueueIfNeeded(finishedCustId, summaryMsg = '') {
  const queue = getDeskQueueCustomers();
  const nextCust = queue.find(c => c.id !== finishedCustId) || null;

  if (nextCust) {
    state.activeDeskCustomerId = nextCust.id;
    state.inspectedCustomerId = nextCust.id;
    if (nextCust.atDeskFront) {
      if (nextCust.requestTriggered && nextCust.lockedRequest) {
        initializeFlowForRequest(nextCust, nextCust.lockedRequest);
      } else {
        state.pcActiveTab = 'checkin';
        logStaffNotification(
          'NEXT CUSTOMER IN QUEUE',
          `${summaryMsg ? summaryMsg + ' • ' : ''}${getCustomerDisplayLabel(nextCust)} is now at the front of the desk queue — click them to trigger their request.`,
          'amber'
        );
      }
    } else {
      state.pcActiveTab = 'checkin';
      logStaffNotification(
        'QUEUE ADVANCING',
        `${summaryMsg ? summaryMsg + ' • ' : ''}${getCustomerDisplayLabel(nextCust)} is stepping up to the desk.`,
        'info'
      );
    }
  } else {
    state.activeDeskCustomerId = null;
    state.inspectedCustomerId = null;
    returnPenumbraOsToNormalScreen(summaryMsg || 'Desk queue clear');
  }
}

function staffAskMemberCheckInTopUpDetails(custId) {
  const cust = state.floorCustomers.find(c => c.id === custId);
  if (!cust) return;
  sfxClick();
  const topFlow = state.memberTopUpFlow;
  topFlow.askedDetails = true;

  let memRec = state.registeredMembers.find(
    m => m.id === topFlow.memberId || m.profile?.key === cust.profile?.key || m.name.toLowerCase() === cust.name.toLowerCase()
  );
  if (!memRec) {
    memRec = createMemberRecordFromProfile(cust.profile, '10:08:51', false);
    state.registeredMembers.unshift(memRec);
  }
  topFlow.memberId = memRec.id;
  topFlow.detailsPrefilled = true;
  state.openedMemberId = null;
  state.pcActiveTab = 'members';
  state.memberSearch = {
    nameOrUser: memRec.name,
    memberNumber: memRec.memberNumber,
    dob: memRec.dob,
    applied: false,
    matchedIds: null
  };
  logStaffNotification(
    'MEMBER DETAILS PREPOPULATED',
    `${memRec.name} provided membership details [${memRec.memberNumber}, DOB ${memRec.dob}] — click FIND on Members.`,
    'green'
  );
  updateHud();
}

function staffAskEvoucherMemberDetails(custId) {
  const cust = state.floorCustomers.find(c => c.id === custId);
  if (!cust) return;
  sfxClick();
  const evFlow = state.evoucherFlow;
  evFlow.askedMemberDetails = true;
  evFlow.memberAgreedDetails = true;

  let memRec = state.registeredMembers.find(
    m => m.id === evFlow.memberId || m.profile?.key === cust.profile?.key || m.name.toLowerCase() === cust.name.toLowerCase()
  );
  if (!memRec) {
    memRec = createMemberRecordFromProfile(cust.profile, '11:15:00', true);
    state.registeredMembers.unshift(memRec);
  }
  evFlow.memberId = memRec.id;
  state.openedMemberId = null;
  state.pcActiveTab = 'members';
  state.memberSearch = {
    nameOrUser: memRec.name,
    memberNumber: memRec.memberNumber,
    dob: memRec.dob,
    applied: false,
    matchedIds: null
  };
  logStaffNotification(
    'EVOUCHER MEMBER DETAILS PREFILLED',
    `${memRec.name} agreed and prefilled [Name: ${memRec.name}, Mem#: ${memRec.memberNumber}, DOB: ${memRec.dob}] on Members search — click FIND.`,
    'green'
  );
  updateHud();
}

function staffAskEvoucherWrapUp(custId) {
  const cust = state.floorCustomers.find(c => c.id === custId);
  if (!cust) return;
  sfxClick();
  state.evoucherFlow.wrapUpAsked = true;
  logStaffNotification('PAYOUT WRAP-UP', `Asked ${cust.name} if there is anything else to help with after £200.00 eVoucher payout.`, 'info');
  syncRpgDialogueDom();
}

function completeEvoucherCustomerDeparture(custId) {
  const cust = state.floorCustomers.find(c => c.id === custId);
  if (!cust) return;
  sfxSuccess();
  const evFlow = state.evoucherFlow;
  evFlow.customerRepliedNoThanks = true;
  evFlow.readyToLeave = true;
  cust.requestFulfilled = true;
  cust.atDeskFront = false;
  cust.stage = 'leaving';
  releaseSlotForCustomer(cust.id, cust.slotNumber);
  const doneMsg = `${evFlow.paymentActionRef || 'eVoucher Payout'} completed for ${cust.name} — customer said "No thank you" and is leaving`;
  logStaffNotification('EVOUCHER PAYOUT COMPLETE', `${doneMsg}.`, 'green');
  advanceDeskQueueIfNeeded(cust.id, doneMsg);
  updateHud();
}

function staffAskPostRegAnythingElse(custId) {
  const cust = state.floorCustomers.find(c => c.id === custId);
  if (!cust) return;
  sfxClick();
  const r = state.memberRegFlow;
  r.postRegAskedAnythingElse = true;
  r.customerWantsCardDeposit = true;

  const memRec = r.createdMember;
  state.memberTopUpFlow = {
    ...createFreshMemberTopUpFlow(),
    customerId: cust.id,
    memberId: memRec ? memRec.id : null,
    routeType: 'postReg',
    askedDetails: true,
    detailsPrefilled: true,
    sessionPinIssued: r.printedPin || cust.pin
  };
  logStaffNotification(
    'POST-REGISTRATION REQUEST',
    `${cust.name} wants to deposit £100 via card onto new membership account — open ${cust.name}'s profile on Members -> ADD PAYMENT.`,
    'amber'
  );
  syncRpgDialogueDom();
}

function staffGreetGuestCheckIn(custId) {
  const cust = state.floorCustomers.find(c => c.id === custId);
  if (!cust) return;
  sfxClick();
  state.guestCheckIn.greeted = true;
  state.pcActiveTab = 'checkin';
  logStaffNotification('GUEST GREETED', `Greeted ${getCustomerDisplayLabel(cust)} (no name collected) • Click TAKE PHOTO on Check In.`, 'info');
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function clickGuestTakePhoto() {
  const g = state.guestCheckIn;
  if (g.burstRunning) return;
  const cust = state.floorCustomers.find(c => c.id === g.customerId) || getActiveDeskCustomer();
  if (cust) {
    const coolHit = findCoolingOffMatch({ profile: cust.profile });
    if (coolHit) {
      blockDueToCoolingOff(cust, coolHit, 'Guest Check-In');
      return;
    }
    const excludedHit = findSelfExclusionMatch({ profile: cust.profile });
    if (excludedHit) {
      blockGuestCheckInDueToExclusion(cust, excludedHit, 'Guest Check-In');
      return;
    }
    g.customerId = cust.id;
    g.customerName = getCustomerDisplayLabel(cust);
    g.targetSlot = cust.slotNumber;
    g.printedPin = cust.pin;
  }

  sfxShutter();
  g.burstRunning = true;
  g.burstTicksRemaining = 5;
  g.burstTimer = 0.14;
  g.photoReady = false;
  g.pinPrinted = false;

  const flash = document.getElementById('cameraFlashOverlay');
  if (flash) {
    flash.classList.add('active');
    setTimeout(() => flash.classList.remove('active'), 110);
  }
  drawReceptionPcScreen();
}

function finishGuestPhotoBurst() {
  const g = state.guestCheckIn;
  const cust = state.floorCustomers.find(c => c.id === g.customerId) || getActiveDeskCustomer();
  const capturedSpec = cust ? { ...cust.profile } : { ...PERSON_PROFILES.nadia };
  g.burstRunning = false;
  g.photoReady = true;
  g.capturedProfile = capturedSpec;
  if (cust) {
    cust.seatedProfile = { ...capturedSpec };
  }
  logStaffNotification(
    'GUEST PHOTO CAPTURED',
    `Captured ${g.customerName || 'Guest'} (${capturedSpec.eyeLabel} • ${capturedSpec.markLabel}) on screen • Click PRINT PIN to print slip.`,
    'green'
  );
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function syncPrinterAndSlipVisuals() {
  if (typeof printedSlipMesh === 'undefined') return;
  const g = state.guestCheckIn;
  const f = state.selfExcludeFlow;
  const hasUncollectedSlip = Boolean(
    (g.pinPrinted && !g.pinCollected) ||
    (f.agreementPrinted && !f.agreementCollected)
  );
  printedSlipMesh.visible = hasUncollectedSlip;
}

function clickGuestPrintPin() {
  const g = state.guestCheckIn;
  if (!g.photoReady || g.burstRunning || g.pinPrinted) return;

  const cust = state.floorCustomers.find(c => c.id === g.customerId) || getActiveDeskCustomer();
  if (cust) {
    const coolHit = findCoolingOffMatch({ profile: cust.profile });
    if (coolHit) {
      blockDueToCoolingOff(cust, coolHit, 'Guest Check-In');
      return;
    }
    const excludedHit = findSelfExclusionMatch({ profile: cust.profile });
    if (excludedHit) {
      blockGuestCheckInDueToExclusion(cust, excludedHit, 'Guest Check-In');
      return;
    }
  }

  sfxSuccess();
  const pinCode = g.printedPin || (cust ? cust.pin : Math.floor(1000 + Math.random() * 9000).toString());
  g.printedPin = pinCode;
  g.pinPrinted = true;
  g.pinCollected = false;

  if (cust) {
    cust.pin = pinCode;
    cust.accountType = 'guest';
    cust.requestFulfilled = true;
    cust.atDeskFront = false;
    cust.holdingSlip = true;
    cust.stage = 'toSlot';
    state.inspectedCustomerId = cust.id;
    logStaffNotification('GUEST PIN PRINTED', `Printed 4-digit PIN ${pinCode} for ${getCustomerDisplayLabel(cust)} (Slot #0${cust.slotNumber}) — collecting slip.`, 'green');
    advanceDeskQueueIfNeeded(cust.id, `Guest PIN ${pinCode} issued for Slot #0${cust.slotNumber}`);
  }
  updateHud();
}

function collectDeskPrintedSlip() {
  const g = state.guestCheckIn;
  if (g.pinPrinted && !g.pinCollected) {
    sfxClick();
    g.pinCollected = true;
    resetGuestCheckInScreen('Guest collected PIN slip');
    updateHud();
    return true;
  }
  const f = state.selfExcludeFlow;
  if (f.agreementPrinted && !f.agreementCollected) {
    sfxClick();
    f.agreementCollected = true;
    updateHud();
    return true;
  }
  return false;
}

function staffAskMemberStatus(custId) {
  const cust = state.floorCustomers.find(c => c.id === custId);
  if (!cust) return;
  sfxClick();
  const f = state.selfExcludeFlow;
  f.customerId = cust.id;
  f.askedMember = true;
  f.isMember = cust.accountType === 'member';
  state.pcActiveTab = 'selfexclude';
  logStaffNotification('MEMBER STATUS CHECKED', `${cust.name} confirmed member status: ${f.isMember ? 'YES' : 'NO'}.`, 'info');
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function staffRequestSelfExcludeDetails(custId) {
  const cust = state.floorCustomers.find(c => c.id === custId);
  if (!cust) return;
  sfxClick();
  const f = state.selfExcludeFlow;
  f.customerId = cust.id;
  f.askedDetails = true;
  f.isMember = cust.accountType === 'member';
  f.dob = cust.profile.dob;

  if (f.isMember) {
    f.username = cust.profile.username;
    f.name = '';
    f.phone = '';
    f.email = '';
    logStaffNotification('MEMBER DETAILS FILLED', `Filled username (${f.username}) & DOB (${f.dob}) into Self-Exclude tab.`, 'green');
  } else {
    f.name = cust.profile.name;
    f.username = '';
    f.phone = cust.profile.phone;
    f.email = cust.profile.email;
    logStaffNotification('NON-MEMBER DETAILS FILLED', `Filled name (${f.name}), DOB (${f.dob}), tel & email into Self-Exclude tab.`, 'green');
  }
  state.pcActiveTab = 'selfexclude';
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function staffAskExclusionDuration(custId) {
  const cust = state.floorCustomers.find(c => c.id === custId);
  if (!cust) return;
  sfxClick();
  const f = state.selfExcludeFlow;
  f.askedDuration = true;
  f.duration = '1 year';
  state.pcActiveTab = 'selfexclude';
  logStaffNotification('DURATION SELECTED', `${cust.name} chose 1 year self-exclusion • Turn to monitor and click SELF-EXCLUDE.`, 'amber');
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function setExclusionDurationChoice(dur) {
  sfxClick();
  state.selfExcludeFlow.duration = dur;
  state.selfExcludeFlow.askedDuration = true;
  drawReceptionPcScreen();
}

function hitSelfExcludeButton() {
  const f = state.selfExcludeFlow;
  if (!f.askedDetails) {
    sfxBlocked();
    logStaffNotification('DETAILS REQUIRED', `Ask ${getActiveDeskCustomer()?.name || 'customer'} for their details before showing self-exclusion T&Cs.`, 'amber');
    return;
  }
  if (!f.duration) f.duration = '1 year';
  sfxClick();
  f.termsShown = true;
  f.askedTerms = true;
  f.agreedTerms = null;
  f.customerAnswer = null;
  f.deciding = false;
  logStaffNotification('T&Cs DISPLAYED', `Self-exclusion T&Cs (${f.duration}) shown on screen — ask customer if they agree.`, 'amber');
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function startCustomerYesNoRoulette(flow) {
  if (!flow || flow.deciding) return;
  sfxClick();
  flow.deciding = true;
  flow.decideIndex = 0;
  flow.decideTicksLeft = 7;
  flow.decideTimer = 0.14;
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function customerAgreeTerms(agreed) {
  const f = state.selfExcludeFlow;
  const cust = state.floorCustomers.find(c => c.id === f.customerId) || getActiveDeskCustomer();
  f.agreedTerms = agreed;
  f.termsShown = false;

  if (agreed) {
    sfxSuccess();
    f.agreementPrinted = true;
    f.agreementCollected = false;

    const exName = f.isMember
      ? (cust?.profile.name || f.username || 'Member')
      : (f.name || cust?.profile.name || 'Guest');
    const exUser = f.isMember
      ? (f.username || cust?.profile.username || 'member.user')
      : (cust?.profile.username || exName.toLowerCase().replace(/\s+/g, '.'));
    const exDob = f.dob || cust?.profile.dob || '01/01/1990';
    const exPhone = f.phone || cust?.profile.phone || '07700 900000';
    const exEmail = f.email || cust?.profile.email || 'excluded@example.co.uk';
    const exProfile = cust?.profile ? { ...cust.profile, staffName: STAFF_NAME } : { ...PERSON_PROFILES.rory, staffName: STAFF_NAME };
    const untilDate = computeExcludedUntilText(f.duration);

    state.selfExcludedCustomers.unshift({
      id: 'ex_' + Date.now(),
      name: exName,
      username: exUser,
      dob: exDob,
      phone: exPhone,
      email: exEmail,
      duration: f.duration,
      excludedUntil: untilDate,
      channel: 'Reception Desk',
      staffName: STAFF_NAME,
      loggedAt: nowTime(),
      photoRevealed: false,
      unscrambling: false,
      unscrambleTimer: 0,
      profile: exProfile
    });

    if (cust) {
      cust.requestFulfilled = true;
      cust.atDeskFront = false;
      cust.stage = 'leaving';
      releaseSlotForCustomer(cust.id, cust.slotNumber);
      const doneMsg = `Self-exclusion agreement printed for ${cust.name} (${f.duration}, until ${untilDate}; staff: ${STAFF_NAME})`;
      logStaffNotification('SELF-EXCLUSION LOGGED & PRINTED', `${doneMsg}.`, 'green');
      advanceDeskQueueIfNeeded(cust.id, doneMsg);
    }
    updateHud();
  } else {
    sfxBlocked();
    f.gamCareGiven = true;
    f.coolingOffApplied = true;
    const coolName = f.isMember
      ? (cust?.profile.name || f.username || 'Member')
      : (f.name || cust?.profile.name || 'Customer');
    const coolUser = f.isMember ? (f.username || cust?.profile.username || '') : (cust?.profile.username || '');
    const coolDob = f.dob || cust?.profile.dob || '';
    const coolPhone = f.phone || cust?.profile.phone || '';
    const coolEmail = f.email || cust?.profile.email || '';
    const coolProfile = cust?.profile ? { ...cust.profile, staffName: STAFF_NAME } : null;

    if (!findCoolingOffMatch({ name: coolName, username: coolUser, dob: coolDob, phone: coolPhone, email: coolEmail, profile: coolProfile })) {
      const tNow = nowTime();
      state.coolingOffCustomers.unshift({
        id: 'cool_' + Date.now(),
        name: coolName,
        username: coolUser,
        dob: coolDob,
        phone: coolPhone,
        email: coolEmail,
        reason: 'Declined Self-Exclusion T&Cs',
        loggedAt: tNow,
        expiresAt: `24h from ${tNow}`,
        profile: coolProfile
      });
    }

    if (cust) {
      f.attemptedPivotRequest = cust.forcedCategory === 'Guest Check-In' ? 'Guest Check-In' : 'Member Registration';
    }
    logStaffNotification(
      '24-HOUR COOLING-OFF LOCK APPLIED',
      `${coolName} declined self-exclusion T&Cs — 24-hour cooling-off lock active (blocks Guest Check-In & Member Registration).`,
      'red'
    );
    drawReceptionPcScreen();
    syncRpgDialogueDom();
  }
}

function promptMemberRegDetailsDialogueIfNeeded() {
  const cust = getActiveDeskCustomer();
  if (!cust || !cust.atDeskFront) return;
  if (cust.lockedRequest !== 'Member Registration') {
    cust.lockedRequest = 'Member Registration';
    cust.requestTriggered = true;
    state.memberRegFlow = {
      ...createFreshMemberRegFlow(),
      customerId: cust.id,
      printedPin: cust.pin
    };
  }
  state.inspectedCustomerId = cust.id;
  syncRpgDialogueDom();
}

function askMemberRegDetails(custId) {
  const cust = state.floorCustomers.find(c => c.id === custId);
  if (!cust) return;
  sfxClick();
  const r = state.memberRegFlow;
  r.customerId = cust.id;
  r.askedDetails = true;
  r.replyingDetails = true;
  r.replyStep = 0;
  r.replyTimer = 0.35;
  r.name = '';
  r.dob = '';
  r.email = '';
  r.phone = '';
  state.pcActiveTab = 'newreg';
  logStaffNotification('ASKED REGISTRATION DETAILS', `Asked ${cust.name} for name, DOB, email, and telephone — fields populating on New Reg.`, 'info');
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function advanceMemberRegReplyStep(r, cust) {
  const p = cust ? cust.profile : PERSON_PROFILES.rory;
  if (r.replyStep === 0) {
    r.name = p.name;
    r.replyStep = 1;
    r.replyTimer = 0.35;
  } else if (r.replyStep === 1) {
    r.dob = p.dob;
    r.replyStep = 2;
    r.replyTimer = 0.35;
  } else if (r.replyStep === 2) {
    r.email = p.email;
    r.replyStep = 3;
    r.replyTimer = 0.35;
  } else {
    r.phone = p.phone;
    r.replyingDetails = false;
    logStaffNotification('REGISTRATION DETAILS FILLED', `${r.name} gave all details — click TAKE PICTURE & CHECK SYSTEM on New Reg.`, 'green');
  }
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function takeMemberRegPhoto() {
  const r = state.memberRegFlow;
  if (!r.name || !r.dob || !r.email || !r.phone || r.replyingDetails || r.photoBurstRunning) return;
  sfxShutter();
  r.photoBurstRunning = true;
  r.photoBurstTicks = 5;
  r.photoBurstTimer = 0.14;
  r.photoTaken = false;
  r.conflictFound = false;

  const flash = document.getElementById('cameraFlashOverlay');
  if (flash) {
    flash.classList.add('active');
    setTimeout(() => flash.classList.remove('active'), 110);
  }
  drawReceptionPcScreen();
}

function finishMemberRegPhotoAndCheck() {
  const r = state.memberRegFlow;
  const cust = state.floorCustomers.find(c => c.id === r.customerId) || getActiveDeskCustomer();
  const capturedSpec = cust ? { ...cust.profile } : { ...PERSON_PROFILES.rory };

  r.photoBurstRunning = false;
  r.photoTaken = true;
  r.capturedProfile = capturedSpec;
  if (cust) {
    cust.seatedProfile = { ...capturedSpec };
  }

  const coolMatch = findCoolingOffMatch({
    name: r.name,
    dob: r.dob,
    phone: r.phone,
    email: r.email,
    profile: capturedSpec
  });

  if (coolMatch) {
    r.conflictFound = true;
    r.excludedUntilLabel = `24-hour cooling-off lock (${coolMatch.expiresAt})`;
    r.conflictReason = `24-HOUR COOLING-OFF LOCK: ${r.name} declined self-exclusion T&Cs at ${coolMatch.loggedAt} (expires ${coolMatch.expiresAt}).`;
    sfxBlocked();
    logStaffNotification('COOLING-OFF MATCH ON REGISTRATION', r.conflictReason, 'red');
    drawReceptionPcScreen();
    syncRpgDialogueDom();
    return;
  }

  const match = findSelfExclusionMatch({
    name: r.name,
    dob: r.dob,
    phone: r.phone,
    email: r.email,
    profile: capturedSpec
  });

  if (match) {
    const untilTxt = match.excludedUntil || computeExcludedUntilText(match.duration);
    r.conflictFound = true;
    r.excludedUntilLabel = untilTxt;
    r.conflictReason = `SELF-EXCLUSION MATCH: ${r.name} is excluded (${match.duration}, until ${untilTxt}) via ${match.channel}.`;
    sfxBlocked();
    logStaffNotification('SELF-EXCLUSION MATCH FOUND', `${r.conflictReason} Explain match & ask for photo ID.`, 'red');
  } else {
    r.conflictFound = false;
    r.excludedUntilLabel = '';
    r.conflictReason = `CLEAR: No self-exclusion or 24h cooling-off match for ${r.name} — ready to show T&Cs.`;
    sfxSuccess();
    logStaffNotification('SYSTEM CHECK CLEAR', `Photo captured & DB clear for ${r.name} — click SHOW MEMBERSHIP TERMS & CONDITIONS.`, 'green');
  }

  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function startRegistrationIdRoulette(custId) {
  const r = state.memberRegFlow;
  if (!r.conflictFound || r.idRouletteRunning) return;
  sfxClick();
  r.askedIdAfterConflict = true;
  r.idRouletteRunning = true;
  r.idRouletteIndex = 0;
  r.idRouletteTicksLeft = 7;
  r.idRouletteTimer = 0.14;
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function finishRegistrationIdRoulette() {
  const r = state.memberRegFlow;
  r.idRouletteRunning = false;
  const hasId = Boolean(r.customerAnswer);
  r.hasPhotoId = hasId;
  r.idPlacedOnDesk = hasId;
  if (typeof deskIdCardMesh !== 'undefined') {
    deskIdCardMesh.visible = hasId;
  }
  logStaffNotification(
    hasId ? 'PHOTO ID PLACED ON DESK' : 'NO PHOTO ID',
    hasId
      ? `${r.name} placed photo ID on reception desk (no need to touch it) — explain exclusion until ${r.excludedUntilLabel}.`
      : `${r.name} has no photo ID today — explain you cannot assist further without ID.`,
    hasId ? 'amber' : 'red'
  );
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function resolveRegistrationConflictWithId(custId, hadId) {
  const cust = state.floorCustomers.find(c => c.id === custId) || getActiveDeskCustomer();
  const r = state.memberRegFlow;
  r.conflictResolved = true;
  if (typeof deskIdCardMesh !== 'undefined') {
    deskIdCardMesh.visible = false;
  }
  if (cust) {
    cust.requestFulfilled = true;
    cust.atDeskFront = false;
    cust.stage = 'leaving';
    releaseSlotForCustomer(cust.id, cust.slotNumber);
    const reason = hadId
      ? `${r.name} had photo ID; informed excluded until ${r.excludedUntilLabel}`
      : `${r.name} had no ID; informed cannot assist further`;
    logStaffNotification('REGISTRATION BLOCKED', `${reason}.`, 'red');
    advanceDeskQueueIfNeeded(cust.id, reason);
  }
  updateHud();
}

function showMemberRegTerms() {
  const r = state.memberRegFlow;
  if (!r.photoTaken || r.conflictFound || r.termsShown) return;
  sfxClick();
  r.termsShown = true;
  r.termsAccepted = null;
  r.customerAnswer = null;
  r.deciding = false;
  logStaffNotification('MEMBERSHIP T&Cs SHOWN', `Membership terms & conditions shown for ${r.name} — ask if they accept.`, 'amber');
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function respondMemberTermsDecision(accepted) {
  const r = state.memberRegFlow;
  const cust = state.floorCustomers.find(c => c.id === r.customerId) || getActiveDeskCustomer();
  r.termsShown = false;

  if (accepted) {
    sfxSuccess();
    r.termsAccepted = true;
    const p = cust ? cust.profile : { ...PERSON_PROFILES.rory, name: r.name, dob: r.dob, email: r.email, phone: r.phone };
    const memId = 'mem_' + Date.now();
    const memNum = 'MEM-' + Math.floor(500 + Math.random() * 499);
    const uname = (r.name || p.name).toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');

    const createdMember = {
      id: memId,
      name: r.name || p.name,
      username: uname || 'new.member',
      memberNumber: memNum,
      dob: r.dob || p.dob,
      phone: r.phone || p.phone,
      email: r.email || p.email,
      depositLimit: 'None',
      openedVia: 'Reception',
      staffName: STAFF_NAME,
      dateOpened: DATE_OPENED_STR,
      timeOpened: nowTime(),
      balancePounds: 0.00,
      photoRevealed: false,
      profile: { ...p, name: r.name || p.name, shortName: r.name || p.name, dob: r.dob || p.dob, staffName: STAFF_NAME },
      evoucher: null,
      transactions: []
    };

    state.registeredMembers.unshift(createdMember);
    r.createdMember = createdMember;
    r.printedPin = cust ? cust.pin : Math.floor(1000 + Math.random() * 9000).toString();

    if (cust) {
      cust.accountType = 'member';
      cust.memberRecordId = memId;
    }

    logStaffNotification(
      'MEMBERSHIP ACCOUNT CREATED',
      `Created ${createdMember.name} [${memNum}] (Opened via: Reception, Staff: ${STAFF_NAME}, Date: ${DATE_OPENED_STR}) — ask if there is anything else to help with.`,
      'green'
    );
    drawReceptionPcScreen();
    syncRpgDialogueDom();
  } else {
    sfxBlocked();
    r.termsAccepted = false;
    r.offeredGuestFallback = true;
    r.customerAnswer = null;
    r.deciding = false;
    logStaffNotification('MEMBER T&Cs DECLINED', `${r.name} declined membership terms — offer Guest Check-In instead.`, 'amber');
    drawReceptionPcScreen();
    syncRpgDialogueDom();
  }
}

function resolveGuestCheckInFallback(wantsGuest) {
  const r = state.memberRegFlow;
  const cust = state.floorCustomers.find(c => c.id === r.customerId) || getActiveDeskCustomer();
  r.guestDecisionResolved = true;
  r.offeredGuestFallback = false;

  if (wantsGuest && cust) {
    const coolHit = findCoolingOffMatch({ profile: cust.profile, name: r.name, dob: r.dob, phone: r.phone, email: r.email });
    if (coolHit) {
      blockDueToCoolingOff(cust, coolHit, 'Guest Check-In Fallback');
      return;
    }
    const excludedHit = findSelfExclusionMatch({ profile: cust.profile, name: r.name, dob: r.dob, phone: r.phone, email: r.email });
    if (excludedHit) {
      blockGuestCheckInDueToExclusion(cust, excludedHit, 'Guest Check-In Fallback');
      return;
    }

    cust.accountType = 'guest';
    cust.lockedRequest = 'Guest Check-In';
    state.guestCheckIn = {
      ...createFreshGuestCheckInState(),
      customerId: cust.id,
      customerName: getCustomerDisplayLabel(cust),
      printedPin: cust.pin,
      targetSlot: cust.slotNumber
    };
    state.pcActiveTab = 'checkin';
    sfxSuccess();
    logStaffNotification('SWITCHED TO GUEST CHECK-IN', `DB clear — switched ${getCustomerDisplayLabel(cust)} to Guest Check-In on Penumbra OS.`, 'green');
    drawReceptionPcScreen();
    syncRpgDialogueDom();
  } else if (cust) {
    cust.requestFulfilled = true;
    cust.atDeskFront = false;
    cust.stage = 'leaving';
    releaseSlotForCustomer(cust.id, cust.slotNumber);
    const doneMsg = `${r.name || cust.name} declined membership and guest check-in`;
    logStaffNotification('CUSTOMER DEPARTING', `${doneMsg}.`, 'info');
    advanceDeskQueueIfNeeded(cust.id, doneMsg);
    updateHud();
  }
}

function resolveTaskVisualMatch(taskId) {
  const t = state.pendingSlotTasks.find(x => x.id === taskId);
  if (!t || t.resolved) return;
  sfxSuccess();
  t.resolved = true;
  t.outcome = 'MATCHED';
  const occ = state.slotOccupants[t.slotNumber];
  if (occ) {
    occ.faceCheckResolved = true;
    occ.mismatch = false;
  }
  logStaffNotification('SLOT VISUAL CHECK PASSED', `Confirmed person at Slot #0${t.slotNumber} (PIN ${t.pin}) matches check-in photo.`, 'green');
  updateHud();
}

function startTaskInvestigate(taskId) {
  const t = state.pendingSlotTasks.find(x => x.id === taskId);
  if (!t || t.resolved) return;
  sfxClick();
  state.staffCheckModalStep = 'investigateFile';
  logStaffNotification('INVESTIGATING SLOT MISMATCH', `Opened check-in photo file for Slot #0${t.slotNumber} (PIN ${t.pin}).`, 'amber');
  drawReceptionPcScreen();
}

function completeStaffRoutineHold(taskId, hadPhotoId) {
  const t = state.pendingSlotTasks.find(x => x.id === taskId);
  if (!t || t.resolved) return;
  sfxSuccess();
  t.resolved = true;
  t.outcome = hadPhotoId ? 'HOLD (ID SHOWN)' : 'HOLD (NO ID)';
  state.staffCheckModalStep = 'intro';

  const occ = state.slotOccupants[t.slotNumber];
  if (occ) {
    occ.faceCheckResolved = true;
    occ.mismatch = true;
    occ.accountOnHold48h = true;
  }

  const cust = occ ? state.floorCustomers.find(c => c.id === occ.customerId) : null;
  if (cust) {
    cust.accountOnHold48h = true;
    cust.requestFulfilled = true;
    cust.stage = 'leaving';
    releaseSlotForCustomer(cust.id, cust.slotNumber);
  }

  logStaffNotification(
    'ACCOUNT ON HOLD (UP TO 48H)',
    `Slot #0${t.slotNumber} (${hadPhotoId ? 'Photo ID shown' : 'No Photo ID'}): account placed on hold for up to 48 hours; guest check-in offered.`,
    'amber'
  );
  updateHud();
}

function syncCoffeeServiceVisuals() {
  const ord = state.activeCoffeeOrder;
  const activeDrinkName = (ord && ord.status !== 'served') ? ord.drinkName : null;

  machineDrinkButtons.forEach(b => {
    const isSel = activeDrinkName === b.drinkName;
    b.mesh.material.map = makeCoffeeButtonTexture(b.shortBtn, '#f59e0b', isSel);
    b.mesh.material.needsUpdate = true;
  });

  if (!ord || ord.status === 'served') {
    pourStreamMesh.visible = false;
    machineCup3D.grp.visible = false;
    deskCup3D.grp.visible = false;
    cmStatusLed.material.color.setHex(0x10b981);
    return;
  }

  const menuItem = COFFEE_MENU.find(m => m.name === ord.drinkName) || COFFEE_MENU[1];
  machineCup3D.cupLiquid.material.color.setHex(menuItem.color);
  deskCup3D.cupLiquid.material.color.setHex(menuItem.color);
  playerRig.heldCup.cupLiquid.material.color.setHex(menuItem.color);

  state.floorCustomers.forEach(c => {
    c.rig.heldCup.cupLiquid.material.color.setHex(menuItem.color);
    c.rig.heldCup.grp.visible = Boolean(c.holdingCup);
    c.rig.heldSlip.visible = Boolean(c.holdingSlip);
    c.rig.heldPhone.visible = Boolean(c.holdingPhone);
    if (c.holdingCup || c.holdingSlip) {
      c.rig.rArmP.rotation.x = FORWARD_ARM_PITCH;
      c.rig.rElbowP.rotation.x = -0.35;
    }
  });

  if (ord.status === 'pouring') {
    pourStreamMesh.visible = true;
    machineCup3D.grp.visible = true;
    machineCup3D.cupLiquid.scale.y = Math.max(0.15, ord.pourProgress || 0.2);
    deskCup3D.grp.visible = false;
    playerRig.heldCup.grp.visible = false;
    cmStatusLed.material.color.setHex(0xf59e0b);
  } else if (ord.status === 'readyAtMachine') {
    pourStreamMesh.visible = false;
    machineCup3D.grp.visible = true;
    machineCup3D.cupLiquid.scale.y = 1.0;
    deskCup3D.grp.visible = false;
    playerRig.heldCup.grp.visible = false;
    cmStatusLed.material.color.setHex(0x10b981);
  } else if (ord.status === 'carrying') {
    pourStreamMesh.visible = false;
    machineCup3D.grp.visible = false;
    deskCup3D.grp.visible = false;
    playerRig.heldCup.grp.visible = true;
    playerRig.heldCup.cupLiquid.scale.y = 1.0;
    cmStatusLed.material.color.setHex(0x10b981);
  } else if (ord.status === 'onDesk') {
    pourStreamMesh.visible = false;
    machineCup3D.grp.visible = false;
    deskCup3D.grp.visible = true;
    deskCup3D.cupLiquid.scale.y = 1.0;
    playerRig.heldCup.grp.visible = false;
    cmStatusLed.material.color.setHex(0x10b981);
  }
}

function handleCoffeeMachineButtonPress(drinkName) {
  const ord = state.activeCoffeeOrder;
  const cust = getActiveDeskCustomer();

  if (ord && ord.status === 'readyAtMachine') {
    collectCoffeeFromMachineAuto();
    return;
  }
  if (ord && (ord.status === 'pouring' || ord.status === 'carrying' || ord.status === 'onDesk')) {
    sfxBlocked();
    return;
  }

  if (cust && cust.atDeskFront && cust.lockedRequest === 'Hot Drink' && cust.lockedDrink && drinkName !== cust.lockedDrink) {
    sfxBlocked();
    logStaffNotification('WRONG DRINK BUTTON', `${cust.name} asked for a ${cust.lockedDrink} — press ${cust.lockedDrink.toUpperCase()}.`, 'amber');
    return;
  }

  sfxPour();
  const targetCustId = (cust && cust.atDeskFront) ? cust.id : null;
  state.activeCoffeeOrder = {
    customerId: targetCustId,
    drinkName,
    status: 'pouring',
    pourProgress: 0.1,
    pourTimer: 1.15
  };
  logStaffNotification('BREWING DRINK', `Brewing ${drinkName} at the coffee machine...`, 'amber');
  updateHud();
}

function collectCoffeeFromMachineAuto() {
  const ord = state.activeCoffeeOrder;
  if (!ord || ord.status !== 'readyAtMachine') return false;
  sfxClick();
  ord.status = 'carrying';
  logStaffNotification('CUP COLLECTED', `Picked up ${ord.drinkName} — walk back to the reception desk to place it on the counter.`, 'green');
  updateHud();
  return true;
}

function placeCarriedCoffeeOnDeskAuto() {
  const ord = state.activeCoffeeOrder;
  if (!ord || ord.status !== 'carrying') return false;
  sfxClick();
  ord.status = 'onDesk';
  const cust = state.floorCustomers.find(c => c.id === ord.customerId) || getActiveDeskCustomer();
  if (cust) {
    cust.stage = 'fetchingCoffee';
    cust.timer = 0;
  }
  logStaffNotification('COFFEE ON COUNTER', `Placed ${ord.drinkName} on the reception desk counter.`, 'green');
  updateHud();
  return true;
}

function askAnythingElseAfterCoffee(custId) {
  const cust = state.floorCustomers.find(c => c.id === custId);
  if (!cust) return;
  sfxClick();
  cust.postCoffeeAsked = true;
  if (!cust.postCoffeeFollowup) {
    const idx = Math.floor(Math.random() * POST_COFFEE_FOLLOWUP_OPTIONS.length);
    cust.postCoffeeFollowup = POST_COFFEE_FOLLOWUP_OPTIONS[idx];
  }
  syncRpgDialogueDom();
}

function transitionFromPostCoffeeFollowup(custId) {
  const cust = state.floorCustomers.find(c => c.id === custId);
  if (!cust) return;
  sfxClick();
  const nextReq = cust.postCoffeeFollowup || 'Guest Check-In';
  cust.lockedRequest = nextReq;
  cust.requestFulfilled = false;
  cust.postCoffeeAsked = false;
  cust.postCoffeeFollowup = null;
  state.activeCoffeeOrder = null;

  initializeFlowForRequest(cust, nextReq);
  closeCustomerPopup();
  updateHud();
}

function enterPcView() {
  sfxClick();
  state.pcFocused = true;
  state.pcPanYaw = 0;
  state.pcPanPitch = 0;
  if (state.pcActiveTab === 'newreg') {
    promptMemberRegDetailsDialogueIfNeeded();
  }
  updateHud();
}

function exitPcView() {
  sfxClick();
  state.pcFocused = false;
  state.pcPanYaw = 0;
  state.pcPanPitch = 0;
  player.position.set(STAFF_HOME_X, 0, STAFF_HOME_Z);
  player.rotation.y = Math.PI / 2;
  camYawOffset = 0;
  camPitch = 0.08;
  updateHud();
}

function togglePcFocusView() {
  if (state.pcFocused) exitPcView();
  else enterPcView();
}

function openPenumbraExeModal() {
  sfxClick();
  const modal = document.getElementById('penumbraExeModal');
  if (!modal) return;
  modal.classList.add('open');
  drawReceptionPcScreen();
  renderPenumbraExeMirror();
}

function closePenumbraExeModal() {
  sfxClick();
  const modal = document.getElementById('penumbraExeModal');
  if (!modal) return;
  modal.classList.remove('open');
}

function renderPenumbraExeMirror() {
  const exeCanvas = document.getElementById('penumbraExeCanvas');
  if (!exeCanvas) return;
  const ctx = exeCanvas.getContext('2d');
  ctx.clearRect(0, 0, exeCanvas.width, exeCanvas.height);
  ctx.drawImage(recPcCanvas, 0, 0, exeCanvas.width, exeCanvas.height);
}

const exeCanvasEl = document.getElementById('penumbraExeCanvas');
if (exeCanvasEl) {
  exeCanvasEl.addEventListener('pointerdown', (e) => {
    const rect = exeCanvasEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scaleX = recPcCanvas.width / rect.width;
    const scaleY = recPcCanvas.height / rect.height;
    const px = (e.clientX - rect.left) * scaleX;
    const py = (e.clientY - rect.top) * scaleY;
    executePcActionAtCoords(px, py);
    renderPenumbraExeMirror();
  });
}

const keys = {};
const virtualMove = { forward: false, backward: false, turnLeft: false, turnRight: false };

window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  keys[k] = true;

  if (e.key === 'Escape') {
    const modal = document.getElementById('penumbraExeModal');
    if (modal && modal.classList.contains('open')) {
      closePenumbraExeModal();
      return;
    }
    if (state.pcFocused) {
      exitPcView();
      return;
    }
  }

  if (['1', '2', '3', '4'].includes(e.key)) {
    const idx = parseInt(e.key, 10) - 1;
    const box = document.getElementById('rpgDialogueBox');
    if (box && box.classList.contains('visible') && currentRpgOptionHandlers[idx]) {
      e.preventDefault();
      currentRpgOptionHandlers[idx]();
      return;
    }
  }

  if (k === 'e' && state.pcFocused) {
    exitPcView();
  }
});

window.addEventListener('keyup', e => {
  keys[e.key.toLowerCase()] = false;
});

function bindDpadHold(id, prop) {
  const el = document.getElementById(id);
  if (!el) return;
  const start = e => { e.preventDefault(); virtualMove[prop] = true; el.classList.add('pressed'); };
  const end = e => { e.preventDefault(); virtualMove[prop] = false; el.classList.remove('pressed'); };
  el.addEventListener('pointerdown', start);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointerleave', end);
  el.addEventListener('pointercancel', end);
}
bindDpadHold('btnUp', 'forward');
bindDpadHold('btnDown', 'backward');
bindDpadHold('btnLeft', 'turnLeft');
bindDpadHold('btnRight', 'turnRight');

const lookPad = document.getElementById('lookPad');
const lookKnob = document.getElementById('lookKnob');
let lookActiveId = null;
let lookJoyX = 0;
let lookJoyY = 0;
const maxKnobDist = 34;

function setLookKnob(dx, dy) {
  const dist = Math.hypot(dx, dy);
  const clamped = Math.min(dist, maxKnobDist);
  const angle = Math.atan2(dy, dx);
  const kx = Math.cos(angle) * clamped;
  const ky = Math.sin(angle) * clamped;
  lookKnob.style.transform = `translate(${kx}px, ${ky}px)`;
  lookJoyX = kx / maxKnobDist;
  lookJoyY = ky / maxKnobDist;
}

lookPad.addEventListener('pointerdown', e => {
  e.preventDefault();
  e.stopPropagation();
  lookActiveId = e.pointerId;
  lookPad.setPointerCapture(e.pointerId);
  const rect = lookPad.getBoundingClientRect();
  setLookKnob(e.clientX - (rect.left + rect.width / 2), e.clientY - (rect.top + rect.height / 2));
});

lookPad.addEventListener('pointermove', e => {
  if (e.pointerId !== lookActiveId) return;
  e.preventDefault();
  e.stopPropagation();
  const rect = lookPad.getBoundingClientRect();
  setLookKnob(e.clientX - (rect.left + rect.width / 2), e.clientY - (rect.top + rect.height / 2));
});

function releaseLookPad(e) {
  if (lookActiveId !== null && (!e || e.pointerId === lookActiveId)) {
    lookActiveId = null;
    setLookKnob(0, 0);
  }
}
lookPad.addEventListener('pointerup', releaseLookPad);
lookPad.addEventListener('pointercancel', releaseLookPad);

let camYawOffset = 0;
let camPitch = 0.08;
let isDraggingCanvas = false;
let dragMoved = false;
let prevPointerX = 0;
let prevPointerY = 0;
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

canvas.addEventListener('pointerdown', e => {
  if (e.target.closest('.controls-layer') || e.target.closest('.hud-top') || e.target.closest('.rpg-dialogue-container')) return;
  isDraggingCanvas = true;
  dragMoved = false;
  prevPointerX = e.clientX;
  prevPointerY = e.clientY;
});

window.addEventListener('pointermove', e => {
  if (!isDraggingCanvas) return;
  const dx = e.clientX - prevPointerX;
  const dy = e.clientY - prevPointerY;
  if (Math.hypot(dx, dy) > 4) dragMoved = true;
  prevPointerX = e.clientX;
  prevPointerY = e.clientY;

  if (state.pcFocused) {
    state.pcPanYaw = THREE.MathUtils.clamp(state.pcPanYaw - dx * 0.0055, -1.35, 1.35);
    state.pcPanPitch = THREE.MathUtils.clamp(state.pcPanPitch - dy * 0.004, -0.45, 0.45);
  } else {
    camYawOffset -= dx * 0.0055;
    camPitch = THREE.MathUtils.clamp(camPitch - dy * 0.004, -0.45, 0.65);
  }
});

window.addEventListener('pointerup', e => {
  if (!isDraggingCanvas) return;
  const wasClick = !dragMoved;
  isDraggingCanvas = false;
  if (!wasClick) return;

  const rect = canvas.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(interactiveMeshes, false);
  if (hits.length === 0) return;

  const hit = hits[0];
  const info = hit.object.userData;
  if (!info) return;

  if (info.interactType === 'pcDesktop') {
    if (state.pcFocused) {
      handle3dPcMonitorTap(hit);
    } else {
      enterPcView();
    }
    return;
  }

  if (info.interactType === 'chipPinTerminal') {
    const topFlow = state.memberTopUpFlow;
    const cust = state.floorCustomers.find(c => c.id === topFlow.customerId) || getActiveDeskCustomer();
    if (topFlow.addPaymentClicked && !topFlow.customerPinEntered && cust) {
      staffAskCustomerInsertCardAndPin(cust.id);
    } else {
      sfxClick();
    }
    return;
  }

  if (info.interactType === 'collectDeskSlip') {
    collectDeskPrintedSlip();
    return;
  }

  if (info.interactType === 'coffeeDrinkBtn') {
    handleCoffeeMachineButtonPress(info.drinkName);
    return;
  }

  if (info.interactType === 'collectMachineCup') {
    collectCoffeeFromMachineAuto();
    return;
  }

  if (info.interactType === 'receptionDesk') {
    if (collectDeskPrintedSlip()) return;
    if (state.activeCoffeeOrder && state.activeCoffeeOrder.status === 'carrying') {
      placeCarriedCoffeeOnDeskAuto();
      return;
    }
    const deskCust = getActiveDeskCustomer();
    if (deskCust && deskCust.atDeskFront) {
      triggerOrTalkToDeskCustomer();
    }
    return;
  }

  if (info.interactType === 'customerClick') {
    const cust = state.floorCustomers.find(c => c.id === info.customerId);
    if (!cust) return;
    const activeDesk = getActiveDeskCustomer();
    if (cust.stage === 'deskQueue' && cust.atDeskFront && (!activeDesk || activeDesk.id === cust.id)) {
      sfxClick();
      if (!cust.requestTriggered) {
        triggerCustomerRequest(cust);
      } else {
        state.inspectedCustomerId = cust.id;
        if (state.pcFocused) {
          state.pcPanYaw = 0.72;
          state.pcPanPitch = -0.04;
        }
        syncRpgDialogueDom();
      }
    }
  }
});

function updateCustomerAI(dt, elapsed) {
  const speed = 3.35;
  const deskFrontX = REC_X - 1.55;
  const deskFrontZ = REC_Z + 0.1;
  const kioskX = -5.2;
  const kioskZ = -10.1;
  const coffeeFrontX = COFFEE_X - 1.25;
  const coffeeFrontZ = COFFEE_Z + 0.9;

  for (let i = state.floorCustomers.length - 1; i >= 0; i--) {
    const c = state.floorCustomers[i];
    const pos = c.rig.grp.position;
    let moving = false;

    function moveToward(tx, tz) {
      const dx = tx - pos.x;
      const dz = tz - pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.14) {
        moving = true;
        const step = Math.min(dist, speed * dt);
        pos.x += (dx / dist) * step;
        pos.z += (dz / dist) * step;
        c.rig.grp.rotation.y = Math.atan2(-dx, -dz);
        return false;
      }
      return true;
    }

    if (c.stage === 'entering') {
      if (moveToward(0, -3.5)) {
        if (c.channel === 'desk') {
          c.stage = 'deskQueue';
          c.queueJoinedAt = Date.now() + i;
          c.atDeskFront = false;
        } else if (c.channel === 'kiosk') {
          c.stage = 'toKiosk';
        } else {
          c.stage = 'toSlot';
        }
      }
    } else if (c.stage === 'deskQueue') {
      const queue = getDeskQueueCustomers();
      const qIdx = Math.max(0, queue.findIndex(q => q.id === c.id));
      const targetX = deskFrontX + qIdx * 1.15;
      const targetZ = deskFrontZ + qIdx * 1.35;

      const arrivedSpot = moveToward(targetX, targetZ);
      if (arrivedSpot) {
        const dxD = REC_X - pos.x;
        const dzD = REC_Z - pos.z;
        c.rig.grp.rotation.y = Math.atan2(-dxD, -dzD);

        if (qIdx === 0 && !c.atDeskFront) {
          c.atDeskFront = true;
          state.activeDeskCustomerId = c.id;
          if (!state.inspectedCustomerId) {
            state.inspectedCustomerId = c.id;
          }
          if (c.requestTriggered && c.lockedRequest) {
            initializeFlowForRequest(c, c.lockedRequest);
          } else {
            state.pcActiveTab = 'checkin';
            logStaffNotification(
              'CUSTOMER AT DESK',
              `${getCustomerDisplayLabel(c)} is at the desk — click them to trigger their request.`,
              'amber'
            );
          }
          updateHud();
        }
      }

      if (c.atDeskFront && c.requestTriggered && !c.lockedRequest) {
        if (c.forcedCategory) {
          c.lockedRequest = c.forcedCategory;
          initializeFlowForRequest(c, c.lockedRequest);
          updateHud();
        } else {
          c.requestCycleTimer -= dt;
          if (c.requestCycleTimer <= 0) {
            c.requestCycleTimer = 0.24;
            c.requestCycleIndex++;
            if (c.requestCycleIndex >= 6) {
              c.lockedRequest = REQUEST_CYCLE_OPTIONS[c.requestCycleIndex % REQUEST_CYCLE_OPTIONS.length];
              initializeFlowForRequest(c, c.lockedRequest);
              updateHud();
            }
          }
        }
      }

      if (c.atDeskFront && c.lockedRequest === 'Hot Drink' && !c.lockedDrink) {
        c.drinkCycleTimer -= dt;
        if (c.drinkCycleTimer <= 0) {
          c.drinkCycleTimer = 0.22;
          c.drinkCycleIndex++;
          if (c.drinkCycleIndex >= 6) {
            c.lockedDrink = COFFEE_MENU[c.drinkCycleIndex % COFFEE_MENU.length].name;
            updateHud();
          }
        }
      }
    } else if (c.stage === 'fetchingCoffee') {
      if (moveToward(deskFrontX, deskFrontZ)) {
        c.rig.grp.rotation.y = Math.atan2(REC_X - pos.x, REC_Z - pos.z);
        c.holdingCup = true;
        c.stage = 'drinkingCoffee';
        c.drinkingTimer = 2.6;
        if (state.activeCoffeeOrder && state.activeCoffeeOrder.customerId === c.id) {
          state.activeCoffeeOrder.status = 'served';
        }
        updateHud();
      }
    } else if (c.stage === 'drinkingCoffee') {
      c.drinkingTimer -= dt;
      if (c.drinkingTimer <= 0) {
        c.holdingCup = false;
        c.requestFulfilled = true;
        c.atDeskFront = false;
        c.stage = 'leaving';
        releaseSlotForCustomer(c.id, c.slotNumber);
        const doneMsg = `${c.name} finished their coffee`;
        logStaffNotification('DRINK COMPLETE', `${doneMsg}.`, 'green');
        advanceDeskQueueIfNeeded(c.id, doneMsg);
        updateHud();
      }
    } else if (c.stage === 'toKiosk') {
      if (moveToward(kioskX, kioskZ)) {
        c.rig.grp.rotation.y = 0;
        c.timer += dt;
        refreshKioskScreens();
        if (c.timer >= 1.5) {
          c.holdingSlip = true;
          c.stage = 'toSlot';
          c.timer = 0;
          refreshKioskScreens();
          updateHud();
        }
      }
    } else if (c.stage === 'toSlot') {
      const slotObj = SLOT_COORDS.find(s => s.id === c.slotNumber) || SLOT_COORDS[1];
      if (moveToward(slotObj.seatX, slotObj.seatZ)) {
        c.rig.grp.rotation.y = 0;
        c.holdingSlip = false;
        c.holdingPhone = false;
        c.rig.heldPhone.visible = false;
        c.stage = 'playingSlot';
        c.timer = 0;

        const chLabel = c.channel === 'mobile' ? 'MOBILE' : (c.channel === 'desk' ? 'RECEPTION' : 'KIOSK');
        const seatedProf = { ...c.profile };
        c.seatedProfile = seatedProf;

        state.slotOccupants[c.slotNumber] = {
          customerId: c.id,
          customerName: c.name,
          isGuest: isAnonymousGuestCustomer(c),
          pin: c.pin,
          unlockedByPin: true,
          pinVerifiedAtMachine: true,
          faceCheckResolved: false,
          sourceChannel: chLabel,
          checkedInProfile: { ...seatedProf },
          seatedProfile: seatedProf
        };
        state.slotReservations[c.slotNumber] = c.id;

        state.pendingSlotTasks.unshift({
          id: 'task_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
          customerId: c.id,
          customerName: c.name,
          isGuest: isAnonymousGuestCustomer(c),
          slotNumber: c.slotNumber,
          pin: c.pin,
          sourceChannel: chLabel,
          checkedInProfile: { ...seatedProf },
          resolved: false,
          outcome: null
        });

        logStaffNotification(
          'PIN UNLOCKED AT SLOT',
          `${getCustomerDisplayLabel(c)} unlocked Slot #0${c.slotNumber} using PIN ${c.pin} (${chLabel}) — check in Tasks.`,
          'amber'
        );
        updateHud();
      }
    } else if (c.stage === 'walkingToSwapSlot') {
      const slotObj = SLOT_COORDS.find(s => s.id === c.slotNumber) || SLOT_COORDS[1];
      if (moveToward(slotObj.seatX, slotObj.seatZ)) {
        c.rig.grp.rotation.y = 0;
        c.stage = 'playingSlot';
        c.timer = 0;

        const occ = state.slotOccupants[c.slotNumber];
        const refProfile = (occ && occ.checkedInProfile) ? occ.checkedInProfile : (c.checkedInProfile || c.profile);
        const refIsGuest = occ ? Boolean(occ.isGuest) : false;

        state.slotOccupants[c.slotNumber] = {
          customerId: c.id,
          customerName: c.name,
          isGuest: refIsGuest,
          pin: c.pin,
          unlockedByPin: true,
          pinVerifiedAtMachine: true,
          faceCheckResolved: false,
          sourceChannel: 'KIOSK (SEAT SWAP)',
          checkedInProfile: { ...refProfile },
          seatedProfile: { ...c.profile },
          mismatch: true
        };

        state.pendingSlotTasks.unshift({
          id: 'task_swap_' + Date.now(),
          customerId: c.id,
          customerName: c.name,
          isGuest: refIsGuest,
          slotNumber: c.slotNumber,
          pin: c.pin,
          sourceChannel: 'KIOSK (SEAT SWAP)',
          checkedInProfile: { ...refProfile },
          resolved: false,
          outcome: null
        });

        logStaffNotification(
          'SEAT SWAP DETECTED',
          `Different person (${c.name}) is now seated at Slot #0${c.slotNumber} under PIN ${c.pin} — check Tasks!`,
          'red'
        );
        updateHud();
      }
    } else if (c.stage === 'playingSlot') {
      c.timer += dt;
      const cab = slotCabinets.find(sc => sc.slotNumber === c.slotNumber);
      if (cab && Math.random() < dt * 3.5) {
        cab.reelIndices = [
          Math.floor(Math.random() * REEL_SYMBOLS.length),
          Math.floor(Math.random() * REEL_SYMBOLS.length),
          Math.floor(Math.random() * REEL_SYMBOLS.length)
        ];
        drawSlotCabinetCanvas(cab);
      }

      if (c.willSwapAfterUnlock && !c.swapTriggered && c.timer >= 3.2) {
        c.swapTriggered = true;
        const swapProf = c.swapCompanionProfile || PERSON_PROFILES.dave;
        c.stage = 'leaving';
        spawnFloorSwapCompanion(c.slotNumber, c.pin, c.profile, swapProf, c.id);
        updateHud();
      } else if (!c.willSwapAfterUnlock && c.timer >= 5.5) {
        c.stage = 'leaving';
        releaseSlotForCustomer(c.id, c.slotNumber);

        if (c.willPlayWinAndReturnEvoucher) {
          c.willPlayWinAndReturnEvoucher = false;
          c.returningWithEvoucher = true;
          c.requestFulfilled = false;
          c.requestTriggered = true;
          c.lockedRequest = 'eVoucher Payout';
          c.forcedCategory = 'eVoucher Payout';
          c.atDeskFront = false;
          c.stage = 'deskQueue';
          c.queueJoinedAt = Date.now() + 50;

          let memRec = state.registeredMembers.find(m => m.id === c.memberRecordId || m.profile?.key === c.profile?.key);
          if (!memRec) {
            memRec = createMemberRecordFromProfile(c.profile, '11:15:00', true);
            state.registeredMembers.unshift(memRec);
          }
          memRec.balancePounds = 200.00;
          const termStr = String(c.slotNumber || 2).padStart(2, '0');
          const cTime = nowTime();
          memRec.evoucher = {
            amountPounds: 200.00,
            terminalNumber: c.slotNumber || 2,
            terminalLabel: `Terminal #${termStr}`,
            cashoutTime: cTime,
            cardholderName: memRec.name,
            status: 'Ready for Verification'
          };
          memRec.transactions.unshift({
            id: `${memRec.id}_tx_win_${Date.now()}`,
            time: cTime,
            type: 'Slot Win & eVoucher Cashout',
            terminal: `Terminal #${termStr}`,
            detail: `Won £100.00 on top of £100.00 card deposit; cashed out £200.00 eVoucher on Terminal #${termStr}.`,
            amount: '£200.00',
            status: 'eVoucher Issued'
          });
          logStaffNotification(
            'EVOUCHER CASHOUT — JOINING DESK QUEUE',
            `${memRec.name} won £100.00 on Terminal #${termStr} (total £200.00 eVoucher cashed out at ${cTime}) and is heading back to the reception queue.`,
            'amber'
          );
          updateHud();
        } else {
          updateHud();
        }
      }
    } else if (c.stage === 'leaving') {
      if (moveToward(0, 7.5)) {
        scene.remove(c.rig.grp);
        state.floorCustomers.splice(i, 1);
      }
    }

    // Articulated walk + subtle breathing/idle animation
    if (moving) {
      c.walkPhase += dt * 11;
      const swing = Math.sin(c.walkPhase) * 0.65;
      c.rig.lLegP.rotation.x = swing;
      c.rig.rLegP.rotation.x = -swing;
      c.rig.lKneeP.rotation.x = Math.max(0, -swing * 0.55);
      c.rig.rKneeP.rotation.x = Math.max(0, swing * 0.55);
      c.rig.lArmP.rotation.x = -swing * 0.55;
      c.rig.lElbowP.rotation.x = -0.25;
      if (!c.holdingCup && !c.holdingSlip && !c.holdingPhone) {
        c.rig.rArmP.rotation.x = swing * 0.55;
        c.rig.rElbowP.rotation.x = -0.25;
      }
      c.rig.torsoGroup.position.y = 1.38 + Math.abs(Math.sin(c.walkPhase)) * 0.04;
    } else {
      const breath = Math.sin(elapsed * 2.2 + i) * 0.015;
      c.rig.torsoGroup.position.y = 1.38 + breath;
      c.rig.lLegP.rotation.x = 0;
      c.rig.rLegP.rotation.x = 0;
      c.rig.lKneeP.rotation.x = 0;
      c.rig.rKneeP.rotation.x = 0;
      c.rig.lArmP.rotation.x = breath * 2.5;
      c.rig.lElbowP.rotation.x = -0.18;
      if (!c.holdingCup && !c.holdingSlip && !c.holdingPhone) {
        c.rig.rArmP.rotation.x = -breath * 2.5;
        c.rig.rElbowP.rotation.x = -0.18;
      }
    }

    if (c.holdingCup) {
      animateSteamPuffs(c.rig.heldCup.steamPuffs, dt);
    }
  }
}

const clock = new THREE.Clock();
let elapsedTime = 0;
let minimapTick = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsedTime += dt;

  const g = state.guestCheckIn;
  if (g.burstRunning) {
    g.burstTimer -= dt;
    if (g.burstTimer <= 0) {
      g.burstTicksRemaining--;
      g.burstTimer = 0.14;
      if (g.burstTicksRemaining <= 0) {
        finishGuestPhotoBurst();
      } else {
        drawReceptionPcScreen();
      }
    }
  }

  const f = state.selfExcludeFlow;
  if (f.deciding) {
    f.decideTimer -= dt;
    if (f.decideTimer <= 0) {
      f.decideTicksLeft--;
      f.decideTimer = 0.14;
      if (f.decideTicksLeft <= 0) {
        f.deciding = false;
        f.customerAnswer = (f.decideIndex === 0);
        drawReceptionPcScreen();
        syncRpgDialogueDom();
      } else {
        f.decideIndex = f.decideIndex === 0 ? 1 : 0;
        syncRpgDialogueDom();
      }
    }
  }

  const regFlow = state.memberRegFlow;
  if (regFlow.replyingDetails) {
    regFlow.replyTimer -= dt;
    if (regFlow.replyTimer <= 0) {
      const cust = state.floorCustomers.find(c => c.id === regFlow.customerId) || getActiveDeskCustomer();
      advanceMemberRegReplyStep(regFlow, cust);
    }
  }
  if (regFlow.photoBurstRunning) {
    regFlow.photoBurstTimer -= dt;
    if (regFlow.photoBurstTimer <= 0) {
      regFlow.photoBurstTicks--;
      regFlow.photoBurstTimer = 0.14;
      if (regFlow.photoBurstTicks <= 0) {
        finishMemberRegPhotoAndCheck();
      } else {
        drawReceptionPcScreen();
      }
    }
  }
  if (regFlow.idRouletteRunning) {
    regFlow.idRouletteTimer -= dt;
    if (regFlow.idRouletteTimer <= 0) {
      regFlow.idRouletteTicksLeft--;
      regFlow.idRouletteTimer = 0.14;
      if (regFlow.idRouletteTicksLeft <= 0) {
        regFlow.customerAnswer = (regFlow.idRouletteIndex === 0);
        finishRegistrationIdRoulette();
        syncRpgDialogueDom();
      } else {
        regFlow.idRouletteIndex = regFlow.idRouletteIndex === 0 ? 1 : 0;
        syncRpgDialogueDom();
      }
    }
  } else if (regFlow.deciding) {
    regFlow.decideTimer -= dt;
    if (regFlow.decideTimer <= 0) {
      regFlow.decideTicksLeft--;
      regFlow.decideTimer = 0.14;
      if (regFlow.decideTicksLeft <= 0) {
        regFlow.deciding = false;
        regFlow.customerAnswer = (regFlow.decideIndex === 0);
        drawReceptionPcScreen();
        syncRpgDialogueDom();
      } else {
        regFlow.decideIndex = regFlow.decideIndex === 0 ? 1 : 0;
        syncRpgDialogueDom();
      }
    }
  }

  const ord = state.activeCoffeeOrder;
  if (ord && ord.status === 'pouring') {
    ord.pourTimer -= dt;
    ord.pourProgress = THREE.MathUtils.clamp(1 - ord.pourTimer / 1.15, 0.12, 1);
    machineCup3D.cupLiquid.scale.y = Math.max(0.15, ord.pourProgress);
    if (ord.pourTimer <= 0) {
      ord.status = 'readyAtMachine';
      ord.pourProgress = 1;
      logStaffNotification('DRINK READY', `${ord.drinkName} is ready on the coffee machine tray!`, 'green');
      updateHud();
    }
  }
  if (ord && ord.status === 'readyAtMachine') {
    animateSteamPuffs(machineCup3D.steamPuffs, dt);
  }
  if (ord && ord.status === 'carrying') {
    animateSteamPuffs(playerRig.heldCup.steamPuffs, dt);
  }
  if (ord && ord.status === 'onDesk') {
    animateSteamPuffs(deskCup3D.steamPuffs, dt);
  }

  state.doorProgress = THREE.MathUtils.lerp(state.doorProgress, state.doorsOpen ? 1 : 0, dt * 8);
  doorLeft.position.x = -1.45 - state.doorProgress * 2.25;
  doorRight.position.x = 1.45 + state.doorProgress * 2.25;

  const turnSpeed = 2.05;
  if (keys['a'] || keys['arrowleft'] || virtualMove.turnLeft) {
    if (state.pcFocused) {
      state.pcPanYaw = THREE.MathUtils.clamp(state.pcPanYaw + turnSpeed * 0.72 * dt, -1.35, 1.35);
    } else {
      player.rotation.y += turnSpeed * dt;
    }
  }
  if (keys['d'] || keys['arrowright'] || virtualMove.turnRight) {
    if (state.pcFocused) {
      state.pcPanYaw = THREE.MathUtils.clamp(state.pcPanYaw - turnSpeed * 0.72 * dt, -1.35, 1.35);
    } else {
      player.rotation.y -= turnSpeed * dt;
    }
  }

  if (Math.abs(lookJoyX) > 0.04 || Math.abs(lookJoyY) > 0.04) {
    if (state.pcFocused) {
      state.pcPanYaw = THREE.MathUtils.clamp(state.pcPanYaw - lookJoyX * 2.1 * dt, -1.35, 1.35);
      state.pcPanPitch = THREE.MathUtils.clamp(state.pcPanPitch - lookJoyY * 1.4 * dt, -0.45, 0.45);
    } else {
      player.rotation.y -= lookJoyX * 2.3 * dt;
      camPitch = THREE.MathUtils.clamp(camPitch - lookJoyY * 1.6 * dt, -0.45, 0.65);
    }
  }

  let moveInput = 0;
  if (keys['w'] || keys['arrowup'] || virtualMove.forward) moveInput += 1;
  if (keys['s'] || keys['arrowdown'] || virtualMove.backward) moveInput -= 1;

  if (moveInput !== 0 && state.pcFocused) {
    exitPcView();
  }

  let playerMoving = false;
  if (moveInput !== 0) {
    playerMoving = true;
    const walkSpeed = 6.2;
    const fwdX = -Math.sin(player.rotation.y);
    const fwdZ = -Math.cos(player.rotation.y);
    const nextX = THREE.MathUtils.clamp(player.position.x + fwdX * moveInput * walkSpeed * dt, -15.2, 15.2);
    const nextZ = THREE.MathUtils.clamp(player.position.z + fwdZ * moveInput * walkSpeed * dt, -26.5, 25.0);
    player.position.x = nextX;
    player.position.z = nextZ;

    playerRig.walkPhase += dt * 12;
    const sw = Math.sin(playerRig.walkPhase) * 0.65;
    playerRig.lLegP.rotation.x = sw;
    playerRig.rLegP.rotation.x = -sw;
    playerRig.lKneeP.rotation.x = Math.max(0, -sw * 0.55);
    playerRig.rKneeP.rotation.x = Math.max(0, sw * 0.55);
    playerRig.lArmP.rotation.x = -sw * 0.55;
    playerRig.lElbowP.rotation.x = -0.25;
    if (!state.activeCoffeeOrder || state.activeCoffeeOrder.status !== 'carrying') {
      playerRig.rArmP.rotation.x = sw * 0.55;
      playerRig.rElbowP.rotation.x = -0.25;
    }
    playerRig.torsoGroup.position.y = 1.38 + Math.abs(Math.sin(playerRig.walkPhase)) * 0.04;
  } else {
    const pBreath = Math.sin(elapsedTime * 2.2) * 0.015;
    playerRig.torsoGroup.position.y = 1.38 + pBreath;
    playerRig.lLegP.rotation.x = 0;
    playerRig.rLegP.rotation.x = 0;
    playerRig.lKneeP.rotation.x = 0;
    playerRig.rKneeP.rotation.x = 0;
    playerRig.lArmP.rotation.x = pBreath * 2.5;
    playerRig.lElbowP.rotation.x = -0.18;
    if (!state.activeCoffeeOrder || state.activeCoffeeOrder.status !== 'carrying') {
      playerRig.rArmP.rotation.x = -pBreath * 2.5;
      playerRig.rElbowP.rotation.x = -0.18;
    }
  }

  // Auto-collect coffee at machine & auto-place on desk counter when staff walks into range
  if (state.activeCoffeeOrder && state.activeCoffeeOrder.status === 'readyAtMachine') {
    if (Math.hypot(player.position.x - coffeeFrontX, player.position.z - coffeeFrontZ) < 2.25) {
      collectCoffeeFromMachineAuto();
    }
  }
  if (state.activeCoffeeOrder && state.activeCoffeeOrder.status === 'carrying') {
    if (Math.hypot(player.position.x - deskFrontX, player.position.z - deskFrontZ) < 2.25) {
      placeCarriedCoffeeOnDeskAuto();
    }
  }

  state.floorSpawnTimer -= dt;
  const maxActive = 3;
  if (state.floorSpawnTimer <= 0 && state.floorCustomers.length < maxActive && getUnreservedSlotNumber() !== null) {
    spawnCustomer();
    state.floorSpawnTimer = 7.5;
  }

  updateCustomerAI(dt, elapsedTime);

  if (state.pcFocused) {
    const monitorWorldPos = new THREE.Vector3();
    pcScreen.getWorldPosition(monitorWorldPos);
    const camPos = new THREE.Vector3(monitorWorldPos.x - 1.48, monitorWorldPos.y + 0.14, monitorWorldPos.z + 0.12);
    camera.position.lerp(camPos, 1 - Math.exp(-14 * dt));

    const lookDist = 4.2;
    const baseYaw = Math.PI / 2;
    const yaw = baseYaw + state.pcPanYaw;
    const target = new THREE.Vector3(
      camera.position.x + Math.sin(yaw) * lookDist,
      camera.position.y + Math.sin(state.pcPanPitch) * lookDist,
      camera.position.z + Math.cos(yaw) * lookDist
    );
    camera.lookAt(target);
  } else {
    const totalYaw = player.rotation.y + camYawOffset;
    const dist = 5.4;
    const height = 3.55;
    const targetCamPos = new THREE.Vector3(
      player.position.x + Math.sin(totalYaw) * dist,
      player.position.y + height + Math.sin(camPitch) * 2.2,
      player.position.z + Math.cos(totalYaw) * dist
    );
    camera.position.lerp(targetCamPos, 1 - Math.exp(-12 * dt));
    camera.lookAt(player.position.x, player.position.y + 1.55, player.position.z);
  }

  minimapTick += dt;
  if (minimapTick >= 0.08) {
    minimapTick = 0;
    drawMinimap();
  }

  renderer.render(scene, camera);
}

const minimapCanvas = document.getElementById('minimapCanvas');
const minimapCtx = minimapCanvas.getContext('2d');

function drawMinimap() {
  const ctx = minimapCtx;
  const w = minimapCanvas.width;
  const h = minimapCanvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = '#070d19';
  ctx.fillRect(0, 0, w, h);

  function toMapX(wx) { return THREE.MathUtils.clamp((wx + 18) / 36 * (w - 16) + 8, 6, w - 6); }
  function toMapY(wz) { return THREE.MathUtils.clamp((wz + 32) / 60 * (h - 16) + 8, 6, h - 6); }

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(toMapX(-17), toMapY(-30), toMapX(17) - toMapX(-17), toMapY(0) - toMapY(-30));

  ctx.fillStyle = 'rgba(20, 83, 45, 0.55)';
  ctx.fillRect(toMapX(-17), toMapY(8), toMapX(17) - toMapX(-17), toMapY(28) - toMapY(8));

  SLOT_COORDS.forEach(s => {
    const occ = state.slotOccupants[s.id];
    ctx.fillStyle = occ ? '#10b981' : '#f59e0b';
    ctx.fillRect(toMapX(s.x) - 3.5, toMapY(s.z) - 3.5, 7, 7);
  });

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(toMapX(REC_X) - 5, toMapY(REC_Z) - 2.5, 10, 5);

  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(toMapX(COFFEE_X), toMapY(COFFEE_Z), 3, 0, Math.PI * 2);
  ctx.fill();

  state.floorCustomers.forEach(c => {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(toMapX(c.rig.grp.position.x), toMapY(c.rig.grp.position.z), 3, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(toMapX(player.position.x), toMapY(player.position.z), 3.8, 0, Math.PI * 2);
  ctx.fill();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

clearTimeoutsList();
clearFloorCustomers();
spawnCustomer('desk', 'Member Registration', PERSON_PROFILES.rory, { preferredSlot: 2 });
spawnCustomer('desk', 'Member Check-In & Top-Up', PERSON_PROFILES.dave, { preferredSlot: 3 });
spawnCustomer('kiosk', null, PERSON_PROFILES.nadia, { preferredSlot: 1 });
updateHud();
animate();
