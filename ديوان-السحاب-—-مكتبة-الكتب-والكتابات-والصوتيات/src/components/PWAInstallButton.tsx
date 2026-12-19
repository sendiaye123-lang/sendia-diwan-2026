import { Download, Monitor, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        data-testid="pwa-install-button"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-[#1B3B6F] bg-[#F2F5FA] hover:bg-[#E5ECF7] border border-[#C7D5EC] rounded-lg transition-colors whitespace-nowrap min-h-[38px]"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>تثبيت التطبيق</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="fixed inset-0 z-50 bg-[#111315]/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E3E2DC] rounded-xl w-full max-w-md p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="pwa-install-guide-title"
                  className="font-editorial text-2xl font-bold text-[#111315]"
                >
                  تثبيت «ديوان السحاب» على جهازك
                </h2>
                <p className="text-xs text-[#666E7A] mt-1">
                  يعمل التطبيق مباشرة من الشاشة الرئيسية دون الحاجة لمتجر تطبيقات.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="إغلاق تعليمات التثبيت"
                className="p-2 -m-1 text-[#4B525E] hover:text-[#111315] hover:bg-[#F2F1EC] rounded-lg min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="bg-[#F9F9F7] border border-[#E3E2DC] rounded-lg p-4 space-y-2.5 text-sm text-[#111315]">
                <div className="flex items-center gap-2 font-semibold text-[#1B3B6F]">
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                  <span>على iPhone و iPad (متصفح Safari)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-[#4B525E] leading-relaxed">
                  <li>افتح رابط التطبيق في متصفح <strong>Safari</strong>.</li>
                  <li>اضغط على زر <strong>المشاركة</strong> أسفل الشاشة.</li>
                  <li>مرّر للأسفل واختر <strong>إضافة إلى الشاشة الرئيسية</strong> ثم <strong>إضافة</strong>.</li>
                </ol>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="bg-[#F9F9F7] border border-[#E3E2DC] rounded-lg p-4 space-y-2 text-sm text-[#111315]">
                  <div className="flex items-center gap-2 font-semibold text-[#1B3B6F]">
                    <Smartphone className="w-4 h-4" aria-hidden="true" />
                    <span>على الهاتف (Android و iPhone)</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#4B525E] leading-relaxed">
                    افتح الرابط مباشرة في <strong>Chrome</strong> (أندرويد) أو <strong>Safari</strong> (آيفون)، ثم اختر من القائمة <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.
                  </p>
                </div>

                <div className="bg-[#F9F9F7] border border-[#E3E2DC] rounded-lg p-4 space-y-2 text-sm text-[#111315]">
                  <div className="flex items-center gap-2 font-semibold text-[#1B3B6F]">
                    <Monitor className="w-4 h-4" aria-hidden="true" />
                    <span>على الكمبيوتر (Chrome أو Edge)</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#4B525E] leading-relaxed">
                    افتح رابط التطبيق في نافذة متصفح مستقلة، ثم اضغط على أيقونة التثبيت في شريط العنوان أو من قائمة المتصفح اختر <strong>تثبيت ديوان السحاب</strong>.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg transition-colors min-h-[44px]"
            >
              حسناً
            </button>
          </div>
        </div>
      )}
    </>
  );
}
