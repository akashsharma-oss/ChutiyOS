import { CalendarEvent, CallRecord, CapturedPhoto, ChatThread, MusicTrack, OsProcess } from '../types/os';

export const TOTAL_RAM_MB = 1024;
export const TOTAL_STORAGE_MB = 4096;
export const BASE_OS_STORAGE_MB = 420;
export const MAX_CPU_MHZ = 1100;

export const INITIAL_PROCESSES: OsProcess[] = [
  { pid: 1, name: 'init / busybox', binary: '/sbin/init', ramMb: 6.4, cpuPct: 0.2, isKernel: true, state: 'running' },
  { pid: 42, name: 'linux-micro-drm', binary: '/kernel/drm_kms', ramMb: 38.0, cpuPct: 0.8, isKernel: true, state: 'running' },
  { pid: 88, name: 'wlroots-compositor', binary: '/usr/bin/chutiy_wl', ramMb: 54.5, cpuPct: 1.4, isKernel: true, state: 'running' },
  { pid: 112, name: 'lvgl-shell-daemon', binary: '/usr/bin/chutiy_shell', ramMb: 34.2, cpuPct: 0.9, isKernel: true, state: 'running' },
  { pid: 145, name: 'ril-modem-muxd', binary: '/usr/sbin/rild', ramMb: 14.8, cpuPct: 0.3, isKernel: true, state: 'sleeping' },
  { pid: 179, name: 'tinyalsa-audiod', binary: '/usr/bin/audiod', ramMb: 8.6, cpuPct: 0.1, isKernel: true, state: 'sleeping' },
  { pid: 204, name: 'sqlite3-wal-daemon', binary: '/usr/bin/chugli_db', ramMb: 5.5, cpuPct: 0.1, isKernel: true, state: 'sleeping' },
];

export const APP_PROCESS_TEMPLATES: Record<string, Omit<OsProcess, 'pid' | 'state'>> = {
  camera: {
    name: 'Uski woh Aankhein',
    binary: '/apps/aankhein_cam',
    appId: 'camera',
    ramMb: 36.4,
    cpuPct: 11.5,
    isKernel: false,
  },
  chugli: {
    name: 'Chugli',
    binary: '/apps/chugli_msg',
    appId: 'chugli',
    ramMb: 14.2,
    cpuPct: 2.1,
    isKernel: false,
  },
  daat: {
    name: 'Baap ki Daat',
    binary: '/apps/baap_ki_daat',
    appId: 'daat',
    ramMb: 11.8,
    cpuPct: 1.8,
    isKernel: false,
  },
  aukaat: {
    name: 'Aukaat',
    binary: '/apps/aukaat_sys',
    appId: 'aukaat',
    ramMb: 9.4,
    cpuPct: 1.4,
    isKernel: false,
  },
  paisa_udao: {
    name: 'Paisa Udao',
    binary: '/apps/paisa_udao',
    appId: 'paisa_udao',
    ramMb: 18.6,
    cpuPct: 2.8,
    isKernel: false,
  },
  paisa_kamao: {
    name: 'Paisa Kamao',
    binary: '/apps/paisa_kamao',
    appId: 'paisa_kamao',
    ramMb: 16.4,
    cpuPct: 2.3,
    isKernel: false,
  },
  roshni: {
    name: 'Roshni',
    binary: '/apps/roshni_led',
    appId: 'roshni',
    ramMb: 4.2,
    cpuPct: 0.4,
    isKernel: false,
  },
  sangeet: {
    name: 'Sangeet',
    binary: '/apps/sangeet_mp3',
    appId: 'sangeet',
    ramMb: 12.6,
    cpuPct: 3.1,
    isKernel: false,
  },
  uski_yaadein: {
    name: 'Uski Yaadein',
    binary: '/apps/yaadein_img',
    appId: 'uski_yaadein',
    ramMb: 15.2,
    cpuPct: 2.2,
    isKernel: false,
  },
  indradev: {
    name: 'Indradev',
    binary: '/apps/indradev_wx',
    appId: 'indradev',
    ramMb: 3.6,
    cpuPct: 0.6,
    isKernel: false,
  },
  tareekh: {
    name: 'Tareekh pe Tareekh',
    binary: '/apps/tareekh_cal',
    appId: 'tareekh',
    ramMb: 4.4,
    cpuPct: 0.5,
    isKernel: false,
  },
  manzil: {
    name: 'Manzil',
    binary: '/apps/manzil_nav',
    appId: 'manzil',
    ramMb: 22.4,
    cpuPct: 4.2,
    isKernel: false,
  },
  almira: {
    name: 'Almira',
    binary: '/apps/almira_fm',
    appId: 'almira',
    ramMb: 6.2,
    cpuPct: 0.9,
    isKernel: false,
  },
  mujra: {
    name: 'Mujra',
    binary: '/apps/mujra_gram',
    appId: 'mujra',
    ramMb: 18.4,
    cpuPct: 3.4,
    isKernel: false,
  },
  utube: {
    name: 'uTube',
    binary: '/apps/utube_play',
    appId: 'utube',
    ramMb: 21.0,
    cpuPct: 4.8,
    isKernel: false,
  },
  doordarshan: {
    name: 'Doordarshan',
    binary: '/apps/doordarshan_web',
    appId: 'doordarshan',
    ramMb: 19.6,
    cpuPct: 3.8,
    isKernel: false,
  },
  akhwar: {
    name: 'Akhwar',
    binary: '/apps/akhwar_news',
    appId: 'akhwar',
    ramMb: 7.8,
    cpuPct: 1.1,
    isKernel: false,
  },
  chai_cheeni: {
    name: 'Chai me Cheeni',
    binary: '/apps/chai_cheeni_ai',
    appId: 'chai_cheeni',
    ramMb: 14.8,
    cpuPct: 2.6,
    isKernel: false,
  },
  sabji: {
    name: 'Sabji',
    binary: '/apps/sabji_br',
    appId: 'sabji',
    ramMb: 68.4,
    cpuPct: 16.2,
    isKernel: false,
  },
  allah_ram: {
    name: 'Allah Ram',
    binary: '/apps/allah_ram_clk',
    appId: 'allah_ram',
    ramMb: 4.8,
    cpuPct: 0.7,
    isKernel: false,
  },
};

