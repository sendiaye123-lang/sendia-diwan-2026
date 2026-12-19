import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع أثناء تحميل المكتبة.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F9F9F7] text-[#111315] flex items-center justify-center p-6"
        >
          <div className="max-w-lg w-full bg-white border border-[#E3E2DC] rounded-xl p-8 space-y-4">
            <h1 className="font-editorial text-2xl font-bold text-[#111315]">
              تعذّر عرض هذه الصفحة مؤقتاً
            </h1>
            <p className="text-sm text-[#4B525E] leading-relaxed">
              واجه التطبيق خطأً تقنياً أثناء الاتصال أو عرض البيانات. يمكنك إعادة تحميل
              المكتبة للمتابعة.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg transition-colors"
            >
              إعادة تحميل المكتبة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
