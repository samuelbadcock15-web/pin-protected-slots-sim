/* penumbra-os.js */
let audioCtx = null;
function getAudioContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

window.addEventListener('pointerdown', () => { getAudioContext(); }, { once: true });
window.addEventListener('keydown', () => { getAudioContext(); }, { once: true });

function playTone(freq, type = 'sine', duration = 0.14, gainVal = 0.08) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {}
}

function sfxSuccess() { playTone(587.33, 'triangle', 0.12); setTimeout(() => playTone(880, 'triangle', 0.2), 90); }
function sfxBlocked() { playTone(180, 'sawtooth', 0.22, 0.1); setTimeout(() => playTone(135, 'sawtooth', 0.28, 0.1), 130); }
function sfxClick() { playTone(520, 'sine', 0.06, 0.05); }
function sfxShutter() { playTone(1150, 'square', 0.05, 0.06); setTimeout(() => playTone(640, 'triangle', 0.08, 0.05), 45); }
function sfxPour() {
  playTone(230, 'sawtooth', 0.24, 0.06);
  setTimeout(() => playTone(310, 'triangle', 0.24, 0.06), 190);
  setTimeout(() => playTone(420, 'sine', 0.28, 0.06), 380);
}
function sfxPinBeep() {
  playTone(980, 'square', 0.05, 0.05);
  setTimeout(() => playTone(1180, 'square', 0.05, 0.05), 80);
  setTimeout(() => playTone(1320, 'square', 0.05, 0.05), 160);
  setTimeout(() => playTone(1560, 'triangle', 0.12, 0.07), 240);
}

const STAFF_NAME = 'Kalean Vex';
const DATE_OPENED_STR = '10/12/2026';

const REQUEST_CYCLE_OPTIONS = [
  'Member Registration',
  'Member Check-In & Top-Up',
  'Hot Drink',
  'Guest Check-In',
  'Self-Exclude'
];

const POST_COFFEE_FOLLOWUP_OPTIONS = [
  'Guest Check-In',
  'Member Check-In & Top-Up',
  'Member Registration'
];

const COFFEE_MENU = [
  { id: 'espresso', name: 'Double Espresso', shortBtn: 'ESPRESSO', icon: '☕', color: 0x3b1d0e },
  { id: 'latte', name: 'Caramel Latte', shortBtn: 'LATTE', icon: '🥛', color: 0xd97706 },
  { id: 'cappuccino', name: 'Foam Cappuccino', shortBtn: 'CAPPUCCINO', icon: '☁️', color: 0xfef3c7 },
  { id: 'americano', name: 'Black Americano', shortBtn: 'AMERICANO', icon: '🖤', color: 0x1c1917 },
  { id: 'mocha', name: 'Choc Mocha', shortBtn: 'MOCHA', icon: '🍫', color: 0x78350f },
  { id: 'hotchoc', name: 'Hot Chocolate', shortBtn: 'HOT CHOC', icon: '🍫', color: 0xf59e0b }
];

const SLOT_COORDS = [
  { id: 1, x: -6.2, z: -28.8, seatX: -6.2, seatZ: -27.2 },
  { id: 2, x: -2.0, z: -28.8, seatX: -2.0, seatZ: -27.2 },
  { id: 3, x: 2.0, z: -28.8, seatX: 2.0, seatZ: -27.2 },
  { id: 4, x: 6.2, z: -28.8, seatX: 6.2, seatZ: -27.2 }
];

const PERSON_PROFILES = {
  sam: {
    key: 'sam',
    name: 'Sam Badcock',
    shortName: 'Sam Badcock',
    username: 'sam.badcock',
    memberNumber: 'MEM-204',
    dob: '14/08/1994',
    dobPin: '14081994',
    phone: '07700 900204',
    email: 'sam.badcock@example.co.uk',
    depositLimit: 'None',
    openedVia: 'Reception',
    staffName: STAFF_NAME,
    dateOpened: '10/12/2026',
    timeOpened: '09:42:18',
    skinHex: 0xfdba74,
    hairHex: 0x1d4ed8,
    eyeHex: 0x2563eb,
    eyeLabel: 'Blue Eyes',
    markType: 'freckles',
    markHex: 0x9a3412,
    markLabel: 'Amber Freckles',
    facialHair: 'Clean-Shaven',
    jacketHex: 0x0284c7,
    hasCap: false
  },
  dave: {
    key: 'dave',
    name: 'Dave Miller',
    shortName: 'Dave Miller',
    username: 'dave.miller',
    memberNumber: 'MEM-409',
    dob: '29/03/1989',
    dobPin: '29031989',
    phone: '07700 900409',
    email: 'dave.miller@example.co.uk',
    depositLimit: 'None',
    openedVia: 'Reception',
    staffName: STAFF_NAME,
    dateOpened: '10/12/2026',
    timeOpened: '10:08:51',
    skinHex: 0xd99b66,
    hairHex: 0x78350f,
    eyeHex: 0x15803d,
    eyeLabel: 'Green Eyes',
    markType: 'mole',
    markHex: 0x451a03,
    markLabel: 'Dark Chin Mole',
    facialHair: 'Short Stubble',
    jacketHex: 0x10b981,
    hasCap: true
  },
  rory: {
    key: 'rory',
    name: 'Rory Quinn',
    shortName: 'Rory Quinn',
    username: 'rory.quinn',
    memberNumber: 'MEM-619',
    dob: '07/11/1992',
    dobPin: '07111992',
    phone: '07700 900619',
    email: 'rory.quinn@example.co.uk',
    depositLimit: 'None',
    openedVia: 'Reception',
    staffName: STAFF_NAME,
    dateOpened: '10/12/2026',
    timeOpened: '10:27:09',
    skinHex: 0xfde68a,
    hairHex: 0xd97706,
    eyeHex: 0x7c3aed,
    eyeLabel: 'Violet-Hazel Eyes',
    markType: 'scar',
    markHex: 0x0ea5e9,
    markLabel: 'Cyan Brow Scar',
    facialHair: 'Goatee',
    jacketHex: 0x7c3aed,
    hasCap: false
  },
  nadia: {
    key: 'nadia',
    name: 'Nadia Patel',
    shortName: 'Nadia Patel',
    username: 'nadia.patel',
    memberNumber: 'MEM-308',
    dob: '19/05/1996',
    dobPin: '19051996',
    phone: '07700 900308',
    email: 'nadia.patel@example.co.uk',
    depositLimit: 'None',
    openedVia: 'Reception',
    staffName: STAFF_NAME,
    dateOpened: '10/12/2026',
    timeOpened: '11:04:33',
    skinHex: 0xb46936,
    hairHex: 0x090d16,
    eyeHex: 0x059669,
    eyeLabel: 'Emerald Eyes',
    markType: 'spot',
    markHex: 0xf59e0b,
    markLabel: 'Gold Cheek Spot',
    facialHair: 'None',
    jacketHex: 0xe11d48,
    hasCap: false
  },
  liam: {
    key: 'liam',
    name: 'Liam Brooks',
    shortName: 'Liam Brooks',
    username: 'liam.brooks',
    memberNumber: 'MEM-112',
    dob: '04/02/1991',
    dobPin: '04021991',
    phone: '07700 900112',
    email: 'liam.brooks@example.co.uk',
    depositLimit: 'None',
    openedVia: 'Reception',
    staffName: STAFF_NAME,
    dateOpened: '10/12/2026',
    timeOpened: '08:55:12',
    skinHex: 0xf5c28b,
    hairHex: 0x451a03,
    eyeHex: 0x0284c7,
    eyeLabel: 'Sky Eyes',
    markType: 'none',
    markHex: 0x64748b,
    markLabel: 'No Mark',
    facialHair: 'Short Stubble',
    jacketHex: 0x334155,
    hasCap: false
  }
};