export const INITIAL_CHATS: ChatThread[] = [
  {
    id: 'aunty',
    name: 'Pados Wali Aunty',
    relation: 'Floor 2 Surveillance',
    initials: 'PA',
    accentColor: '#E11D48',
    unread: 2,
    messages: [
      { id: 'm1', sender: 'in', text: 'Beta, Sharma ji ke ghar aaj naya courier aaya tha. Pata hai kya tha?', time: '16:40' },
      { id: 'm2', sender: 'out', text: 'Nahi aunty, shayad unka naya router hoga.', time: '16:42' },
      { id: 'm3', sender: 'in', text: 'Itna bada dabba router ka nahi hota! Balki kal raat 11 baje koi scooter se bhi aaya tha.', time: '17:12' },
    ],
  },
  {
    id: 'bestie',
    name: 'Bestie (Chuglikhor)',
    relation: 'Verified Tea Source',
    initials: 'BC',
    accentColor: '#D97706',
    unread: 1,
    messages: [
      { id: 'b1', sender: 'in', text: 'Bhai sun, ek number tea mili hai. Online aa jaldi.', time: '17:20' },
      { id: 'b2', sender: 'in', text: 'Canteen mein aaj jo scene hua na, poora batch hil gaya.', time: '17:21' },
    ],
  },
  {
    id: 'sharma',
    name: 'Sharma Ji ka Beta',
    relation: '99.4% Benchmark',
    initials: 'SB',
    accentColor: '#0284C7',
    unread: 0,
    messages: [
      { id: 's1', sender: 'in', text: 'Bro tera phone kaunsa OS chala raha hai? 1 GB RAM pe itna smooth kaise?', time: '15:05' },
      { id: 's2', sender: 'out', text: 'ChutiyOS hai bhai. Zero Android bloat, pure C++20 & Wayland.', time: '15:09' },
      { id: 's3', sender: 'in', text: 'Nice, main toh Linux kernel patch likh raha tha lunch mein.', time: '15:11' },
    ],
  },
  {
    id: 'mohalla',
    name: 'Mohalla Broadcast',
    relation: '18 Members · Muted',
    initials: 'MB',
    accentColor: '#059669',
    unread: 0,
    messages: [
      { id: 'g1', sender: 'in', text: 'Water tank motor 6 baje chalegi. Sab apni baalti bhar lena.', time: '14:00' },
    ],
  },
];

