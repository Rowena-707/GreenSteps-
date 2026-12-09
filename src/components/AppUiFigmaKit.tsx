import React, { useState } from 'react';
import {
  BatteryCharging,
  Check,
  Copy,
  Download,
  Gift,
  Layers,
  Leaf,
  MapPin,
  Smartphone,
  Sparkles,
} from 'lucide-react';

export type AppScreenId = 'home' | 'map' | 'rewards' | 'tile';

interface RewardItem {
  id: string;
  title: string;
  partner: string;
  cost: number;
}

const REWARDS: RewardItem[] = [
  { id: 'coffee', title: 'خصم 15% ضيافة محلية', partner: 'محطة جادة قباء الأولى', cost: 120 },
  { id: 'water', title: 'عبوة مياه مبردة مجانية', partner: 'نقاط التبريد البيئية', cost: 60 },
  { id: 'tree', title: 'رعاية شتلة خضراء باسمك', partner: 'الوحدات البيئية للممر', cost: 240 },
  { id: 'tour', title: 'بطاقة جولة معالم قباء', partner: 'مسار السياحة المستدامة', cost: 200 },
];

const LANDMARK_OPTIONS = [
  { id: 'quba', name: 'جادة قباء', distance: '200 م قطاع تجريبي · 3 محطات', power: '36 Wh', cool: '-1.4°م' },
  { id: 'nabawi', name: 'محيط المسجد النبوي', distance: 'ساحات المشاة المحيطة', power: '54 Wh', cool: '-1.8°م' },
  { id: 'uhud', name: 'مسار جبل أحد', distance: 'مسار الزوار التاريخي', power: '28 Wh', cool: '-1.1°م' },
];