function createMemberRecordFromProfile(p, overrideTime = '11:15:00', preSeedHistory = false) {
  const id = `mem_rec_${p.key}_${Math.random().toString(36).slice(2, 5)}`;
  const rec = {
    id,
    name: p.name,
    username: p.username,
    memberNumber: p.memberNumber,
    dob: p.dob,
    phone: p.phone,
    email: p.email,
    depositLimit: p.depositLimit || 'None',
    openedVia: p.openedVia || 'Reception',
    staffName: STAFF_NAME,
    dateOpened: p.dateOpened || DATE_OPENED_STR,
    timeOpened: p.timeOpened || overrideTime,
    balancePounds: 0.00,
    photoRevealed: false,
    profile: { ...p, staffName: STAFF_NAME },
    evoucher: null,
    transactions: []
  };

  if (preSeedHistory) {
    rec.balancePounds = 100.00;
    rec.transactions.push({
      id: `${id}_tx_init`,
      time: '10:12:40',
      type: 'Card Top-Up',
      terminal: 'Reception Desk (Chip & PIN)',
      detail: '£100.00 card top-up processed at reception (No account limit set; card # not stored)',
      amount: '+£100.00',
      status: 'Completed'
    });
  }
  return rec;
}

function createInitialRegisteredMembers() {
  return [
    createMemberRecordFromProfile(PERSON_PROFILES.sam, '09:42:18', false),
    createMemberRecordFromProfile(PERSON_PROFILES.dave, '10:08:51', false)
  ];
}

function normalizeDigits(str) {
  return String(str || '').replace(/\D+/g, '');
}

function computeExcludedUntilText(durationStr) {
  const d = new Date(2026, 11, 11);
  const norm = String(durationStr || '').toLowerCase();
  if (norm.includes('24')) {
    d.setDate(d.getDate() + 1);
  } else if (norm.includes('6 month')) {
    d.setMonth(d.getMonth() + 6);
  } else if (norm.includes('5 year')) {
    d.setFullYear(d.getFullYear() + 5);
  } else if (norm.includes('indef')) {
    return 'an indefinite period';
  } else {
    d.setFullYear(d.getFullYear() + 1);
  }
  return d.toLocaleDateString('en-GB');
}

function findSelfExclusionMatch({ name = '', email = '', phone = '', dob = '', profile = null }) {
  const nName = String(name || profile?.name || '').trim().toLowerCase();
  const nEmail = String(email || profile?.email || '').trim().toLowerCase();
  const nPhone = normalizeDigits(phone || profile?.phone || '');
  const nDob = String(dob || profile?.dob || '').trim();
  const nKey = String(profile?.key || '').trim().toLowerCase();

  return state.selfExcludedCustomers.find(rec => {
    const recName = String(rec.name || '').trim().toLowerCase();
    const recEmail = String(rec.email || '').trim().toLowerCase();
    const recPhone = normalizeDigits(rec.phone || '');
    const recDob = String(rec.dob || '').trim();
    const recKey = String(rec.profile?.key || '').trim().toLowerCase();

    if (nEmail && recEmail && nEmail === recEmail) return true;
    if (nPhone && nPhone.length >= 6 && recPhone && nPhone === recPhone) return true;
    if (nName && recName && nName === recName && (!nDob || !recDob || nDob === recDob)) return true;
    if (nKey && recKey && nKey === recKey) return true;
    return false;
  }) || null;
}

function findCoolingOffMatch({ name = '', email = '', phone = '', dob = '', username = '', profile = null }) {
  const nName = String(name || profile?.name || '').trim().toLowerCase();
  const nUser = String(username || profile?.username || '').trim().toLowerCase();
  const nEmail = String(email || profile?.email || '').trim().toLowerCase();
  const nPhone = normalizeDigits(phone || profile?.phone || '');
  const nDob = String(dob || profile?.dob || '').trim();
  const nKey = String(profile?.key || '').trim().toLowerCase();

  return state.coolingOffCustomers.find(rec => {
    const recName = String(rec.name || '').trim().toLowerCase();
    const recUser = String(rec.username || '').trim().toLowerCase();
    const recEmail = String(rec.email || '').trim().toLowerCase();
    const recPhone = normalizeDigits(rec.phone || '');
    const recDob = String(rec.dob || '').trim();
    const recKey = String(rec.profile?.key || '').trim().toLowerCase();

    if (nEmail && recEmail && nEmail === recEmail) return true;
    if (nPhone && nPhone.length >= 6 && recPhone && nPhone === recPhone) return true;
    if (nUser && recUser && nUser === recUser) return true;
    if (nName && recName && nName === recName && (!nDob || !recDob || nDob === recDob)) return true;
    if (nKey && recKey && nKey === recKey) return true;
    return false;
  }) || null;
}

function blockGuestCheckInDueToExclusion(cust, matchedExclusion, contextLabel = 'Guest Check-In') {
  const who = cust?.name || matchedExclusion.name || 'Customer';
  const reason = `Blocked ${contextLabel} for ${who}: active self-exclusion on file (${matchedExclusion.duration}, logged via ${matchedExclusion.channel}).`;
  sfxBlocked();
  logStaffNotification('SELF-EXCLUSION MATCH BLOCKED GUEST', reason, 'red');
  state.pcActiveTab = 'excludedlist';

  if (cust) {
    cust.requestFulfilled = true;
    cust.atDeskFront = false;
    cust.stage = 'leaving';
    releaseSlotForCustomer(cust.id, cust.slotNumber);
    advanceDeskQueueIfNeeded(cust.id, reason);
  } else {
    returnPenumbraOsToNormalScreen(reason);
  }
  updateHud();
}

function blockDueToCoolingOff(cust, coolRec, contextLabel = 'Guest Check-In / Member Registration') {
  const who = cust?.name || coolRec.name || 'Customer';
  const reason = `Blocked ${contextLabel} for ${who}: 24-hour cooling-off lock active (logged ${coolRec.loggedAt} after declining self-exclusion T&Cs; expires ${coolRec.expiresAt}).`;
  sfxBlocked();
  logStaffNotification('24-HOUR COOLING-OFF LOCK BLOCK', reason, 'red');
  state.pcActiveTab = 'excludedlist';

  if (cust) {
    cust.requestFulfilled = true;
    cust.atDeskFront = false;
    cust.stage = 'leaving';
    releaseSlotForCustomer(cust.id, cust.slotNumber);
    advanceDeskQueueIfNeeded(cust.id, reason);
  } else {
    returnPenumbraOsToNormalScreen(reason);
  }
  updateHud();
}

function maskPhoneLastThree(phone) {
  const str = String(phone || '');
  if (!str) return '';
  if (str.length >= 3) {
    return str.slice(0, -3) + '***';
  }
  return '***';
}

function isAnonymousGuestCustomer(cust) {
  if (!cust) return false;
  return cust.lockedRequest === 'Guest Check-In' || (cust.accountType === 'guest' && cust.channel !== 'mobile');
}

function getCustomerDisplayLabel(cust) {
  if (!cust) return 'Customer';
  if (isAnonymousGuestCustomer(cust)) {
    return cust.guestLabel || 'Guest';
  }
  return cust.name;
}

function getCustomerShortLabel(cust) {
  if (!cust) return 'Customer';
  if (isAnonymousGuestCustomer(cust)) {
    return cust.guestLabel || 'Guest';
  }
  return cust.name.split(' ')[0];
}

function getProfileDisplayLabel(profile, isGuest = false) {
  if (isGuest) return 'Anonymous Guest';
  return profile && profile.shortName ? profile.shortName : 'Customer';
}

function createInitialExcludedRecords() {
  return [
    {
      id: 'ex_init_liam',
      name: 'Liam Brooks',
      username: 'liam.brooks',
      dob: '04/02/1991',
      phone: '07700 900112',
      email: 'liam.brooks@example.co.uk',
      duration: '1 year',
      excludedUntil: '11/12/2027',
      channel: 'Mobile Phone',
      staffName: null,
      loggedAt: '09:15:02',
      photoRevealed: false,
      unscrambling: false,
      unscrambleTimer: 0,
      profile: { ...PERSON_PROFILES.liam }
    }
  ];
}

const spawnTimeouts = [];
let currentRpgOptionHandlers = [];

