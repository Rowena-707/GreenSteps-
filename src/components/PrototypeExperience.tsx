import React, { useState } from 'react';
import {
  ArrowRight,
  BatteryCharging,
  Check,
  Copy,
  Footprints,
  Gift,
  Layers,
  Leaf,
  MapPin,
  RotateCcw,
  Sparkles,
} from 'lucide-react';

type ProtoScreen = 'splash' | 'home' | 'map' | 'rewards' | 'tile';

interface RewardItem {
  id: string;
  title: string;
  partner: string;
  cost: number;
}

const PROTOTYPE_REWARDS: RewardItem[] = [
  { id: 'water', title: 'عبوة مياه مبردة مجانية', partner: 'نقاط التبريد البيئية', cost: 60 },
  { id: 'coffee', title: 'خصم 15% ضيافة محلية', partner: 'محطة جادة قباء الأولى', cost: 120 },
  { id: 'tour', title: 'بطاقة جولة معالم قباء', partner: 'مسار السياحة المستدامة', cost: 200 },
  { id: 'tree', title: 'رعاية شتلة خضراء باسمك', partner: 'الوحدات البيئية للممر', cost: 240 },
];

const LANDMARKS = [
  {
    id: 'quba',
    name: 'جادة قباء',
    subtitle: 'قطاع تجريبي 200 م · 3 محطات',
    tilesLit: 18,
    co2: '1.8 كجم',
    cooling: '-1.4°م',
  },
  {
    id: 'nabawi',
    name: 'محيط المسجد النبوي',
    subtitle: 'ساحات المشاة المحيطة',
    tilesLit: 26,
    co2: '2.5 كجم',
    cooling: '-1.8°م',
  },
  {
    id: 'uhud',
    name: 'مسار جبل أحد',
    subtitle: 'مسار الزوار التاريخي',
    tilesLit: 14,
    co2: '1.3 كجم',
    cooling: '-1.1°م',
  },
];

interface PrototypeExperienceProps {
  onExitToStudio?: () => void;
}