export const CHUGLI_AUTO_REPLIES: Record<string, string[]> = {
  aunty: [
    'Haan beta, mujhe toh pehle din se hi shaq tha!',
    'Achha suno, kisi ko batana mat par yeh pakki khabar hai.',
    'Tumhare papa ko shaam ko chai pe batati hu yeh baat.',
  ],
  bestie: [
    'Kya baat kar raha hai?! Screenshot bhej abhi ke abhi.',
    'Bhai yeh toh next-level chugli hai, ruk popcorn laata hu.',
    'Wait kar, main 2 minute mein aur detail nikal ke laata hu.',
  ],
  sharma: [
    '1.1 GHz pe 60 FPS LVGL rendering impressive hai honestly.',
    'Check karna memory leak toh nahi ho raha V4L2 buffer mein.',
    'Mera C++ compiler 0 warnings pe build hota hai har baar.',
  ],
  mohalla: [
    'Guptaji: Gate number 2 ke paas kisi ne gadi galat park ki hai.',
    'Verma Uncle: Kal subah 7 baje society meeting hai.',
  ],
};

export const INITIAL_CALL_LOGS: CallRecord[] = [
  { id: 'c1', name: 'Papa', number: '+91 98100 00001', type: 'missed', time: '17:28', duration: '00:00', note: '14th Missed Call' },
  { id: 'c2', name: 'Papa', number: '+91 98100 00001', type: 'missed', time: '17:15', duration: '00:00', note: 'Urgent Lecture Queued' },
  { id: 'c3', name: 'Mummy', number: '+91 98100 00002', type: 'incoming', time: '15:40', duration: '04:12', note: 'Dhaniya reminder' },
  { id: 'c4', name: 'Bestie (Chuglikhor)', number: '+91 98211 45019', type: 'outgoing', time: '13:10', duration: '18:45' },
  { id: 'c5', name: 'Credit Card Spam', number: '1800-419-0000', type: 'missed', time: '11:02', duration: '00:00' },
];

export const BAAP_KI_DAAT_LINES: string[] = [
  '"Kitni der se phone mila raha hu?! Silent pe daal ke kahan gayab ho?!"',
  '"Sharma ji ke bete ko dekho, khud ka kernel likh raha hai aur tum yahan Chugli chala rahe ho!"',
  '"1 GB RAM wala phone dilaya tha padhai ke liye, photo khichne ke liye nahi!"',
  '"Abhi ke abhi ghar aao, baaki hisab aamne-saamne hoga!"',
  '"Battery 12% bachi hai aur tumhe abhi bhi doston se baatein karni hain?"',
];

export const QUICK_CONTACTS = [
  { name: 'Papa', label: 'High Priority · 14 Missed', number: '+91 98100 00001' },
  { name: 'Mummy', label: 'Sabzi & Tiffin Dept', number: '+91 98100 00002' },
  { name: 'Bestie (Chuglikhor)', label: 'Emergency Tea Hotline', number: '+91 98211 45019' },
  { name: 'Sharma Ji ka Beta', label: 'Benchmark Rival', number: '+91 99112 77001' },
];

export const INITIAL_UPI_BALANCE = 1480;

export const INITIAL_UPI_TRANSACTIONS = [
  {
    id: 'tx1',
    app: 'Paisa Udao' as const,
    direction: 'debit' as const,
    counterparty: 'Tapri Chai & Samosa',
    upiId: 'tapri@okchutiy',
    amount: 45,
    note: '2 Cutting Chai + 1 Samosa',
    time: '16:50',
  },
  {
    id: 'tx2',
    app: 'Paisa Kamao' as const,
    direction: 'credit' as const,
    counterparty: 'Mohalla Chugli Bounty',
    upiId: 'rewards@chutiyos',
    amount: 150,
    note: 'Verified Sharma Ji Tea Bonus',
    time: '15:10',
  },
  {
    id: 'tx3',
    app: 'Paisa Udao' as const,
    direction: 'debit' as const,
    counterparty: 'Bestie (Chuglikhor)',
    upiId: 'bestie@chutiy',
    amount: 220,
    note: 'Momos split',
    time: '12:30',
  },
];

export const UPI_PAYEES = [
  { name: 'Tapri Chaiwala', upiId: 'tapri@okchutiy', initials: 'TC', color: '#D97706' },
  { name: 'Bestie (Chuglikhor)', upiId: 'bestie@chutiy', initials: 'BC', color: '#0284C7' },
  { name: 'Raju Momos Corner', upiId: 'raju.momos@upi', initials: 'RM', color: '#E11D48' },
  { name: 'Mummy (Sabzi Fund)', upiId: 'mummy@sbi.chutiy', initials: 'MS', color: '#059669' },
];