function createFreshGuestCheckInState() {
  return {
    customerId: null,
    customerName: '',
    capturedProfile: null,
    greeted: false,
    photoReady: false,
    burstRunning: false,
    burstTicksRemaining: 0,
    burstTimer: 0,
    pinPrinted: false,
    printedPin: null,
    pinCollected: false,
    targetSlot: 2
  };
}

function createFreshSelfExcludeFlow() {
  return {
    customerId: null,
    isMember: null,
    askedMember: false,
    askedDetails: false,
    askedDuration: false,
    askedTerms: false,
    username: '',
    name: '',
    dob: '',
    phone: '',
    email: '',
    duration: '',
    termsShown: false,
    deciding: false,
    decideIndex: 0,
    decideTicksLeft: 0,
    decideTimer: 0,
    customerAnswer: null,
    agreedTerms: null,
    agreementPrinted: false,
    agreementCollected: false,
    gamCareGiven: false,
    coolingOffApplied: false,
    attemptedPivotRequest: null
  };
}

function createFreshMemberRegFlow() {
  return {
    customerId: null,
    askedDetails: false,
    replyingDetails: false,
    replyStep: 0,
    replyTimer: 0,
    photoBurstRunning: false,
    photoBurstTicks: 0,
    photoBurstTimer: 0,
    photoTaken: false,
    capturedProfile: null,
    name: '',
    dob: '',
    email: '',
    phone: '',
    conflictFound: false,
    conflictReason: '',
    askedIdAfterConflict: false,
    idRouletteRunning: false,
    idRouletteIndex: 0,
    idRouletteTicksLeft: 0,
    idRouletteTimer: 0,
    hasPhotoId: null,
    idPlacedOnDesk: false,
    excludedUntilLabel: '',
    conflictResolved: false,
    termsShown: false,
    deciding: false,
    decideIndex: 0,
    decideTicksLeft: 0,
    decideTimer: 0,
    customerAnswer: null,
    termsAccepted: null,
    offeredGuestFallback: false,
    guestDecisionResolved: false,
    createdMember: null,
    printedPin: null,
    postRegAskedAnythingElse: false,
    customerWantsCardDeposit: false
  };
}

function createFreshMemberTopUpFlow() {
  return {
    customerId: null,
    memberId: null,
    routeType: 'checkin',
    askedDetails: false,
    detailsPrefilled: false,
    profileOpened: false,
    addPaymentClicked: false,
    askedInsertCardPin: false,
    customerPinEntered: false,
    paymentProcessed: false,
    sessionPinIssued: null
  };
}

function createFreshEvoucherFlow() {
  return {
    customerId: null,
    memberId: null,
    returnedWithVoucherAndCard: false,
    askedMemberDetails: false,
    memberAgreedDetails: false,
    profileOpened: false,
    profileSubTab: 'home',
    photoUnscrambled: false,
    cardholderNameVerified: false,
    voucherVerified: false,
    processedPayout: false,
    paymentActionRef: null,
    wrapUpAsked: false,
    customerRepliedNoThanks: false,
    readyToLeave: false
  };
}

function resetGuestCheckInScreen(reason = 'Guest collected ticket and cleared desk') {
  const g = state.guestCheckIn;
  const hadActiveData = Boolean(
    g.customerId || g.capturedProfile || g.greeted || g.photoReady ||
    g.burstRunning || g.pinPrinted || g.printedPin
  );
  state.guestCheckIn = createFreshGuestCheckInState();
  if (hadActiveData) {
    logStaffNotification('CHECK-IN SCREEN RESET', `${reason} — returned Check In screen to ready state.`, 'info');
  }
}

function returnPenumbraOsToNormalScreen(reason = 'Customer cleared desk') {
  state.guestCheckIn = createFreshGuestCheckInState();
  state.selfExcludeFlow = createFreshSelfExcludeFlow();
  state.memberRegFlow = createFreshMemberRegFlow();
  state.memberTopUpFlow = createFreshMemberTopUpFlow();
  state.evoucherFlow = createFreshEvoucherFlow();
  state.chipPinState = {
    stage: 'idle',
    amountPounds: 100.00,
    memberName: ''
  };
  refreshChipPinScreen();
  if (typeof deskIdCardMesh !== 'undefined') {
    deskIdCardMesh.visible = false;
  }
  state.staffCheckModalStep = 'intro';
  state.pcActiveTab = 'checkin';
  state.inspectedCustomerId = null;
  logStaffNotification('PENUMBRA OS RESET', `${reason} — returned monitor to normal Check In screen; click next customer when ready.`, 'info');
}

const state = {
  pcFocused: false,
  pcPanYaw: 0,
  pcPanPitch: 0,
  pcActiveTab: 'checkin',
  selectedSlotId: 2,

  inspectedCustomerId: null,
  activeDeskCustomerId: null,
  activeCoffeeOrder: null,

  guestCheckIn: createFreshGuestCheckInState(),
  selfExcludeFlow: createFreshSelfExcludeFlow(),
  memberRegFlow: createFreshMemberRegFlow(),
  memberTopUpFlow: createFreshMemberTopUpFlow(),
  evoucherFlow: createFreshEvoucherFlow(),

  chipPinState: {
    stage: 'idle',
    amountPounds: 100.00,
    memberName: ''
  },

  memberSearch: {
    nameOrUser: '',
    memberNumber: '',
    dob: '',
    applied: false,
    matchedIds: null
  },
  openedMemberId: null,
  memberProfileTab: 'home',
  paymentActionCounter: 1,

  selfExcludedCustomers: createInitialExcludedRecords(),
  coolingOffCustomers: [],
  registeredMembers: createInitialRegisteredMembers(),

  pendingSlotTasks: [],
  staffCheckModalStep: 'intro',

  doorsOpen: true,
  doorProgress: 1,

  floorCustomers: [],
  floorSpawnTimer: 7.5,
  floorCustomerCounter: 1,
  deskCycleIndex: 0,
  slotReservations: { 1: null, 2: null, 3: null, 4: null },
  slotOccupants: { 1: null, 2: null, 3: null, 4: null },

  auditLogs: [
    {
      time: nowTime(),
      kind: 'Staff Notification',
      tag: 'PENUMBRA OS',
      msg: `Staff on duty: ${STAFF_NAME} • Chip & PIN terminal online • FIFO desk queue, 24h cooling-off lock, & self-exclusion ID roulette active.`,
      level: 'green'
    }
  ]
};

