import React, { useRef, useState } from 'react';
import { Download, Film, Loader2 } from 'lucide-react';
import { AspectRatioMode, MotionVideoCanvas } from './components/MotionVideoCanvas';
import { AppUiFigmaKit } from './components/AppUiFigmaKit';
import { PrototypeExperience } from './components/PrototypeExperience';
import {
  GREENSTEPS_SCENES,
  MEDINA_LANDMARKS,
  TECHNICAL_LAYERS,
} from './data/greenstepsScenes';

export default function App() {
  const initialQuery =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('view') : null;
  const isFigmaView = initialQuery === 'figma';

  const [isPrototypeMode, setIsPrototypeMode] = useState(initialQuery === 'prototype');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioMode>('16:9');
  const [seekTargetSec, setSeekTargetSec] = useState<number | null>(null);
  const [currentPlaySec, setCurrentPlaySec] = useState(0);

  // Server-side gemini-omni-1.2-flash generation state
  const [aiAspectRatio, setAiAspectRatio] = useState<AspectRatioMode>('16:9');
  const [customNotes, setCustomNotes] = useState(
    'التركيز على المقطع الهندسي للبلاطة الكهرضغطية (3 طبقات) وإنارة جادة قباء في المدينة المنورة دون موسيقى ودون إظهار أوجه أشخاص.'
  );
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiVideoUrl, setAiVideoUrl] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const playerSectionRef = useRef<HTMLElement | null>(null);
  const appUiWrapperRef = useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (isFigmaView && appUiWrapperRef.current && !isPrototypeMode) {
      appUiWrapperRef.current.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  }, [isFigmaView, isPrototypeMode]);

  const handleOpenPrototype = () => {
    setIsPrototypeMode(true);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('view', 'prototype');
      window.history.pushState({}, '', url.toString());
    }
  };

  const handleExitPrototype = () => {
    setIsPrototypeMode(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('view');
      window.history.pushState({}, '', url.toString());
    }
  };

  const handleJumpToScene = (startSec: number) => {
    setSeekTargetSec(startSec + Math.random() * 0.0001);
    playerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleGenerateAiVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGeneratingAi) return;

    setIsGeneratingAi(true);
    setAiError(null);

    try {
      const res = await fetch('/api/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          aspectRatio: aiAspectRatio,
          customPrompt: customNotes,
        }),
      });

      const data = (await res.json()) as {
        dataUrl?: string;
        uri?: string;
        error?: string;
      };

      if (!res.ok) {
        setAiError(data.error || 'تعذر توليد الفيديو عبر الخادم.');
        return;
      }

      const url = data.dataUrl || data.uri;
      if (!url) {
        setAiError('لم يتم العثور على رابط أو بيانات فيديو صالحة في الاستجابة.');
        return;
      }

      setAiVideoUrl(url);
    } catch {
      setAiError('تعذر الاتصال بالخادم. يرجى التحقق من اتصال الشبكة وإعادة المحاولة.');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const activeSceneIndex = Math.min(4, Math.floor(currentPlaySec / 3));

  if (isPrototypeMode) {
    return <PrototypeExperience onExitToStudio={handleExitPrototype} />;
  }

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#14201D] flex flex-col">
      {/* Top Bar Contract: Single row, 3 distinct zones separated by gap-8 */}
      <header className="border-b border-[#DCE4E0] bg-[#F6F5F1]/95 sticky top-0 z-20 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#player"
            className="font-display text-xl font-bold tracking-tight text-[#0E3B33] whitespace-nowrap shrink-0"
          >
            GreenSteps
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#42544F]">
            <a
              href="#player"
              className="hover:text-[#0E3B33] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              المشغّل
            </a>
            <a
              href="#storyboard"
              className="hover:text-[#0E3B33] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              المشاهد
            </a>
            <a
              href="#architecture"
              className="hover:text-[#0E3B33] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              البلاطة والمعالم
            </a>
            <a
              href="#app-ui"
              className="hover:text-[#0E3B33] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              واجهة التطبيق
            </a>
          </nav>

          <button
            type="button"
            onClick={handleOpenPrototype}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0E3B33] rounded-lg hover:bg-[#134D43] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            تشغيل البروتوتايب
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-10 space-y-16">
        {/* Hero & Primary Video Player */}
        <section id="player" ref={playerSectionRef} className="space-y-6">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#51635E]">
              <span>هاكثون طيبة السياحي ٢٠٢٦</span>
              <span aria-hidden="true">·</span>
              <span>فريق درب</span>
              <span aria-hidden="true">·</span>
              <span>مدة 15 ثانية</span>
              <span aria-hidden="true">·</span>
              <span>بدون موسيقى</span>
              <span aria-hidden="true">·</span>
              <span>بدون أوجه أشخاص</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#14201D] leading-tight [text-wrap:balance]">
              فيديو موشن جرافيك يوضح فكرة ممر GreenSteps الذكي
            </h1>

            <p className="text-base text-[#42544F] leading-relaxed">
              عرض بصري متكامل مدته 15 ثانية يشرح كيف تتحول خطوات الزوار في المدينة المنورة إلى كهرباء نظيفة تضيء الممرات وتغذّي وحدات خضراء وتمنح نقاطاً تفاعلية عبر التطبيق.
            </p>
          </div>

          <MotionVideoCanvas
            aspectRatio={aspectRatio}
            onAspectRatioChange={setAspectRatio}
            externalSeekSec={seekTargetSec}
            onTimeUpdate={setCurrentPlaySec}
          />
        </section>

        {/* 01. Storyboard Breakdown */}
        <section id="storyboard" className="pt-8 border-t border-[#DCE4E0] space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-[#14201D]">
                01. تسلسل مشاهد الفيديو (15 ثانية)
              </h2>
              <p className="text-sm text-[#51635E] mt-1">
                اضغط على أي مشهد للانتقال مباشرة إلى توقيته داخل المشغّل.
              </p>
            </div>
            <span className="font-mono-tabular text-xs text-[#51635E]">
              5 مشاهد · 3 ثوانٍ لكل مشهد
            </span>
          </div>

          <div className="divide-y divide-[#E4EAE7] bg-white border border-[#DCE4E0] rounded-2xl overflow-hidden">
            {GREENSTEPS_SCENES.map((scene, idx) => {
              const isCurrent = idx === activeSceneIndex;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => handleJumpToScene(scene.startSec)}
                  className={`w-full text-right p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors cursor-pointer ${
                    isCurrent ? 'bg-[#EBF2EF]' : 'hover:bg-[#F8FAF9]'
                  }`}
                >
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex items-center gap-3 text-xs text-[#51635E]">
                      <span className="font-mono-tabular font-semibold text-[#0E3B33]">
                        {scene.kicker}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>المشهد 0{scene.id}</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#14201D]">{scene.title}</h3>
                    <p className="text-sm text-[#42544F] leading-relaxed">{scene.summary}</p>
                  </div>

                  <div className="font-mono-tabular text-xs font-medium text-[#0E3B33] shrink-0">
                    {scene.keyMetric}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 02. Technical Structure & Medina Landmarks */}
        <section id="architecture" className="pt-8 border-t border-[#DCE4E0] space-y-8">
          <div>
            <h2 className="text-2xl font-bold text-[#14201D]">
              02. منظومة العمل والمعالم المستهدفة
            </h2>
            <p className="text-sm text-[#51635E] mt-1">
              ثلاث طبقات هندسية تُركّب فوق الممر القائم دون إعادة بنائه، مع خطة تنفيذ تبدأ من جادة قباء.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            {/* Technical Layers */}
            <div className="bg-white border border-[#DCE4E0] rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[#EAEFEA] pb-3">
                <h3 className="text-lg font-semibold text-[#14201D]">
                  مقطع الوحدة تحت البلاطة
                </h3>
                <span className="font-mono-tabular text-xs text-[#51635E]">3 طبقات</span>
              </div>

              <div className="divide-y divide-[#EAEFEA]">
                {TECHNICAL_LAYERS.map((layer) => (
                  <div key={layer.step} className="py-4 first:pt-1 last:pb-1 space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-tabular text-xs font-semibold text-[#16A34A]">
                        {layer.step}
                      </span>
                      <h4 className="text-sm font-semibold text-[#14201D]">{layer.name}</h4>
                    </div>
                    <p className="text-sm text-[#42544F] leading-relaxed">{layer.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Medina Landmarks */}
            <div className="bg-white border border-[#DCE4E0] rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[#EAEFEA] pb-3">
                <h3 className="text-lg font-semibold text-[#14201D]">
                  الفكرة في معالم المدينة المنورة
                </h3>
                <span className="font-mono-tabular text-xs text-[#51635E]">3 مواقع مقترحة</span>
              </div>

              <div className="divide-y divide-[#EAEFEA]">
                {MEDINA_LANDMARKS.map((site) => (
                  <div key={site.name} className="py-4 first:pt-1 last:pb-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-[#14201D]">{site.name}</h4>
                      <span className="text-xs text-[#51635E]">{site.scope}</span>
                    </div>
                    <p className="text-sm text-[#42544F] leading-relaxed">{site.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quantitative Baseline Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#DCE4E0] rounded-xl p-4">
              <div className="font-mono-tabular text-2xl font-bold text-[#0E3B33]">3.77M</div>
              <div className="text-xs text-[#51635E] mt-1">زائر في الربع الثاني ٢٠٢٥</div>
            </div>
            <div className="bg-white border border-[#DCE4E0] rounded-xl p-4">
              <div className="font-mono-tabular text-2xl font-bold text-[#0E3B33]">200 م</div>
              <div className="text-xs text-[#51635E] mt-1">قطاع تجريبي على جادة قباء</div>
            </div>
            <div className="bg-white border border-[#DCE4E0] rounded-xl p-4">
              <div className="font-mono-tabular text-2xl font-bold text-[#0E3B33]">8,420</div>
              <div className="text-xs text-[#51635E] mt-1">خطوة يومية في واجهة التطبيق</div>
            </div>
            <div className="bg-white border border-[#DCE4E0] rounded-xl p-4">
              <div className="font-mono-tabular text-2xl font-bold text-[#16A34A]">+240</div>
              <div className="text-xs text-[#51635E] mt-1">نقطة خضراء مقابل 36 Wh</div>
            </div>
          </div>
        </section>

        {/* 03. AI Video Generation via Gemini Omni Flash (Interactions API) */}
        <section id="ai-generator" className="pt-8 border-t border-[#DCE4E0] space-y-6">
          <div className="max-w-3xl space-y-1.5">
            <h2 className="text-2xl font-bold text-[#14201D]">
              03. توليد نسخة فيديو بالذكاء الاصطناعي (15 ثانية)
            </h2>
            <p className="text-sm text-[#51635E] leading-relaxed">
              توليد مقطع MP4 مدته 15 ثانية عبر نموذج <span className="font-mono-tabular">gemini-omni-1.2-flash</span> بصيغة صامتة دون موسيقى ودون إظهار أوجه أشخاص (يتطلب مفتاح API مدفوعاً).
            </p>
          </div>

          <div className="bg-white border border-[#DCE4E0] rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form onSubmit={handleGenerateAiVideo} className="lg:col-span-6 space-y-5">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-[#14201D]">
                  أبعاد الفيديو المطلوبة
                </label>
                <div className="inline-flex items-center gap-1 p-1 bg-[#F1F4F2] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setAiAspectRatio('16:9')}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      aiAspectRatio === '16:9'
                        ? 'bg-[#0E3B33] text-white'
                        : 'text-[#42544F] hover:text-[#14201D]'
                    }`}
                  >
                    16:9 عرضي
                  </button>
                  <button
                    type="button"
                    onClick={() => setAiAspectRatio('9:16')}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      aiAspectRatio === '9:16'
                        ? 'bg-[#0E3B33] text-white'
                        : 'text-[#42544F] hover:text-[#14201D]'
                    }`}
                  >
                    9:16 طولي
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="custom-notes"
                  className="block text-sm font-semibold text-[#14201D]"
                >
                  توجيهات المشاهد (مقيدة تلقائياً بدون موسيقى وبدون أوجه)
                </label>
                <textarea
                  id="custom-notes"
                  rows={4}
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  className="w-full rounded-xl border border-[#D4DFDA] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#14201D] focus:outline-none focus:border-[#0E3B33]"
                />
              </div>

              <button
                type="submit"
                disabled={isGeneratingAi}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0E3B33] text-white text-sm font-semibold hover:bg-[#134D43] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {isGeneratingAi ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري توليد الفيديو (15 ثانية)...</span>
                  </>
                ) : (
                  <>
                    <Film className="w-4 h-4" />
                    <span>توليد فيديو AI (15 ثانية)</span>
                  </>
                )}
              </button>

              {aiError && (
                <div
                  role="alert"
                  className="text-xs leading-relaxed text-red-800 bg-red-50 border border-red-200 rounded-xl p-3.5"
                >
                  {aiError}
                </div>
              )}
            </form>

            <div className="lg:col-span-6 bg-[#0D1E1A] rounded-xl border border-[#1E3B34] p-4 min-h-[280px] flex flex-col items-center justify-center text-center">
              {aiVideoUrl ? (
                <div className="w-full space-y-3">
                  <video
                    src={aiVideoUrl}
                    controls
                    playsInline
                    className="w-full max-h-[360px] rounded-lg bg-black"
                  />
                  <div className="flex justify-end">
                    <a
                      href={aiVideoUrl}
                      download={`greensteps-ai-15s-${aiAspectRatio.replace(':', 'x')}.mp4`}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D] transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>تنزيل ملف الفيديو</span>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 max-w-sm px-4">
                  <Film className="w-8 h-8 text-[#4ADE80] mx-auto opacity-80" />
                  <p className="text-sm font-medium text-white">
                    {isGeneratingAi
                      ? 'يتم الآن معالجة الفيديو عبر Omni Flash...'
                      : 'سيظهر الفيديو المولّد بالذكاء الاصطناعي هنا'}
                  </p>
                  <p className="text-xs text-[#9EC5BA] leading-relaxed">
                    في حال عدم تفعيل مفتاح مدفوع، يمكنك استخدام المشغّل التفاعلي بالأعلى وتصدير الفيديو مباشرة بصيغة WebM.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 04. Interactive Mobile App UI & Figma SVG Export */}
        <div ref={appUiWrapperRef}>
          <AppUiFigmaKit defaultViewMode={isFigmaView ? 'artboards' : 'prototype'} />
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#DCE4E0] bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#51635E]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display font-semibold text-[#0E3B33]">GreenSteps</span>
            <span aria-hidden="true">·</span>
            <span>فريق درب — مسار السياحة المستدامة</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">335920-2026TH</span>
          </div>
          <div className="font-mono-tabular">Knafrie@gmail.com</div>
        </div>
      </footer>
    </div>
  );
}