export const PAISA_KAMAO_BOUNTIES = [
  { id: 'b_chugli', title: 'Daily Chugli Streak', desc: 'Send 1 verified mohalla update', reward: 50 },
  { id: 'b_daat', title: 'Survived Baap ki Daat', desc: 'Pick up call within 3 rings', reward: 120 },
  { id: 'b_cam', title: 'Uski woh Aankhein Shot', desc: 'Capture a portrait in 16 MB RAM', reward: 75 },
  { id: 'b_kernel', title: 'Zero-Android Tax Refund', desc: 'Keep RAM under 250 MB', reward: 200 },
];

export const INITIAL_PHOTOS: CapturedPhoto[] = [
  {
    id: 'mem_1',
    dataUrl: '/src/assets/images/aankhein_viewfinder_1795349606979.jpg',
    filterName: 'Ishq-e-Bina',
    timestamp: '17:12',
    sizeKb: 142,
    caption: 'Golden hour by the old window',
    favorite: true,
  },
  {
    id: 'mem_2',
    dataUrl: '/src/assets/images/yaadein_chai_evening_1795351166940.jpg',
    filterName: 'Natural',
    timestamp: 'Yesterday',
    sizeKb: 186,
    caption: 'Do kulhad chai aur shaam ki baarish',
    favorite: true,
  },
  {
    id: 'mem_3',
    dataUrl: '/src/assets/images/yaadein_rain_window_1795351166337.jpg',
    filterName: 'Nazar-e-Karam',
    timestamp: '2 Nov',
    sizeKb: 164,
    caption: 'Last local train from platform 2',
    favorite: false,
  },
];

export const SANGEET_TRACKS: MusicTrack[] = [
  {
    id: 'tr_1',
    title: 'Raat Ka Safar (Lo-Fi)',
    artist: 'Midnight Mohalla',
    album: 'Hostel Tapes Vol. 1',
    durationSec: 164,
    bpm: 78,
    notes: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 349.23],
    waveform: 'sine',
    accent: '#E11D48',
  },
  {
    id: 'tr_2',
    title: 'Kulhad Chai & Baarish',
    artist: 'Tapri Acoustic',
    album: 'Monsoon 35mm',
    durationSec: 192,
    bpm: 70,
    notes: [220.0, 261.63, 329.63, 392.0, 349.23, 329.63, 293.66, 261.63],
    waveform: 'triangle',
    accent: '#D97706',
  },
  {
    id: 'tr_3',
    title: 'Hostel Rooftop 2AM',
    artist: 'Cortex-A53 Chill',
    album: '1 GB RAM Sessions',
    durationSec: 148,
    bpm: 92,
    notes: [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 392.0],
    waveform: 'sine',
    accent: '#0284C7',
  },
  {
    id: 'tr_4',
    title: '1.1 GHz Midnight Drive',
    artist: 'Wayland Synth',
    album: 'Zero-Android OST',
    durationSec: 175,
    bpm: 108,
    notes: [196.0, 246.94, 293.66, 392.0, 440.0, 392.0, 293.66, 246.94],
    waveform: 'triangle',
    accent: '#059669',
  },
];

function offsetDateKey(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const INITIAL_CALENDAR_EVENTS: CalendarEvent[] = [
  {
    id: 'cal_1',
    dateKey: offsetDateKey(0),
    title: 'Papa se Daat Hearing (14 Missed Calls)',
    time: '18:00',
    category: 'hearing',
    done: false,
  },
  {
    id: 'cal_2',
    dateKey: offsetDateKey(0),
    title: 'Tapri Cutting Chai & Samosa Break',
    time: '16:30',
    category: 'chai',
    done: true,
  },
  {
    id: 'cal_3',
    dateKey: offsetDateKey(0),
    title: 'Pados Wali Aunty Mohalla Tea Briefing',
    time: '20:15',
    category: 'chugli',
    done: false,
  },
  {
    id: 'cal_4',
    dateKey: offsetDateKey(1),
    title: 'Sharma Ji ke Bete ka Kernel Patch Review',
    time: '11:00',
    category: 'tech',
    done: false,
  },
  {
    id: 'cal_5',
    dateKey: offsetDateKey(3),
    title: 'Momos Split Settlement via Paisa Udao',
    time: '19:00',
    category: 'chai',
    done: false,
  },
  {
    id: 'cal_6',
    dateKey: offsetDateKey(-2),
    title: 'Uski Yaadein DCIM Backup to eMMC',
    time: '21:30',
    category: 'hearing',
    done: true,
  },
];