function nowTime() {
  return new Date().toTimeString().split(' ')[0];
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function logStaffNotification(tag, msg, level = 'info') {
  state.auditLogs.unshift({
    time: nowTime(),
    kind: 'Staff Notification',
    tag,
    msg: `[${STAFF_NAME}] ${msg}`,
    level
  });
}

function logPaymentAction(memberRec, amountStr, terminalLabel, note) {
  const refNum = state.paymentActionCounter++;
  const refLabel = `${DATE_OPENED_STR} – Payment Action ${refNum}`;
  state.auditLogs.unshift({
    time: nowTime(),
    kind: 'Payment Action',
    tag: refLabel,
    msg: `[Staff: ${STAFF_NAME}] ${memberRec.name} [${memberRec.memberNumber}] • ${amountStr} via ${terminalLabel} — ${note}`,
    level: 'green'
  });
  return refLabel;
}

function getUnresolvedSlotTasks() {
  return state.pendingSlotTasks.filter(t => !t.resolved);
}

function getDeskQueueCustomers() {
  return state.floorCustomers
    .filter(c => c.stage === 'deskQueue' && !c.requestFulfilled)
    .sort((a, b) => (a.queueJoinedAt || 0) - (b.queueJoinedAt || 0));
}

function getActiveDeskCustomer() {
  const queue = getDeskQueueCustomers();
  if (queue.length === 0) {
    state.activeDeskCustomerId = null;
    return null;
  }
  if (state.activeDeskCustomerId) {
    const current = queue.find(c => c.id === state.activeDeskCustomerId);
    if (current) return current;
  }
  const lead = queue[0];
  state.activeDeskCustomerId = lead.id;
  return lead;
}

function getWaitingDeskCustomers() {
  const active = getActiveDeskCustomer();
  return getDeskQueueCustomers().filter(c => !active || c.id !== active.id);
}

function getFilteredMembers() {
  const s = state.memberSearch;
  const qName = (s.nameOrUser || '').trim().toLowerCase();
  const qMem = (s.memberNumber || '').trim().toLowerCase();
  const qDob = (s.dob || '').trim().toLowerCase();

  if (!qName && !qMem && !qDob) {
    return state.registeredMembers;
  }

  return state.registeredMembers.filter(m => {
    const matchNameOrUser = !qName ||
      String(m.name || '').toLowerCase().includes(qName) ||
      String(m.username || '').toLowerCase().includes(qName);
    const matchMem = !qMem ||
      String(m.memberNumber || '').toLowerCase().includes(qMem);
    const matchDob = !qDob ||
      String(m.dob || '').toLowerCase().includes(qDob);
    return matchNameOrUser && matchMem && matchDob;
  });
}

function runMemberSearchFind() {
  sfxClick();
  const s = state.memberSearch;
  const matches = getFilteredMembers();
  s.applied = true;
  s.matchedIds = matches.map(m => m.id);
  logStaffNotification(
    'MEMBER SEARCH',
    `Search for [Name/User: "${s.nameOrUser || '*'}", Mem#: "${s.memberNumber || '*'}", DOB: "${s.dob || '*'}"] returned ${matches.length} member(s).`,
    matches.length > 0 ? 'green' : 'amber'
  );
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function clearMemberSearch() {
  sfxClick();
  state.memberSearch = {
    nameOrUser: '',
    memberNumber: '',
    dob: '',
    applied: false,
    matchedIds: null
  };
  state.openedMemberId = null;
  drawReceptionPcScreen();
}

function openMemberProfile(memberId) {
  const rec = state.registeredMembers.find(m => m.id === memberId);
  if (!rec) return;
  sfxClick();
  state.openedMemberId = rec.id;
  state.memberProfileTab = 'home';
  state.pcActiveTab = 'members';
  if (state.memberTopUpFlow.customerId) {
    state.memberTopUpFlow.memberId = rec.id;
    state.memberTopUpFlow.profileOpened = true;
  }
  if (state.evoucherFlow.customerId) {
    state.evoucherFlow.memberId = rec.id;
    state.evoucherFlow.profileOpened = true;
    state.evoucherFlow.profileSubTab = 'home';
  }
  logStaffNotification('MEMBER PROFILE OPENED', `Opened profile for ${rec.name} (${rec.memberNumber}) — Home & Transaction History ready.`, 'info');
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function toggleMemberListPortraitScramble(memberId) {
  const rec = state.registeredMembers.find(m => m.id === memberId);
  if (!rec) return;
  sfxClick();
  rec.photoRevealed = !rec.photoRevealed;
  logStaffNotification(
    rec.photoRevealed ? 'MEMBER PHOTO UNSCRAMBLED' : 'MEMBER PHOTO SCRAMBLED',
    `${rec.photoRevealed ? 'Unscrambled' : 'Scrambled'} portrait for ${rec.name} (${rec.memberNumber}).`,
    rec.photoRevealed ? 'green' : 'amber'
  );
  drawReceptionPcScreen();
}

function toggleOpenedProfilePortraitScramble(memberId) {
  const rec = state.registeredMembers.find(m => m.id === memberId);
  if (!rec) return;
  sfxClick();
  rec.photoRevealed = !rec.photoRevealed;
  if (state.evoucherFlow.memberId === rec.id) {
    state.evoucherFlow.photoUnscrambled = rec.photoRevealed;
  }
  logStaffNotification(
    rec.photoRevealed ? 'PROFILE PHOTO UNSCRAMBLED' : 'PROFILE PHOTO SCRAMBLED',
    `${rec.photoRevealed ? 'Unscrambled' : 'Scrambled'} top-right profile photo for ${rec.name} to match person at desk.`,
    rec.photoRevealed ? 'green' : 'amber'
  );
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function clickAddPaymentUnderMember(memberId) {
  const rec = state.registeredMembers.find(m => m.id === memberId);
  if (!rec) return;
  sfxClick();
  const topFlow = state.memberTopUpFlow;
  topFlow.memberId = rec.id;
  topFlow.addPaymentClicked = true;
  topFlow.askedInsertCardPin = false;
  topFlow.customerPinEntered = false;
  topFlow.paymentProcessed = false;

  state.chipPinState = {
    stage: 'awaitingCustomer',
    amountPounds: 100.00,
    memberName: rec.name
  };
  refreshChipPinScreen();

  if (topFlow.customerId) {
    state.inspectedCustomerId = topFlow.customerId;
  }
  logStaffNotification(
    'ADD PAYMENT INITIATED (£100.00)',
    `Opened £100.00 card payment on ${rec.name} [${rec.memberNumber}] (Account Limit: ${rec.depositLimit || 'None'}). Ask customer to insert card & enter PIN on desk Chip & PIN terminal.`,
    'amber'
  );
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function staffAskCustomerInsertCardAndPin(custId) {
  const cust = state.floorCustomers.find(c => c.id === custId);
  if (!cust) return;
  sfxPinBeep();
  const topFlow = state.memberTopUpFlow;
  topFlow.askedInsertCardPin = true;
  topFlow.customerPinEntered = true;

  state.chipPinState.stage = 'pinEntered';
  refreshChipPinScreen();

  logStaffNotification(
    'CHIP & PIN ENTERED BY CUSTOMER',
    `${cust.name} inserted physical bank card and entered PIN on desk Chip & PIN terminal — click PROCESS on Penumbra OS.`,
    'green'
  );
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function clickProcessCardTopUp(memberId) {
  const rec = state.registeredMembers.find(m => m.id === memberId);
  const topFlow = state.memberTopUpFlow;
  if (!rec || !topFlow.customerPinEntered || topFlow.paymentProcessed) {
    sfxBlocked();
    return;
  }

  sfxSuccess();
  topFlow.paymentProcessed = true;
  state.chipPinState.stage = 'approved';
  refreshChipPinScreen();

  const tNow = nowTime();
  rec.balancePounds = Number(rec.balancePounds || 0) + 100.00;
  rec.transactions.unshift({
    id: `${rec.id}_tx_topup_${Date.now()}`,
    time: tNow,
    type: 'Card Top-Up',
    terminal: 'Reception Desk (Chip & PIN)',
    detail: '£100.00 card top-up processed at reception (No account limit set; card # not stored)',
    amount: '+£100.00',
    status: 'Completed'
  });

  const payRef = logPaymentAction(
    rec,
    '£100.00 Card Top-Up',
    'Reception Desk Chip & PIN',
    `Credited £100.00 to member account (Limit: ${rec.depositLimit || 'None'}; physical card number not stored).`
  );

  const cust = state.floorCustomers.find(c => c.id === topFlow.customerId);
  const sessionPin = cust ? cust.pin : (topFlow.sessionPinIssued || Math.floor(1000 + Math.random() * 9000).toString());
  topFlow.sessionPinIssued = sessionPin;

  if (cust) {
    cust.accountType = 'member';
    cust.memberRecordId = rec.id;
    cust.fundedTopUpAmount = 100.00;
    cust.willPlayWinAndReturnEvoucher = true;
    cust.requestFulfilled = true;
    cust.atDeskFront = false;
    cust.holdingSlip = true;
    cust.stage = 'toSlot';
    state.inspectedCustomerId = cust.id;
    logStaffNotification(
      'MEMBER FUNDED & HEADING TO SLOT',
      `${payRef}: £100.00 credited to ${rec.name} [${rec.memberNumber}] • Session PIN ${sessionPin} issued for Slot #0${cust.slotNumber}.`,
      'green'
    );
    advanceDeskQueueIfNeeded(cust.id, `${rec.name} credited £100.00 and headed to Slot #0${cust.slotNumber}`);
  }
  updateHud();
}

function verifyEvoucherAndCardholder(memberId) {
  const rec = state.registeredMembers.find(m => m.id === memberId);
  if (!rec || !rec.evoucher) return;
  sfxSuccess();
  rec.evoucher.cardholderName = rec.name;
  rec.evoucher.status = 'Verified (Cardholder Match • No Card # Stored)';
  if (state.evoucherFlow.memberId === rec.id) {
    state.evoucherFlow.cardholderNameVerified = true;
    state.evoucherFlow.voucherVerified = true;
  }
  logStaffNotification(
    'VOUCHER & CARDHOLDER VERIFIED',
    `Verified £200.00 eVoucher on ${rec.evoucher.terminalLabel} (cashed out ${rec.evoucher.cashoutTime}), £100.00 card top-up & £100.00 win; physical cardholder name "${rec.evoucher.cardholderName}" matches profile (card number not stored).`,
    'green'
  );
  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function processMemberEvoucher(memberId) {
  const rec = state.registeredMembers.find(m => m.id === memberId);
  if (!rec || !rec.evoucher || rec.evoucher.status === 'Processing Payout') return;
  sfxSuccess();
  rec.evoucher.cardholderName = rec.name;
  rec.evoucher.status = 'Processing Payout';
  rec.balancePounds = 0.00;
  rec.transactions.unshift({
    id: `${rec.id}_tx_pay_${Date.now()}`,
    time: nowTime(),
    type: 'eVoucher Payout',
    terminal: 'Reception Desk',
    detail: `Processing Payout for £200.00 eVoucher (${rec.evoucher.terminalLabel}, cashed out ${rec.evoucher.cashoutTime}); cardholder name "${rec.name}" matched without storing card number.`,
    amount: '£200.00',
    status: 'Processing Payout'
  });

  const payRef = logPaymentAction(
    rec,
    '£200.00 eVoucher Payout',
    rec.evoucher.terminalLabel,
    `Status set to Processing Payout; physical bank card name "${rec.name}" verified against member profile (card digits not stored).`
  );

  if (state.evoucherFlow.memberId === rec.id) {
    state.evoucherFlow.cardholderNameVerified = true;
    state.evoucherFlow.voucherVerified = true;
    state.evoucherFlow.processedPayout = true;
    state.evoucherFlow.paymentActionRef = payRef;
    if (state.evoucherFlow.customerId) {
      state.inspectedCustomerId = state.evoucherFlow.customerId;
    }
  }

  drawReceptionPcScreen();
  syncRpgDialogueDom();
}

function updateHud() {
  const focusBtn = document.getElementById('pcFocusBtn');
  focusBtn.textContent = state.pcFocused ? '⏻ Leave Desk PC' : '🖥️ Penumbra OS';

  const deskCust = getActiveDeskCustomer();
  const waitingList = getWaitingDeskCustomers();
  const glanceBtn = document.getElementById('glanceCustomerBtn');
  const readyToTalk = Boolean(deskCust && deskCust.atDeskFront);
  glanceBtn.style.display = readyToTalk ? 'inline-flex' : 'none';
  if (readyToTalk) {
    const label = getCustomerShortLabel(deskCust);
    const qSuffix = waitingList.length > 0 ? ` (${waitingList.length} queued)` : '';
    glanceBtn.textContent = !deskCust.requestTriggered
      ? `👆 Trigger ${label}${qSuffix}`
      : `👤 Talk to ${label}${qSuffix}`;
  }

  refreshAll3DSlotCabinets();
  drawReceptionPcScreen();
  refreshKioskScreens();
  syncCoffeeServiceVisuals();
  syncRpgDialogueDom();
  syncPrinterAndSlipVisuals();
}

function renderTwoChoiceRoulette(optsEl, flow, yesText, noText, onPickWhenReady = null) {
  const items = [
    { label: yesText, isYes: true },
    { label: noText, isYes: false }
  ];

  items.forEach((item, idx) => {
    const btn = document.createElement('button');
    btn.className = 'rpg-option-btn';

    let isGreen = false;
    let isGrey = false;

    if (flow.deciding) {
      isGreen = flow.decideIndex === idx;
      isGrey = !isGreen;
      btn.disabled = true;
    } else if (flow.customerAnswer !== null) {
      const pickedThis = flow.customerAnswer === item.isYes;
      isGreen = pickedThis;
      isGrey = !pickedThis;
      if (onPickWhenReady && pickedThis) {
        btn.disabled = false;
        btn.onclick = () => onPickWhenReady(item.isYes);
        currentRpgOptionHandlers.push(() => onPickWhenReady(item.isYes));
      } else {
        btn.disabled = true;
      }
    } else {
      btn.disabled = true;
    }

    if (isGreen) btn.classList.add('green-highlight');
    if (isGrey) btn.classList.add('greyed-out');

    btn.innerHTML = `<span class="rpg-option-key">${idx + 1}</span><span>${escapeHtml(item.label)}</span>`;
    optsEl.appendChild(btn);
  });
}

function renderChipPinDialogueSteps(optsEl, speechEl, hintEl, cust, topFlow) {
  const memRec = state.registeredMembers.find(m => m.id === topFlow.memberId) ||
    state.registeredMembers.find(m => m.id === cust.memberRecordId) ||
    state.registeredMembers[0];

  if (!topFlow.addPaymentClicked) {
    speechEl.textContent = `"Yes please—I'd like to deposit £100 via card onto my account."`;
    hintEl.textContent = `Open ${memRec ? memRec.name : cust.name}'s profile on Members -> click ADD PAYMENT (£100.00).`;
  } else if (!topFlow.askedInsertCardPin) {
    speechEl.textContent = `"Here's my physical bank card—ready whenever the Chip & PIN terminal is set."`;
    const btn = document.createElement('button');
    btn.className = 'rpg-option-btn green-highlight';
    btn.innerHTML = `<span class="rpg-option-key">1</span><span>"No problem—please insert your card into the Chip &amp; PIN terminal on the desk and enter your PIN."</span>`;
    btn.onclick = () => staffAskCustomerInsertCardAndPin(cust.id);
    optsEl.appendChild(btn);
    currentRpgOptionHandlers = [() => staffAskCustomerInsertCardAndPin(cust.id)];
    hintEl.textContent = `Ask ${cust.name} to insert their card and enter their PIN on the desk Chip & PIN terminal.`;
  } else if (!topFlow.paymentProcessed) {
    speechEl.textContent = `"I've inserted my card and entered my PIN on the terminal."`;
    hintEl.textContent = `Chip & PIN terminal shows PIN: **** OK — click PROCESS £100.00 PAYMENT on Penumbra OS.`;
  } else {
    speechEl.textContent = `"Cheers—I can see the £100.00 credited and I've got my session PIN (${topFlow.sessionPinIssued || cust.pin}). Heading over to Slot #0${cust.slotNumber} to have a good play!"`;
    hintEl.textContent = `${cust.name} is playing Slot #0${cust.slotNumber}, will win £100.00, and will join the back of the queue with a £200.00 eVoucher.`;
  }
}

function syncRpgDialogueDom() {
  const box = document.getElementById('rpgDialogueBox');
  const activeDesk = getActiveDeskCustomer();
  const cust = state.floorCustomers.find(c => c.id === state.inspectedCustomerId && c.stage === 'deskQueue' && c.atDeskFront && !c.requestFulfilled) || activeDesk;

  if (!cust || !activeDesk || cust.id !== activeDesk.id || !cust.atDeskFront) {
    box.classList.remove('visible');
    currentRpgOptionHandlers = [];
    return;
  }

  const lookingAtCustomer = state.inspectedCustomerId === cust.id;
  if (!lookingAtCustomer) {
    box.classList.remove('visible');
    currentRpgOptionHandlers = [];
    return;
  }

  const waitingCount = getWaitingDeskCustomers().length;
  const queueNote = waitingCount > 0 ? ` • ${waitingCount} waiting in queue` : '';

  box.classList.add('visible');
  document.getElementById('rpgSpeakerName').textContent = getCustomerDisplayLabel(cust);

  const pCanvas = document.getElementById('rpgPortraitCanvas');
  const pCtx = pCanvas.getContext('2d');
  drawPortraitOnCanvas(pCtx, 0, 0, 88, cust.profile);

  const reqTag = document.getElementById('rpgRequestTag');
  const speechEl = document.getElementById('rpgNpcSpeech');
  const optsEl = document.getElementById('rpgOptionsList');
  const hintEl = document.getElementById('rpgHintText');

  optsEl.innerHTML = '';
  currentRpgOptionHandlers = [];
  let useCustomRouletteDom = false;
  const options = [];

  if (!cust.requestTriggered) {
    reqTag.textContent = `WAITING AT COUNTER // CLICK TO TRIGGER REQUEST${queueNote}`;
    speechEl.textContent = `"Good day! Ready when you are."`;
    options.push({
      label: `Ask how you can help ${getCustomerShortLabel(cust)} today.`,
      fn: () => { triggerCustomerRequest(cust); }
    });
    hintEl.textContent = `Click the customer (or option 1) to trigger their request.`;
  } else if (!cust.lockedRequest) {
    const curReq = cust.forcedCategory || REQUEST_CYCLE_OPTIONS[cust.requestCycleIndex % REQUEST_CYCLE_OPTIONS.length];
    reqTag.textContent = `LOCKING REQUEST: ${curReq.toUpperCase()}...${queueNote}`;
    speechEl.textContent = `"Hi there, just a second..."`;
    hintEl.textContent = `Serving ${getCustomerDisplayLabel(cust)} first${queueNote}.`;
  } else if (cust.lockedRequest === 'Member Check-In & Top-Up') {
    const topFlow = state.memberTopUpFlow;
    reqTag.textContent = `ROUTE B: MEMBER CHECK-IN + £100.00 CARD TOP-UP${queueNote}`;
    if (!topFlow.askedDetails) {
      speechEl.textContent = `"Hi ${STAFF_NAME}—I'm already a member here. I'd like to check in and top up £100.00 onto my account by card, please."`;
      options.push({
        label: `"No problem at all. Could I take your membership details so I can pull up your account?"`,
        greenHighlight: true,
        fn: () => { staffAskMemberCheckInTopUpDetails(cust.id); }
      });
      hintEl.textContent = `Ask for membership details — ${cust.name} will answer and prepopulate the Members search bar.`;
    } else if (!topFlow.profileOpened) {
      speechEl.textContent = `"Sure—my name is ${cust.profile.name}, member number ${cust.profile.memberNumber}, and my date of birth is ${cust.profile.dob}."`;
      hintEl.textContent = `Click FIND on Members -> click OPEN PROFILE (and unscramble photo if needed).`;
    } else {
      useCustomRouletteDom = true;
      renderChipPinDialogueSteps(optsEl, speechEl, hintEl, cust, topFlow);
    }
  } else if (cust.lockedRequest === 'eVoucher Payout') {
    const evFlow = state.evoucherFlow;
    const memRec = state.registeredMembers.find(m => m.id === evFlow.memberId) || state.registeredMembers[0];
    const termLabel = memRec?.evoucher?.terminalLabel || 'Terminal #02';
    const cashoutTime = memRec?.evoucher?.cashoutTime || '11:48:22';

    reqTag.textContent = `£200.00 EVOUCHER PAYOUT (£100 TOP-UP + £100 WIN) // ${termLabel.toUpperCase()}${queueNote}`;

    if (!evFlow.askedMemberDetails) {
      speechEl.textContent = `"Hi ${STAFF_NAME}—I've just had a great session on ${termLabel}, won £100.00 on top of my £100.00 deposit, and cashed out this £200.00 eVoucher at ${cashoutTime}! Could you process the £200.00 back onto my physical bank card?"`;
      options.push({
        label: `"Congrats on the win! Could I take your membership details so I can pull up your account?"`,
        greenHighlight: true,
        fn: () => { staffAskEvoucherMemberDetails(cust.id); }
      });
      hintEl.textContent = `Ask for membership details—${cust.name} will agree and prefill the search bar on Members.`;
    } else if (!evFlow.processedPayout) {
      speechEl.textContent = `"Yes, of course—here are my membership details, my £200.00 eVoucher from ${termLabel} at ${cashoutTime}, and my physical bank card for the £200.00 payout."`;
      hintEl.textContent = `Click FIND on Members -> open profile -> unscramble photo -> verify £100 top-up, £100 win, £200 voucher & card name -> PROCESS EVOUCHER.`;
    } else if (!evFlow.wrapUpAsked) {
      speechEl.textContent = `"I can see the £200.00 payout is now set to Processing Payout to my card—cheers for sorting that out so quickly!"`;
      options.push({
        label: `"That's all been processed for you. Is there anything I can help you with?"`,
        greenHighlight: true,
        fn: () => { staffAskEvoucherWrapUp(cust.id); }
      });
      hintEl.textContent = `Wrap up the payout by asking if there is anything else you can help with.`;
    } else {
      speechEl.textContent = `"No thank you"`;
      options.push({
        label: `"No problem at all—enjoy your £200.00 and have a great day!" (Member leaves)`,
        greenHighlight: true,
        fn: () => { completeEvoucherCustomerDeparture(cust.id); }
      });
      hintEl.textContent = `${cust.name} said "No thank you"—complete payout and let them leave the venue.`;
    }
  } else if (cust.lockedRequest === 'Hot Drink') {
    const ord = state.activeCoffeeOrder;
    if (ord && ord.status === 'served' && ord.customerId === cust.id) {
      reqTag.textContent = `COFFEE SERVED // FOLLOW-UP${queueNote}`;
      if (!cust.postCoffeeAsked) {
        speechEl.textContent = `"Lovely ${ord.drinkName}, cheers!"`;
        options.push({
          label: `"Is there anything else I can help you with?"`,
          fn: () => { askAnythingElseAfterCoffee(cust.id); }
        });
        hintEl.textContent = `Ask if there is anything else they need—they won't walk out with a free drink.`;
      } else {
        const followText = cust.postCoffeeFollowup === 'Guest Check-In'
          ? `"Actually yes—I'd like to check in as a guest, please."`
          : (cust.postCoffeeFollowup === 'Member Check-In & Top-Up'
              ? `"Actually yes—I'd like to check in as a member and top up £100 by card, please."`
              : `"Actually yes—I'd like to register as a member, please."`);
        speechEl.textContent = followText;
        options.push({
          label: `Start ${cust.postCoffeeFollowup} on Penumbra OS.`,
          fn: () => { transitionFromPostCoffeeFollowup(cust.id); }
        });
        hintEl.textContent = `Click to open ${cust.postCoffeeFollowup} on Penumbra OS and close chat (reopen anytime via Talk to Customer).`;
      }
    } else {
      reqTag.textContent = (cust.lockedDrink ? `HOT DRINK // ${cust.lockedDrink.toUpperCase()}` : 'HOT DRINK // CHOOSING...') + queueNote;
      if (!cust.lockedDrink) {
        const curDrink = COFFEE_MENU[cust.drinkCycleIndex % COFFEE_MENU.length].name;
        speechEl.textContent = `"Could I grab a hot drink please? Hmm... ${curDrink}..."`;
        hintEl.textContent = 'Customer is choosing a coffee from the menu...';
      } else {
        speechEl.textContent = `"Could I get a ${cust.lockedDrink} please whenever you get a moment?"`;
        if (!ord || ord.status === 'choosingDrink') {
          options.push({
            label: `"Sure thing! I'll brew a ${cust.lockedDrink} for you right now."`,
            greenHighlight: true,
            fn: () => { closeCustomerPopup(); }
          });
          hintEl.textContent = `Walk right over to the coffee machine whenever ready — press ${cust.lockedDrink.toUpperCase()}.`;
        } else if (ord.status === 'pouring') {
          hintEl.textContent = `Machine is pouring ${ord.drinkName}...`;
        } else if (ord.status === 'readyAtMachine') {
          hintEl.textContent = `Collect the ${ord.drinkName} cup from the coffee machine tray.`;
        } else if (ord.status === 'carrying') {
          options.push({
            label: `Place ${ord.drinkName} on the counter.`,
            fn: () => { placeCarriedCoffeeOnDeskAuto(); }
          });
          hintEl.textContent = `Walk back to the desk to auto-place the ${ord.drinkName}.`;
        } else if (ord.status === 'onDesk') {
          hintEl.textContent = `Customer is picking up their ${ord.drinkName}...`;
        }
      }
    }
  } else if (cust.lockedRequest === 'Guest Check-In') {
    reqTag.textContent = `ANONYMOUS GUEST CHECK-IN // SLOT #0${cust.slotNumber}${queueNote}`;
    const g = state.guestCheckIn;
    if (!g.greeted && !g.photoReady && !g.pinPrinted) {
      speechEl.textContent = `"Hi, I’d like to do a quick guest check-in to play Slot #0${cust.slotNumber}, please."`;
      options.push({
        label: `"No problem, no name needed for a guest check-in—just look at the camera on top of the screen."`,
        fn: () => { staffGreetGuestCheckIn(cust.id); }
      });
      hintEl.textContent = `Guest check-in (checks self-exclusion & 24h cooling-off DB)${queueNote}. Turn to monitor -> TAKE PHOTO -> PRINT PIN.`;
    } else if (!g.photoReady) {
      speechEl.textContent = `"Ready whenever you are—looking right at the camera on top of your screen."`;
      hintEl.textContent = 'Turn to the monitor and click TAKE PHOTO; PRINT PIN unlocks once photo appears.';
    } else if (!g.pinPrinted) {
      speechEl.textContent = `"Great, I can see my photo on your screen! Ready for my 4-digit PIN slip."`;
      hintEl.textContent = 'Turn to the monitor and click PRINT PIN.';
    } else {
      speechEl.textContent = `"Got my PIN (${g.printedPin})—cheers! Heading over to Slot #0${cust.slotNumber}."`;
    }
  } else if (cust.lockedRequest === 'Self-Exclude') {
    const f = state.selfExcludeFlow;
    if (f.coolingOffApplied) {
      reqTag.textContent = `24-HOUR COOLING-OFF LOCK ACTIVE${queueNote}`;
      const pivotLabel = f.attemptedPivotRequest || 'Guest Check-In';
      speechEl.textContent = pivotLabel === 'Guest Check-In'
        ? `"Actually, forget the self-exclusion—can I just do a quick guest check-in and play instead?"`
        : `"Actually, forget the self-exclusion—can I register for a membership account instead?"`;
      options.push({
        label: `"Sorry, because you started a self-exclusion and declined the terms, Penumbra OS places an automatic 24-hour cooling-off lock on both Guest Check-In and Member Registration."`,
        greenHighlight: true,
        fn: () => {
          const coolRec = findCoolingOffMatch({
            name: f.name,
            username: f.username,
            dob: f.dob,
            phone: f.phone,
            email: f.email,
            profile: cust.profile
          });
          blockDueToCoolingOff(cust, coolRec || {
            name: cust.name,
            loggedAt: nowTime(),
            expiresAt: 'Tomorrow ' + nowTime()
          }, pivotLabel);
        }
      });
      hintEl.textContent = `24-hour cooling-off lock blocks ${pivotLabel} — inform customer and clear desk.`;
    } else {
      reqTag.textContent = `SELF-EXCLUSION REQUEST${queueNote}`;
      if (!f.askedMember) {
        speechEl.textContent = `"Hello... I’d like to self-exclude myself from the venue today, please."`;
        options.push({
          label: `"Of course, I can help with that right away. Are you already a registered member?"`,
          fn: () => { staffAskMemberStatus(cust.id); }
        });
        hintEl.textContent = `Active: ${cust.name}${queueNote}. Ask whether they are a member first.`;
      } else if (!f.askedDetails) {
        speechEl.textContent = f.isMember
          ? `"Yes, I’m a registered member here."`
          : `"No, I’m not a member—I’ve only played as a guest."`;
        options.push({
          label: f.isMember
            ? `"No problem. Could you confirm your username and date of birth for me?"`
            : `"No problem. Could I take your full name, date of birth, phone number, and email?"`,
          fn: () => { staffRequestSelfExcludeDetails(cust.id); }
        });
        hintEl.textContent = 'Details auto-fill into the Self-Exclude tab on the monitor.';
      } else if (!f.askedDuration) {
        speechEl.textContent = f.isMember
          ? `"Sure—my username is ${f.username} and my date of birth is ${f.dob}."`
          : `"Sure—I'm ${f.name}, DOB ${f.dob}, phone ${maskPhoneLastThree(f.phone)}, email ${f.email}."`;
        options.push({
          label: `"Thank you. How long would you like the self-exclusion to last—6 months, 1 year, 5 years, or indefinite?"`,
          fn: () => { staffAskExclusionDuration(cust.id); }
        });
        hintEl.textContent = 'Ask the customer how long they want to self-exclude for.';
      } else if (!f.termsShown) {
        speechEl.textContent = `"Let’s make it ${f.duration}, please."`;
        hintEl.textContent = 'Turn to the monitor and click SELF-EXCLUDE to bring up T&Cs.';
      } else if (f.agreedTerms === null) {
        if (!f.deciding && f.customerAnswer === null) {
          speechEl.textContent = `"I can see the self-exclusion terms for ${f.duration} on the screen."`;
          options.push({
            label: `"Please read through the terms and conditions. Do you agree to proceed?"`,
            fn: () => { startCustomerYesNoRoulette(f); }
          });
          hintEl.textContent = 'Ask the customer—they will weigh up Yes or Decline on the panel.';
        } else if (f.deciding) {
          useCustomRouletteDom = true;
          speechEl.textContent = `"Hmm... let me think about those ${f.duration} terms..."`;
          hintEl.textContent = 'Customer is weighing up Yes or Decline...';
          renderTwoChoiceRoulette(
            optsEl,
            f,
            `Customer: "Yes, I agree to the terms." → Click YES (PRINT) on screen`,
            `Customer: "No, I decline." → Click DECLINE on screen`
          );
        } else {
          useCustomRouletteDom = true;
          speechEl.textContent = f.customerAnswer
            ? `"Yes, I agree to the terms."`
            : `"No, I decline."`;
          hintEl.textContent = f.customerAnswer
            ? 'Customer said YES — click YES (PRINT) on the monitor (DECLINE is greyed out).'
            : 'Customer declined — click DECLINE on the monitor (triggers 24h cooling-off lock).';
          renderTwoChoiceRoulette(
            optsEl,
            f,
            `Customer: "Yes, I agree to the terms." → Click YES (PRINT) on screen`,
            `Customer: "No, I decline." → Click DECLINE on screen`
          );
        }
      }
    }
  } else if (cust.lockedRequest === 'Member Registration') {
    const r = state.memberRegFlow;
    reqTag.textContent = r.conflictFound
      ? `BLOCKED // EXCLUSION MATCH & ID CHECK${queueNote}`
      : (r.createdMember
          ? `ROUTE A: ACCOUNT CREATED -> £100.00 CARD DEPOSIT${queueNote}`
          : `MEMBER REGISTRATION${queueNote}`);

    if (!r.askedDetails) {
      speechEl.textContent = `"Hi there, I’d like to sign up for a full membership account today."`;
      options.push({
        label: `"What is your name, dob, tel, and email please?"`,
        greenHighlight: true,
        fn: () => { askMemberRegDetails(cust.id); }
      });
      hintEl.textContent = `Ask the customer for their details — fields on New Reg will populate as they reply.`;
    } else if (r.replyingDetails) {
      const maskedPhone = r.phone ? maskPhoneLastThree(r.phone) : '';
      const parts = [r.name, r.dob, r.email, maskedPhone].filter(Boolean);
      speechEl.textContent = parts.length > 0
        ? `"Sure — ${parts.join(', ')}..."`
        : `"Sure, here are my details..."`;
      hintEl.textContent = 'Customer is giving their details — watching fields populate on New Reg...';
    } else if (!r.photoTaken) {
      speechEl.textContent = `"I'm ${r.name}, born ${r.dob}, tel ${maskPhoneLastThree(r.phone)}, email ${r.email}."`;
      hintEl.textContent = 'Details populated on New Reg — click TAKE PICTURE & CHECK SYSTEM to put face on screen.';
    } else if (r.conflictFound) {
      const untilTxt = r.excludedUntilLabel || '11/12/2027';
      if (!r.askedIdAfterConflict) {
        speechEl.textContent = `"I'm ${r.name}, born ${r.dob}, tel ${maskPhoneLastThree(r.phone)}, email ${r.email}."`;
        options.push({
          label: `"I can see a match on the system showing you as self-excluded—do you have any photo ID on you?"`,
          greenHighlight: true,
          fn: () => startRegistrationIdRoulette(cust.id)
        });
        hintEl.textContent = `Explain the self-exclusion match and ask if they have ID (runs Yes/No roulette).`;
      } else if (r.idRouletteRunning) {
        useCustomRouletteDom = true;
        speechEl.textContent = `"Hmm... let me check if I've got photo ID on me today..."`;
        hintEl.textContent = 'Customer is checking whether they have photo ID (Yes / No)...';
        renderTwoChoiceRoulette(
          optsEl,
          { deciding: true, decideIndex: r.idRouletteIndex, customerAnswer: null },
          `Yes — I have photo ID on me (places ID on desk)`,
          `No — I don't have any photo ID today`
        );
      } else if (r.hasPhotoId === true) {
        useCustomRouletteDom = true;
        speechEl.textContent = `"Yes, I do—here's my photo ID right on the desk."`;
        hintEl.textContent = `ID is on the desk (no need to touch it) — explain they are still excluded until ${untilTxt}.`;
        renderTwoChoiceRoulette(
          optsEl,
          { deciding: false, decideIndex: 0, customerAnswer: true },
          `Yes — I have photo ID on me (places ID on desk)`,
          `No — I don't have any photo ID today`
        );
        const replyBtn = document.createElement('button');
        replyBtn.className = 'rpg-option-btn green-highlight';
        replyBtn.innerHTML = `<span class="rpg-option-key">2</span><span>"Sorry sir, you are still excluded until ${escapeHtml(untilTxt)}."</span>`;
        replyBtn.onclick = () => resolveRegistrationConflictWithId(cust.id, true);
        optsEl.appendChild(replyBtn);
        currentRpgOptionHandlers.push(() => resolveRegistrationConflictWithId(cust.id, true));
      } else {
        useCustomRouletteDom = true;
        speechEl.textContent = `"No, I don't have any photo ID on me today."`;
        hintEl.textContent = `No ID — let them know you cannot assist further without ID.`;
        renderTwoChoiceRoulette(
          optsEl,
          { deciding: false, decideIndex: 1, customerAnswer: false },
          `Yes — I have photo ID on me (places ID on desk)`,
          `No — I don't have any photo ID today`
        );
        const replyBtn = document.createElement('button');
        replyBtn.className = 'rpg-option-btn green-highlight';
        replyBtn.innerHTML = `<span class="rpg-option-key">2</span><span>"Sorry sir, but without any ID, I cannot assist you further. I am sorry."</span>`;
        replyBtn.onclick = () => resolveRegistrationConflictWithId(cust.id, false);
        optsEl.appendChild(replyBtn);
        currentRpgOptionHandlers.push(() => resolveRegistrationConflictWithId(cust.id, false));
      }
    } else if (!r.termsShown) {
      speechEl.textContent = `"I'm ${r.name}, born ${r.dob}, tel ${maskPhoneLastThree(r.phone)}, email ${r.email}."`;
      hintEl.textContent = 'Photo & system check on screen — click SHOW MEMBERSHIP TERMS & CONDITIONS on the monitor.';
    } else if (r.termsAccepted === null) {
      if (!r.deciding && r.customerAnswer === null) {
        speechEl.textContent = `"I can see the membership terms and conditions on the screen."`;
        options.push({
          label: `"Please read through the terms and conditions. Do you accept them to create your membership?"`,
          fn: () => { startCustomerYesNoRoulette(r); }
        });
        hintEl.textContent = 'Ask if they accept the terms—they will decide between Accept or Decline.';
      } else if (r.deciding) {
        useCustomRouletteDom = true;
        speechEl.textContent = `"Hmm... let me read through the membership terms and conditions..."`;
        hintEl.textContent = 'Customer is deciding between Accept or Decline...';
        renderTwoChoiceRoulette(
          optsEl,
          r,
          `Customer: "Yes, I accept the terms and conditions." → Click ACCEPT & CREATE on screen`,
          `Customer: "No thanks, I decline the terms." → Click DECLINE on screen`
        );
      } else {
        useCustomRouletteDom = true;
        speechEl.textContent = r.customerAnswer
          ? `"Yes, I accept the terms and conditions."`
          : `"No thanks, I decline the terms and conditions."`;
        hintEl.textContent = r.customerAnswer
          ? 'Customer accepted — click ACCEPT & CREATE on the monitor (DECLINE is greyed out).'
          : 'Customer declined — click DECLINE on the monitor (ACCEPT & CREATE is greyed out).';
        renderTwoChoiceRoulette(
          optsEl,
          r,
          `Customer: "Yes, I accept the terms and conditions." → Click ACCEPT & CREATE on screen`,
          `Customer: "No thanks, I decline the terms and conditions." → Click DECLINE on screen`
        );
      }
    } else if (r.createdMember) {
      if (!r.postRegAskedAnythingElse) {
        speechEl.textContent = `"Brilliant, thank you for setting up my membership account!"`;
        options.push({
          label: `"You're all set! Is there anything else I can help you with?"`,
          greenHighlight: true,
          fn: () => { staffAskPostRegAnythingElse(cust.id); }
        });
        hintEl.textContent = `Ask if there is anything else you can help with — ${cust.name} wants to deposit £100 via card.`;
      } else {
        useCustomRouletteDom = true;
        renderChipPinDialogueSteps(optsEl, speechEl, hintEl, cust, state.memberTopUpFlow);
      }
    } else if (r.offeredGuestFallback && !r.guestDecisionResolved) {
      reqTag.textContent = `MEMBER T&Cs DECLINED // GUEST CHECK-IN FALLBACK${queueNote}`;
      if (!r.deciding && r.customerAnswer === null) {
        speechEl.textContent = `"No, I don't think I want a full membership after reading those terms."`;
        options.push({
          label: `"No problem at all—would you like to check in as a guest instead?"`,
          greenHighlight: true,
          fn: () => { startCustomerYesNoRoulette(r); }
        });
        hintEl.textContent = 'Offer guest check-in instead—self-exclusion & 24h cooling-off DB are checked if they agree.';
      } else if (r.deciding) {
        useCustomRouletteDom = true;
        speechEl.textContent = `"Hmm... checking in as a guest instead..."`;
        hintEl.textContent = 'Customer is deciding on Guest Check-In...';
        renderTwoChoiceRoulette(
          optsEl,
          r,
          `Customer: "Yes, I'll check in as a guest instead."`,
          `Customer: "No thanks, I'll head off."`
        );
      } else {
        useCustomRouletteDom = true;
        speechEl.textContent = r.customerAnswer
          ? `"Yes, I'll check in as a guest instead."`
          : `"No thanks, I'll head off."`;
        hintEl.textContent = r.customerAnswer
          ? 'Customer chose Guest Check-In — click option 1 to check DB & switch to Guest Check-In.'
          : 'Customer declined guest check-in — click option 2 to let them leave.';
        renderTwoChoiceRoulette(
          optsEl,
          r,
          `Customer: "Yes, I'll check in as a guest instead." → Check DB & Switch to Guest Check-In`,
          `Customer: "No thanks, I'll head off." → Leave Venue`,
          (pickedYes) => resolveGuestCheckInFallback(pickedYes)
        );
      }
    }
  }

  if (!useCustomRouletteDom) {
    currentRpgOptionHandlers = options.map(o => o.fn);
    options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.className = 'rpg-option-btn' + (opt.greenHighlight ? ' green-highlight' : '');
      btn.innerHTML = `<span class="rpg-option-key">${idx + 1}</span><span>${escapeHtml(opt.label)}</span>`;
      btn.onclick = () => opt.fn();
      optsEl.appendChild(btn);
    });
  }
}