function buildScreenSvg(screen: AppScreenId, points: number): string {
  const w = 390;
  const h = 844;

  const commonHeader = (title: string, sub: string) => `
    <rect x="0" y="0" width="${w}" height="${h}" rx="40" fill="#F6F5F1"/>
    <rect x="0" y="0" width="${w}" height="104" fill="#0E3B33"/>
    <text x="358" y="54" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="20" font-weight="700" fill="#FFFFFF">${title}</text>
    <text x="358" y="80" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="12" fill="#A7F3D0">${sub}</text>
    <text x="32" y="54" text-anchor="start" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="14" font-weight="700" fill="#4ADE80">GreenSteps</text>
  `;

  const bottomNav = (active: AppScreenId) => {
    const tabs: { id: AppScreenId; label: string; x: number }[] = [
      { id: 'home', label: 'الرئيسية', x: 341 },
      { id: 'map', label: 'المسار', x: 244 },
      { id: 'rewards', label: 'المكافآت', x: 146 },
      { id: 'tile', label: 'البلاطة', x: 49 },
    ];
    return `
      <rect x="0" y="760" width="${w}" height="84" fill="#FFFFFF"/>
      <line x1="0" y1="760" x2="${w}" y2="760" stroke="#DCE4E0" stroke-width="1"/>
      ${tabs
        .map(
          (t) => `
        <circle cx="${t.x}" cy="788" r="8" fill="${t.id === active ? '#0E3B33' : '#CBD5D1'}"/>
        <text x="${t.x}" y="814" text-anchor="middle" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="11" font-weight="${t.id === active ? '700' : '500'}" fill="${t.id === active ? '#0E3B33' : '#51635E'}">${t.label}</text>
      `
        )
        .join('')}
    `;
  };

  if (screen === 'home') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      ${commonHeader('لوحة الأثر الفوري', 'جادة قباء · القطاع التجريبي')}
      <rect x="24" y="124" width="342" height="148" rx="20" fill="#FFFFFF" stroke="#DCE4E0" stroke-width="1"/>
      <text x="342" y="156" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="13" fill="#51635E">خطوات اليوم</text>
      <text x="342" y="204" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="40" font-weight="700" fill="#0E3B33">8,420</text>
      <line x1="48" y1="222" x2="342" y2="222" stroke="#EAEFEA" stroke-width="1"/>
      <text x="342" y="248" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="13" fill="#51635E">الطاقة النظيفة المولّدة</text>
      <text x="48" y="248" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="16" font-weight="700" fill="#16A34A">36 Wh</text>

      <rect x="24" y="288" width="342" height="190" rx="20" fill="#FFFFFF" stroke="#DCE4E0" stroke-width="1"/>
      <text x="342" y="320" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="14" font-weight="600" fill="#14201D">نشاط توليد الطاقة الأسبوعي</text>
      <rect x="52" y="392" width="36" height="60" rx="6" fill="#86EFAC"/>
      <rect x="108" y="370" width="36" height="82" rx="6" fill="#4ADE80"/>
      <rect x="164" y="352" width="36" height="100" rx="6" fill="#4ADE80"/>
      <rect x="220" y="366" width="36" height="86" rx="6" fill="#4ADE80"/>
      <rect x="276" y="338" width="36" height="114" rx="6" fill="#16A34A"/>

      <rect x="24" y="494" width="342" height="132" rx="20" fill="#EBF2EF" stroke="#B6D1C6" stroke-width="1"/>
      <text x="342" y="528" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="13" fill="#0E3B33">النقاط الخضراء المكتسبة</text>
      <text x="342" y="572" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="34" font-weight="700" fill="#0E3B33">+${points}</text>
      <text x="48" y="570" text-anchor="start" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="12" fill="#16A34A">سلوك صديق للبيئة</text>

      <rect x="24" y="646" width="342" height="52" rx="14" fill="#0E3B33"/>
      <text x="195" y="677" text-anchor="middle" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="15" font-weight="600" fill="#FFFFFF">استبدل نقاطك بمزايا</text>
      ${bottomNav('home')}
    </svg>`;
  }

  if (screen === 'map') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      ${commonHeader('مسارات المدينة الذكية', 'جادة قباء · المسجد النبوي · جبل أحد')}
      <rect x="24" y="124" width="342" height="220" rx="20" fill="#0D2621"/>
      <polygon points="155,154 235,154 310,324 80,324" fill="#163E35"/>
      <rect x="170" y="182" width="50" height="16" rx="4" fill="#4ADE80"/>
      <rect x="155" y="216" width="80" height="18" rx="4" fill="#22C55E"/>
      <rect x="140" y="254" width="110" height="20" rx="4" fill="#4ADE80"/>
      <circle cx="88" cy="212" r="18" fill="#16A34A"/>
      <circle cx="302" cy="212" r="18" fill="#16A34A"/>
      <text x="195" y="310" text-anchor="middle" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="12" fill="#A7F3D0">جادة قباء · 3 محطات قياس تفاعلية</text>

      <rect x="24" y="362" width="163" height="96" rx="16" fill="#FFFFFF" stroke="#DCE4E0" stroke-width="1"/>
      <text x="167" y="394" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="12" fill="#51635E">امتصاص الكربون</text>
      <text x="167" y="432" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="22" font-weight="700" fill="#0E3B33">1.8 kg</text>

      <rect x="203" y="362" width="163" height="96" rx="16" fill="#FFFFFF" stroke="#DCE4E0" stroke-width="1"/>
      <text x="346" y="394" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="12" fill="#51635E">تلطيف الأجواء</text>
      <text x="346" y="432" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="22" font-weight="700" fill="#16A34A">-1.4 °C</text>

      <rect x="24" y="476" width="342" height="72" rx="16" fill="#FFFFFF" stroke="#DCE4E0" stroke-width="1"/>
      <text x="342" y="506" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="14" font-weight="600" fill="#14201D">جادة قباء (نشط)</text>
      <text x="342" y="530" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="12" fill="#51635E">200 م قطاع تجريبي · إنارة LED متصلة بالخطوات</text>

      <rect x="24" y="564" width="342" height="72" rx="16" fill="#FFFFFF" stroke="#DCE4E0" stroke-width="1"/>
      <text x="342" y="594" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="14" font-weight="600" fill="#14201D">محيط المسجد النبوي</text>
      <text x="342" y="618" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="12" fill="#51635E">وحدات خضراء مدمجة لتنقية الهواء</text>
      ${bottomNav('map')}
    </svg>`;
  }

  if (screen === 'rewards') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      ${commonHeader('المزايا والمكافآت', 'استبدل نقاطك الخضراء لدى الشركاء')}
      <rect x="24" y="124" width="342" height="106" rx="20" fill="#0E3B33"/>
      <text x="342" y="160" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="13" fill="#A7F3D0">رصيدك المتاح</text>
      <text x="342" y="204" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="34" font-weight="700" fill="#FFFFFF">+${points}</text>
      <text x="48" y="200" text-anchor="start" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="13" fill="#4ADE80">نقطة خضراء</text>

      ${REWARDS.map((r, i) => {
        const y = 250 + i * 112;
        return `
          <rect x="24" y="${y}" width="342" height="96" rx="16" fill="#FFFFFF" stroke="#DCE4E0" stroke-width="1"/>
          <text x="342" y="${y + 34}" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="15" font-weight="600" fill="#14201D">${r.title}</text>
          <text x="342" y="${y + 58}" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="12" fill="#51635E">${r.partner}</text>
          <rect x="40" y="${y + 28}" width="84" height="38" rx="10" fill="#EBF2EF"/>
          <text x="82" y="${y + 52}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="13" font-weight="700" fill="#0E3B33">${r.cost} نقطة</text>
        `;
      }).join('')}
      ${bottomNav('rewards')}
    </svg>`;
  }

  // tile screen
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    ${commonHeader('تقنية البلاطة الذكية', 'ثلاث طبقات فوق الممر القائم')}
    <rect x="24" y="124" width="342" height="236" rx="20" fill="#0D2621"/>
    <rect x="64" y="156" width="262" height="32" rx="6" fill="#D5CFC2"/>
    <rect x="76" y="196" width="238" height="62" rx="6" fill="#153830"/>
    <rect x="155" y="210" width="80" height="10" rx="3" fill="#4ADE80"/>
    <rect x="155" y="228" width="80" height="10" rx="3" fill="#2DD4BF"/>
    <rect x="76" y="266" width="238" height="58" rx="8" fill="#09211B"/>
    <rect x="104" y="282" width="182" height="24" rx="5" fill="#16A34A"/>

    <rect x="24" y="380" width="342" height="92" rx="16" fill="#FFFFFF" stroke="#DCE4E0" stroke-width="1"/>
    <text x="342" y="414" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="15" font-weight="600" fill="#14201D">01. البلاطة السطحية</text>
    <text x="342" y="442" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="12" fill="#51635E">طبقة مانعة للانزلاق تتحمل أحمال المشاة</text>

    <rect x="24" y="486" width="342" height="92" rx="16" fill="#FFFFFF" stroke="#DCE4E0" stroke-width="1"/>
    <text x="342" y="520" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="15" font-weight="600" fill="#14201D">02. الزنبرك والأقراص الكهرضغطية</text>
    <text x="342" y="548" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="12" fill="#51635E">تحوّل الهبوط المليمتري للخطوة إلى كهرباء</text>

    <rect x="24" y="592" width="342" height="92" rx="16" fill="#FFFFFF" stroke="#DCE4E0" stroke-width="1"/>
    <text x="342" y="626" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="15" font-weight="600" fill="#14201D">03. التجميع والحماية</text>
    <text x="342" y="654" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="12" fill="#51635E">وحدة محمية من الماء تغذي إنارة LED ليلاً</text>
    ${bottomNav('tile')}
  </svg>`;
}