export const PrototypeExperience: React.FC<PrototypeExperienceProps> = ({
  onExitToStudio,
}) => {
  const [screen, setScreen] = useState<ProtoScreen>('splash');
  const [steps, setSteps] = useState(8420);
  const [energyWh, setEnergyWh] = useState(36.0);
  const [points, setPoints] = useState(240);
  const [tilePressed, setTilePressed] = useState(false);
  const [redeemedIds, setRedeemedIds] = useState<string[]>([]);
  const [selectedSite, setSelectedSite] = useState('quba');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const prototypeUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?view=prototype`
      : '/?view=prototype';

  const handleSimulateSteps = (addedSteps: number) => {
    setTilePressed(true);
    setSteps((s) => s + addedSteps);
    setEnergyWh((w) => Number((w + addedSteps * 0.0043).toFixed(1)));
    setPoints((p) => p + Math.round(addedSteps * 0.03));
    setTimeout(() => setTilePressed(false), 320);
    if (screen === 'splash') {
      setScreen('home');
    }
  };

  const handleRedeem = (item: RewardItem) => {
    if (redeemedIds.includes(item.id) || points < item.cost) return;
    setPoints((p) => p - item.cost);
    setRedeemedIds((prev) => [...prev, item.id]);
  };

  const handleReset = () => {
    setScreen('splash');
    setSteps(8420);
    setEnergyWh(36.0);
    setPoints(240);
    setRedeemedIds([]);
    setSelectedSite('quba');
    setTilePressed(false);
  };

  const handleCopyPrototypeUrl = async () => {
    try {
      await navigator.clipboard.writeText(prototypeUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      setCopiedUrl(false);
    }
  };

  const activeLandmark = LANDMARKS.find((l) => l.id === selectedSite) || LANDMARKS[0];
  const screenOrder: ProtoScreen[] = ['splash', 'home', 'map', 'rewards', 'tile'];
  const screenTitles: Record<ProtoScreen, string> = {
    splash: 'شاشة البدء',
    home: 'لوحة الأثر اليومية',
    map: 'جادة قباء والمعالم',
    rewards: 'المكافآت',
    tile: 'البلاطة الذكية',
  };

  return (
    <div className="min-h-screen bg-[#101D1A] text-[#F6F5F1] flex flex-col">
      {/* Focused Prototype Top Bar */}
      <header className="border-b border-[#223A34] bg-[#0D1815]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <span className="font-display text-lg font-bold text-[#4ADE80] whitespace-nowrap shrink-0">
              GreenSteps
            </span>
            <span className="text-xs text-[#9EC5BA] hidden sm:inline">
              · بروتوتايب تفاعلي
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyPrototypeUrl}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A332D] border border-[#2C4E45] text-xs font-medium text-[#E2ECE8] hover:bg-[#22423A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedUrl ? (
                <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedUrl ? 'تم نسخ الرابط' : 'نسخ رابط البروتوتايب'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#2C4E45] text-xs font-medium text-[#C5D6D0] hover:bg-[#1A332D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">إعادة ضبط</span>
            </button>

            {onExitToStudio && (
              <button
                type="button"
                onClick={onExitToStudio}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>الاستوديو الكامل</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Prototype Interactive Stage */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left/Right Interactive Mobile Frame */}
        <div className="lg:col-span-5 flex flex-col items-center gap-4">
          <div className="w-[330px] sm:w-[360px] h-[690px] bg-[#F6F5F1] text-[#14201D] rounded-[38px] border-[7px] border-[#253C36] overflow-hidden flex flex-col shadow-2xl">
            {screen === 'splash' ? (
              <div className="flex-1 bg-[#0E3B33] text-white p-7 flex flex-col justify-between">
                <div className="space-y-2 pt-6">
                  <div className="font-display text-2xl font-bold text-[#4ADE80]">
                    GreenSteps
                  </div>
                  <p className="text-xs text-[#A7F3D0]">
                    فريق درب · مسار السياحة المستدامة
                  </p>
                </div>

                <div className="space-y-5">
                  <div className="bg-[#154A40] border border-[#276B5D] rounded-2xl p-5 space-y-3">
                    <div className="flex gap-1.5">
                      <div className="h-2.5 flex-1 rounded bg-[#D5CFC2]" />
                      <div className="h-2.5 flex-1 rounded bg-[#4ADE80]" />
                      <div className="h-2.5 flex-1 rounded bg-[#2DD4BF]" />
                    </div>
                    <p className="text-sm leading-relaxed text-[#E7F4EF]">
                      كل خطوة تخطوها على الممر الذكي في المدينة المنورة تولّد طاقة نظيفة وتضيء المسار وتمنحك نقاطاً خضراء.
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-[#0B2D27] rounded-xl p-2.5">
                      <div className="font-mono-tabular text-sm font-bold text-[#4ADE80]">
                        3
                      </div>
                      <div className="text-[10px] text-[#B7D7CC] mt-0.5">طبقات ذكية</div>
                    </div>
                    <div className="bg-[#0B2D27] rounded-xl p-2.5">
                      <div className="font-mono-tabular text-sm font-bold text-[#4ADE80]">
                        200m
                      </div>
                      <div className="text-[10px] text-[#B7D7CC] mt-0.5">جادة قباء</div>
                    </div>
                    <div className="bg-[#0B2D27] rounded-xl p-2.5">
                      <div className="font-mono-tabular text-sm font-bold text-[#4ADE80]">
                        LED
                      </div>
                      <div className="text-[10px] text-[#B7D7CC] mt-0.5">إنارة فورية</div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setScreen('home')}
                  className="w-full min-h-[48px] rounded-xl bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D] transition-colors cursor-pointer"
                >
                  ابدأ التجربة التفاعلية
                </button>
              </div>
            ) : (
              <>
                {/* Inner App Header */}
                <div className="bg-[#0E3B33] px-5 pt-6 pb-4 flex items-center justify-between">
                  <div>
                    <div className="text-base font-bold text-white leading-tight">
                      {screenTitles[screen]}
                    </div>
                    <div className="text-[11px] text-[#A7F3D0] mt-0.5">
                      {activeLandmark.name} · متزامن لحظياً
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setScreen('splash')}
                    className="font-display text-xs font-bold text-[#4ADE80] cursor-pointer"
                  >
                    GreenSteps
                  </button>
                </div>

                {/* Screen Body */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                  {screen === 'home' && (
                    <>
                      <div className="bg-white border border-[#DCE4E0] rounded-2xl p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-[#51635E]">خطوات اليوم</span>
                          <span className="text-[11px] font-medium text-[#16A34A]">
                            مباشر
                          </span>
                        </div>
                        <div className="font-mono-tabular text-3xl font-bold text-[#0E3B33]">
                          {steps.toLocaleString('en-US')}
                        </div>
                        <div className="pt-2 border-t border-[#EAEFEA] flex items-center justify-between text-xs">
                          <span className="text-[#51635E]">الطاقة النظيفة المولّدة</span>
                          <span className="font-mono-tabular font-bold text-[#16A34A]">
                            {energyWh} Wh
                          </span>
                        </div>
                      </div>

                      <div className="bg-white border border-[#DCE4E0] rounded-2xl p-4 space-y-2.5">
                        <div className="text-xs font-semibold text-[#14201D]">
                          مساهمتك في إنارة الممر
                        </div>
                        <div className="h-24 flex items-end justify-between gap-2.5 px-2 pt-2">
                          {[46, 62, 78, 71, Math.min(100, 88 + (steps - 8420) / 40)].map(
                            (pct, idx) => (
                              <div
                                key={idx}
                                className="flex-1 h-full flex items-end"
                              >
                                <div
                                  className={`w-full rounded-md transition-all duration-300 ${
                                    idx === 4 ? 'bg-[#16A34A]' : 'bg-[#4ADE80]'
                                  }`}
                                  style={{ height: `${pct}%` }}
                                />
                              </div>
                            )
                          )}
                        </div>
                      </div>

                      <div className="bg-[#EBF2EF] border border-[#B6D1C6] rounded-2xl p-4 flex items-center justify-between">
                        <div>
                          <div className="text-xs text-[#0E3B33]">النقاط الخضراء</div>
                          <div className="font-mono-tabular text-2xl font-bold text-[#0E3B33] mt-0.5">
                            +{points}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSimulateSteps(250)}
                          className="px-3 py-2 rounded-lg bg-white border border-[#B6D1C6] text-xs font-semibold text-[#0E3B33] hover:bg-[#0E3B33] hover:text-white transition-colors cursor-pointer"
                        >
                          +250 خطوة
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setScreen('rewards')}
                        className="w-full min-h-[46px] rounded-xl bg-[#0E3B33] text-white text-sm font-semibold hover:bg-[#134D43] transition-colors cursor-pointer"
                      >
                        استبدل نقاطك بمزايا
                      </button>
                    </>
                  )}

                  {screen === 'map' && (
                    <>
                      <div className="bg-[#0D2621] rounded-2xl p-4 text-center space-y-3">
                        <div className="mx-auto w-40 h-24 flex flex-col items-center justify-center gap-1.5">
                          <div className="w-16 h-2.5 rounded bg-[#4ADE80]" />
                          <div className="w-24 h-3 rounded bg-[#22C55E]" />
                          <div className="w-32 h-3.5 rounded bg-[#4ADE80]" />
                        </div>
                        <div className="text-xs text-[#A7F3D0]">
                          {activeLandmark.name} · {activeLandmark.tilesLit} بلاطة مضيئة الآن
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="bg-white border border-[#DCE4E0] rounded-xl p-3">
                          <div className="text-[11px] text-[#51635E]">امتصاص الكربون</div>
                          <div className="font-mono-tabular text-lg font-bold text-[#0E3B33] mt-0.5">
                            {activeLandmark.co2}
                          </div>
                        </div>
                        <div className="bg-white border border-[#DCE4E0] rounded-xl p-3">
                          <div className="text-[11px] text-[#51635E]">تلطيف الأجواء</div>
                          <div className="font-mono-tabular text-lg font-bold text-[#16A34A] mt-0.5">
                            {activeLandmark.cooling}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {LANDMARKS.map((site) => (
                          <button
                            key={site.id}
                            type="button"
                            onClick={() => setSelectedSite(site.id)}
                            className={`w-full text-right p-3 rounded-xl border transition-colors cursor-pointer ${
                              selectedSite === site.id
                                ? 'bg-[#EBF2EF] border-[#0E3B33]'
                                : 'bg-white border-[#DCE4E0]'
                            }`}
                          >
                            <div className="text-xs font-semibold text-[#14201D]">
                              {site.name}
                            </div>
                            <div className="text-[11px] text-[#51635E] mt-0.5">
                              {site.subtitle}
                            </div>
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
                          <div className="font-mono-tabular text-2xl font-bold mt-0.5">
                            +{points}
                          </div>
                        </div>
                        <div className="text-xs text-[#4ADE80]">نقطة خضراء</div>
                      </div>

                      <div className="space-y-2.5">
                        {PROTOTYPE_REWARDS.map((item) => {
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
                        <div
                          className={`h-5 rounded bg-[#D5CFC2] transition-transform duration-200 ${
                            tilePressed ? 'translate-y-1.5' : ''
                          }`}
                        />
                        <div className="h-9 rounded bg-[#153830] flex items-center justify-center gap-1.5 px-4">
                          <div
                            className={`w-16 h-2 rounded transition-colors ${
                              tilePressed ? 'bg-[#86EFAC]' : 'bg-[#4ADE80]'
                            }`}
                          />
                          <div className="w-16 h-2 rounded bg-[#2DD4BF]" />
                        </div>
                        <div className="h-8 rounded bg-[#09211B] flex items-center justify-center px-3">
                          <div className="w-full h-3 rounded bg-[#16A34A]" />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSimulateSteps(50)}
                        className="w-full min-h-[44px] rounded-xl bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D] transition-colors cursor-pointer"
                      >
                        جرّب الضغط على البلاطة (+50 خطوة)
                      </button>

                      <div className="space-y-2">
                        {[
                          { n: '01', t: 'البلاطة السطحية', d: 'مانعة للانزلاق وتندمج فوق الممر القائم' },
                          { n: '02', t: 'الزنبرك والأقراص', d: 'تحويل الهبوط المليمتري للخطوة إلى كهرباء' },
                          { n: '03', t: 'التجميع والحماية', d: 'وحدة محمية تغذي إنارة LED التفاعلية' },
                        ].map((layer) => (
                          <div
                            key={layer.n}
                            className="bg-white border border-[#DCE4E0] rounded-xl p-3 space-y-0.5"
                          >
                            <div className="text-xs font-semibold text-[#14201D]">
                              <span className="font-mono-tabular text-[#16A34A] ml-1.5">
                                {layer.n}
                              </span>
                              {layer.t}
                            </div>
                            <div className="text-[11px] text-[#51635E]">{layer.d}</div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* Bottom Tab Bar */}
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
                        onClick={() => setScreen(id)}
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
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-[#9EC5BA]">
            {screenOrder.map((sid) => (
              <button
                key={sid}
                type="button"
                onClick={() => setScreen(sid)}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  screen === sid
                    ? 'bg-[#16A34A] text-white font-semibold'
                    : 'bg-[#192F29] text-[#B8CEC7] hover:text-white'
                }`}
              >
                {screenTitles[sid]}
              </button>
            ))}
          </div>
        </div>

        {/* Right Side: Interactive Smart Tile Simulator & Prototype Controls */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-[#4ADE80]">
              <Leaf className="w-3.5 h-3.5" />
              <span>بروتوتايب تجربة GreenSteps المتكاملة</span>
            </div>
            <h1 className="text-3xl font-bold text-white leading-tight [text-wrap:balance]">
              اختبر رحلة الزائر من الخطوة الأولى على البلاطة حتى استبدال المكافأة
            </h1>
            <p className="text-sm text-[#B8CEC7] leading-relaxed">
              اضغط على محاكي المشي أدناه أو تنقّل داخل شاشة التطبيق مباشرة لمشاهدة انعكاس الخطوات لحظياً على الطاقة المولّدة، وإنارة جادة قباء، والنقاط الخضراء.
            </p>
          </div>

          {/* Interactive Physical Tile Simulator Card */}
          <div className="bg-[#152823] border border-[#24433B] rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">
                  محاكي الممر الكهرضغطي الحي
                </h2>
                <p className="text-xs text-[#9EC5BA] mt-0.5">
                  اضغط لمحاكاة خطوات الزوار ومراقبة استجابة البلاطة والتطبيق معاً
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-semibold text-[#4ADE80]">
                {energyWh} Wh · +{points} نقطة
              </span>
            </div>

            {/* Visual 3-layer tile compression response */}
            <div className="bg-[#0C1B17] border border-[#1E3B34] rounded-xl p-5 space-y-3">
              <div
                className={`h-6 rounded-md bg-[#D5CFC2] flex items-center justify-center text-[11px] font-semibold text-[#14201D] transition-transform duration-200 ${
                  tilePressed ? 'translate-y-2' : ''
                }`}
              >
                1. البلاطة السطحية (استقبال الضغط)
              </div>
              <div
                className={`h-10 rounded-md border flex items-center justify-center text-[11px] font-medium transition-colors duration-200 ${
                  tilePressed
                    ? 'bg-[#184F3A] border-[#4ADE80] text-[#86EFAC]'
                    : 'bg-[#13332B] border-[#24574A] text-[#A7F3D0]'
                }`}
              >
                2. الزنبرك والأقراص الكهرضغطية
              </div>
              <div className="h-8 rounded-md bg-[#09211B] border border-[#1B4238] flex items-center justify-between px-4 text-[11px] text-[#4ADE80]">
                <span>3. التجميع والحماية</span>
                <span className="font-mono-tabular">
                  {tilePressed ? 'شحن نشط +LED' : 'جاهز للتوليد'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleSimulateSteps(100)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D] transition-colors cursor-pointer"
              >
                <Footprints className="w-4 h-4" />
                <span>محاكاة المشي (+100 خطوة)</span>
              </button>

              <button
                type="button"
                onClick={() => handleSimulateSteps(500)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1E3A33] border border-[#2F594E] text-white text-sm font-medium hover:bg-[#274B42] transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#4ADE80]" />
                <span>جولة في جادة قباء (+500 خطوة)</span>
              </button>
            </div>
          </div>

          {/* Direct Shareable Prototype Link */}
          <div className="bg-[#152823] border border-[#24433B] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-xs font-semibold text-white">
                رابط البروتوتايب المباشر للمشاركة والعرض
              </div>
              <div
                dir="ltr"
                className="font-mono-tabular text-xs text-[#A7F3D0] bg-[#0C1B17] border border-[#233E37] rounded-lg px-3 py-2 truncate select-all"
              >
                {prototypeUrl}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyPrototypeUrl}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white text-[#0E3B33] text-xs font-semibold hover:bg-[#EBF2EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedUrl ? <Check className="w-4 h-4 text-[#16A34A]" /> : <Copy className="w-4 h-4" />}
              <span>{copiedUrl ? 'تم النسخ' : 'نسخ الرابط'}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