function buildAllScreensFigmaSheetSvg(points: number): string {
  const screens: AppScreenId[] = ['home', 'map', 'rewards', 'tile'];
  const gap = 48;
  const w = 390 * 4 + gap * 5; // 1800
  const h = 844 + 120; // 964
  const embedded = screens
    .map((id, idx) => {
      const x = gap + idx * (390 + gap);
      const inner = buildScreenSvg(id, points)
        .replace(/^<svg[^>]*>/, '')
        .replace(/<\/svg>$/, '');
      return `<g transform="translate(${x}, 76)">${inner}</g>`;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <rect x="0" y="0" width="${w}" height="${h}" fill="#E8ECEA"/>
    <text x="${w - 48}" y="44" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="22" font-weight="700" fill="#0E3B33">GreenSteps Mobile UI Kit — 4 Screens (390×844)</text>
    ${embedded}
  </svg>`;
}

export interface AppUiFigmaKitProps {
  defaultViewMode?: 'prototype' | 'artboards';
}

export const AppUiFigmaKit: React.FC<AppUiFigmaKitProps> = ({
  defaultViewMode = 'prototype',
}) => {
  const [activeScreen, setActiveScreen] = useState<AppScreenId>('home');
  const [viewMode, setViewMode] = useState<'prototype' | 'artboards'>(defaultViewMode);
  const [points, setPoints] = useState(240);
  const [redeemedIds, setRedeemedIds] = useState<string[]>([]);
  const [selectedLandmark, setSelectedLandmark] = useState('quba');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopySvg = async (key: string, svgMarkup: string) => {
    try {
      await navigator.clipboard.writeText(svgMarkup);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2500);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleDownloadSvg = (filename: string, svgMarkup: string) => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  const handleRedeem = (item: RewardItem) => {
    if (redeemedIds.includes(item.id) || points < item.cost) return;
    setPoints((p) => p - item.cost);
    setRedeemedIds((prev) => [...prev, item.id]);
  };

  const renderPhoneContent = (screen: AppScreenId) => {
    const screenTitles: Record<AppScreenId, { title: string; sub: string }> = {
      home: { title: 'لوحة الأثر الفوري', sub: 'جادة قباء · القطاع التجريبي' },
      map: { title: 'مسارات المدينة الذكية', sub: 'جادة قباء · المسجد النبوي · جبل أحد' },
      rewards: { title: 'المزايا والمكافآت', sub: 'استبدل نقاطك الخضراء لدى الشركاء' },
      tile: { title: 'تقنية البلاطة الذكية', sub: 'ثلاث طبقات فوق الممر القائم' },
    };

    const activeLandmark =
      LANDMARK_OPTIONS.find((l) => l.id === selectedLandmark) || LANDMARK_OPTIONS[0];

    return (
      <div className="w-[320px] sm:w-[348px] bg-[#F6F5F1] rounded-[34px] border-[6px] border-[#11241F] overflow-hidden flex flex-col text-right select-none shrink-0">
        {/* Mobile App Top Header */}
        <div className="bg-[#0E3B33] px-5 pt-6 pb-4 flex items-center justify-between">
          <div>
            <div className="text-base font-bold text-white leading-tight">
              {screenTitles[screen].title}
            </div>
            <div className="text-[11px] text-[#A7F3D0] mt-0.5">{screenTitles[screen].sub}</div>
          </div>
          <span className="font-display text-xs font-bold text-[#4ADE80]">GreenSteps</span>
        </div>

        {/* Mobile Scrollable Body */}
        <div className="p-4 space-y-3.5 min-h-[470px] flex-1">
          {screen === 'home' && (
            <>
              <div className="bg-white border border-[#DCE4E0] rounded-2xl p-4 space-y-2">
                <div className="text-xs text-[#51635E]">خطوات اليوم</div>
                <div className="font-mono-tabular text-3xl font-bold text-[#0E3B33]">8,420</div>
                <div className="pt-2 border-t border-[#EAEFEA] flex items-center justify-between text-xs">
                  <span className="text-[#51635E]">الطاقة النظيفة المولّدة</span>
                  <span className="font-mono-tabular font-bold text-[#16A34A]">36 Wh</span>
                </div>
              </div>

              <div className="bg-white border border-[#DCE4E0] rounded-2xl p-4 space-y-3">
                <div className="text-xs font-semibold text-[#14201D]">
                  نشاط توليد الطاقة الأسبوعي
                </div>
                <div className="h-24 flex items-end justify-between gap-2.5 px-2 pt-2">
                  {[48, 65, 82, 70, 100].map((pct, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                      <div
                        className={`w-full rounded-md ${
                          i === 4 ? 'bg-[#16A34A]' : 'bg-[#4ADE80]'
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#EBF2EF] border border-[#B6D1C6] rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs text-[#0E3B33]">النقاط الخضراء المكتسبة</div>
                  <div className="font-mono-tabular text-2xl font-bold text-[#0E3B33] mt-0.5">
                    +{points}
                  </div>
                </div>
                <div className="text-xs font-medium text-[#16A34A]">سلوك صديق للبيئة</div>
              </div>

              <button
                type="button"
                onClick={() => setActiveScreen('rewards')}
                className="w-full min-h-[46px] rounded-xl bg-[#0E3B33] text-white text-sm font-semibold hover:bg-[#134D43] transition-colors cursor-pointer"
              >
                استبدل نقاطك بمزايا
              </button>
            </>
          )}

          {screen === 'map' && (
            <>
              <div className="bg-[#0D2621] rounded-2xl p-4 text-center space-y-3">
                <div className="mx-auto w-36 h-24 relative flex flex-col items-center justify-center gap-1.5">
                  <div className="w-16 h-2.5 rounded bg-[#4ADE80]" />
                  <div className="w-24 h-3 rounded bg-[#22C55E]" />
                  <div className="w-32 h-3.5 rounded bg-[#4ADE80]" />
                </div>
                <div className="text-xs text-[#A7F3D0]">
                  {activeLandmark.name} · {activeLandmark.distance}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-white border border-[#DCE4E0] rounded-xl p-3">
                  <div className="text-[11px] text-[#51635E]">الطاقة بالموقع</div>
                  <div className="font-mono-tabular text-lg font-bold text-[#0E3B33] mt-0.5">
                    {activeLandmark.power}
                  </div>
                </div>
                <div className="bg-white border border-[#DCE4E0] rounded-xl p-3">
                  <div className="text-[11px] text-[#51635E]">تلطيف الأجواء</div>
                  <div className="font-mono-tabular text-lg font-bold text-[#16A34A] mt-0.5">
                    {activeLandmark.cool}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {LANDMARK_OPTIONS.map((site) => (
                  <button
                    key={site.id}
                    type="button"
                    onClick={() => setSelectedLandmark(site.id)}
                    className={`w-full text-right p-3 rounded-xl border transition-colors cursor-pointer ${
                      selectedLandmark === site.id
                        ? 'bg-[#EBF2EF] border-[#0E3B33]'
                        : 'bg-white border-[#DCE4E0]'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#14201D]">{site.name}</div>
                    <div className="text-[11px] text-[#51635E] mt-0.5">{site.distance}</div>
                  </button>
                ))}
              </div>
            </>
          )}

          {screen === 'rewards' && (
            <>
              <div className="bg-[#0E3B33] rounded-2xl p-4 flex items-center justify-between text-white">
                <div>
                  <div className="text-xs text-[#A7F3D0]">رصيدك المتاح</div>
                  <div className="font-mono-tabular text-2xl font-bold mt-0.5">+{points}</div>
                </div>
                <div className="text-xs text-[#4ADE80]">نقطة خضراء</div>
              </div>

              <div className="space-y-2.5">
                {REWARDS.map((item) => {
                  const isRedeemed = redeemedIds.includes(item.id);
                  const canRedeem = !isRedeemed && points >= item.cost;
                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-[#DCE4E0] rounded-xl p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#14201D] truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[#51635E] truncate mt-0.5">
                          {item.partner}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canRedeem && !isRedeemed}
                        onClick={() => handleRedeem(item)}
                        className={`px-3 py-2 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          isRedeemed
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : canRedeem
                            ? 'bg-[#EBF2EF] text-[#0E3B33] hover:bg-[#0E3B33] hover:text-white'
                            : 'bg-[#F1F4F2] text-[#8FA09A] cursor-not-allowed'
                        }`}
                      >
                        {isRedeemed ? 'تم الاستبدال' : `${item.cost} نقطة`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {screen === 'tile' && (
            <>
              <div className="bg-[#0D2621] rounded-2xl p-4 space-y-2">
                <div className="h-5 rounded bg-[#D5CFC2]" />
                <div className="h-9 rounded bg-[#153830] flex items-center justify-center gap-1.5 px-4">
                  <div className="w-16 h-2 rounded bg-[#4ADE80]" />
                  <div className="w-16 h-2 rounded bg-[#2DD4BF]" />
                </div>
                <div className="h-8 rounded bg-[#09211B] flex items-center justify-center px-3">
                  <div className="w-full h-3 rounded bg-[#16A34A]" />
                </div>
              </div>

              <div className="space-y-2">
                {[
                  { n: '01', t: 'البلاطة السطحية', d: 'مانعة للانزلاق وتندمج فوق الممر القائم' },
                  { n: '02', t: 'الزنبرك والأقراص', d: 'تحويل الضغط الميكانيكي إلى كهرباء' },
                  { n: '03', t: 'التجميع والحماية', d: 'تغذية إنارة LED التفاعلية على المسار' },
                ].map((layer) => (
                  <div
                    key={layer.n}
                    className="bg-white border border-[#DCE4E0] rounded-xl p-3 space-y-0.5"
                  >
                    <div className="text-xs font-semibold text-[#14201D]">
                      <span className="font-mono-tabular text-[#16A34A] ml-1.5">{layer.n}</span>
                      {layer.t}
                    </div>
                    <div className="text-[11px] text-[#51635E]">{layer.d}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Mobile Bottom Tab Bar (Thumb Zone) */}
        <div className="bg-white border-t border-[#DCE4E0] grid grid-cols-4 h-16 px-1">
          {[
            { id: 'home' as const, label: 'الرئيسية', Icon: BatteryCharging },
            { id: 'map' as const, label: 'المسار', Icon: MapPin },
            { id: 'rewards' as const, label: 'المكافآت', Icon: Gift },
            { id: 'tile' as const, label: 'البلاطة', Icon: Layers },
          ].map(({ id, label, Icon }) => {
            const active = screen === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveScreen(id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer transition-colors ${
                  active ? 'text-[#0E3B33]' : 'text-[#6A7B76] hover:text-[#14201D]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className={`text-[10px] ${active ? 'font-bold' : 'font-medium'}`}>
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <section id="app-ui" className="pt-8 border-t border-[#DCE4E0] space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl space-y-1.5">
          <h2 className="text-2xl font-bold text-[#14201D]">
            04. واجهة تطبيق الزوار (تفاعلية + جاهزة للنسخ إلى Figma)
          </h2>
          <p className="text-sm text-[#51635E] leading-relaxed">
            تصميم 4 شاشات كاملة للتطبيق بمقاس قياسي (<span className="font-mono-tabular">390×844</span>) مستوحاة من العرض التقديمي. يمكنك تجربة التطبيق مباشرة أو نسخ أي شاشة بصيغة <span className="font-mono-tabular">SVG</span> ولصقها فوراً داخل <strong>Figma</strong> كطبقات متجهة قابلة للتعديل.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F1F4F2] rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('prototype')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'prototype'
                  ? 'bg-[#0E3B33] text-white'
                  : 'text-[#42544F] hover:text-[#14201D]'
              }`}
            >
              نموذج تفاعلي
            </button>
            <button
              type="button"
              onClick={() => setViewMode('artboards')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'artboards'
                  ? 'bg-[#0E3B33] text-white'
                  : 'text-[#42544F] hover:text-[#14201D]'
              }`}
            >
              جميع الشاشات (4)
            </button>
          </div>
        </div>
      </div>

      {/* Figma Export Master Toolbar */}
      <div className="bg-white border border-[#DCE4E0] rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm font-semibold text-[#14201D] flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#0E3B33]" />
            <span>نقل الواجهات إلى Figma بطبقات متجهة قابلة للتعديل</span>
          </div>
          <p className="text-xs text-[#51635E]">
            اضغط «نسخ لوحة الشاشات الأربع» ثم افتح ملفك في Figma واضغط <span className="font-mono-tabular">Ctrl+V</span> (أو <span className="font-mono-tabular">Cmd+V</span>) أو اسحب ملف الـ SVG إلى اللوحة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleCopySvg('all', buildAllScreensFigmaSheetSvg(points))}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0E3B33] text-white text-xs sm:text-sm font-semibold hover:bg-[#134D43] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'all' ? <Check className="w-4 h-4 text-[#4ADE80]" /> : <Copy className="w-4 h-4" />}
            <span>
              {copiedKey === 'all' ? 'تم النسخ — الصق داخل Figma' : 'نسخ الشاشات الأربع لـ Figma'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              handleDownloadSvg('greensteps-ui-4-screens-figma.svg', buildAllScreensFigmaSheetSvg(points))
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D4DFDA] bg-white text-[#14201D] text-xs sm:text-sm font-medium hover:bg-[#F3F6F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>تنزيل ملف Figma SVG</span>
          </button>
        </div>
      </div>

      {/* Prototype or Artboard Grid */}
      {viewMode === 'prototype' ? (
        <div className="bg-white border border-[#DCE4E0] rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex justify-center">
            {renderPhoneContent(activeScreen)}
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#16A34A] flex items-center gap-1.5">
                <Leaf className="w-3.5 h-3.5" />
                <span>تجربة المستخدم في المسار التفاعلي</span>
              </div>
              <h3 className="text-xl font-bold text-[#14201D]">
                تصفّح الشاشات الأربع أو انسخ الشاشة الحالية إلى Figma
              </h3>
              <p className="text-sm text-[#42544F] leading-relaxed">
                يمكنك الضغط داخل شاشة الجوال لتبديل التبويبات، استبدال النقاط الخضراء، أو استعراض معالم المدينة المنورة، ثم تصدير أي شاشة منفردة بصيغة SVG إلى Figma.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { id: 'home' as const, name: '01. لوحة الأثر', desc: '8,420 خطوة · 36 Wh · +240' },
                { id: 'map' as const, name: '02. خريطة المسار', desc: 'جادة قباء · النبوي · أحد' },
                { id: 'rewards' as const, name: '03. المزايا والمكافآت', desc: 'استبدال النقاط الخضراء' },
                { id: 'tile' as const, name: '04. البلاطة الذكية', desc: 'تفصيل الطبقات الثلاث' },
              ].map((item) => {
                const selected = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveScreen(item.id)}
                    className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#EBF2EF] border-[#0E3B33]'
                        : 'bg-[#FAFBF9] border-[#E4EAE7] hover:border-[#B6C7C0]'
                    }`}
                  >
                    <div className="text-sm font-semibold text-[#14201D]">{item.name}</div>
                    <div className="text-xs text-[#51635E] mt-1">{item.desc}</div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  handleCopySvg(activeScreen, buildScreenSvg(activeScreen, points))
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#16A34A] text-white text-xs sm:text-sm font-semibold hover:bg-[#15803D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedKey === activeScreen ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>
                  {copiedKey === activeScreen
                    ? 'تم نسخ الشاشة بصيغة SVG'
                    : 'نسخ هذه الشاشة لـ Figma'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleDownloadSvg(
                    `greensteps-${activeScreen}-390x844.svg`,
                    buildScreenSvg(activeScreen, points)
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D4DFDA] text-[#14201D] text-xs sm:text-sm font-medium hover:bg-[#F3F6F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>تنزيل SVG منفرد</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 justify-items-center">
          {(['home', 'map', 'rewards', 'tile'] as AppScreenId[]).map((sid, idx) => (
            <div key={sid} className="space-y-3 flex flex-col items-center">
              <div className="w-full flex items-center justify-between px-1">
                <span className="font-mono-tabular text-xs font-semibold text-[#0E3B33]">
                  0{idx + 1} · 390×844
                </span>
                <button
                  type="button"
                  onClick={() => handleCopySvg(sid, buildScreenSvg(sid, points))}
                  className="text-xs font-medium text-[#16A34A] hover:underline cursor-pointer"
                >
                  {copiedKey === sid ? 'تم النسخ' : 'نسخ لـ Figma'}
                </button>
              </div>
              {renderPhoneContent(sid)}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
