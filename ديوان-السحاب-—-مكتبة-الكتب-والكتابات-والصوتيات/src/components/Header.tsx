import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  libraryName: string;
  activeSection: 'shelves' | 'catalog' | 'audio';
  onNavigate: (section: 'shelves' | 'catalog' | 'audio') => void;
  onOpenStudio: () => void;
}

export function Header({
  libraryName,
  activeSection,
  onNavigate,
  onOpenStudio,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: 'shelves' | 'catalog' | 'audio'; label: string }[] = [
    { id: 'shelves', label: 'الأقسام' },
    { id: 'catalog', label: 'جميع المواد' },
    { id: 'audio', label: 'الصوتيات' },
  ];

  const handleNavClick = (id: 'shelves' | 'catalog' | 'audio') => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#F9F9F7]/95 backdrop-blur-sm border-b border-[#E3E2DC]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('shelves')}
          className="font-editorial text-2xl font-bold tracking-tight text-[#111315] hover:text-[#1B3B6F] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B3B6F] rounded"
        >
          {libraryName}
        </button>

        {/* Zone 2: Concise single-line text nav links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B525E]"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B3B6F] ${
                  isActive
                    ? 'text-[#111315] border-[#1B3B6F]'
                    : 'border-transparent hover:text-[#111315] hover:border-[#C7C5BC]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenStudio}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F]"
          >
            إضافة ونشر
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح قائمة التنقل'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2.5 text-[#111315] hover:bg-[#ECEBE5] rounded-lg transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down nav */}
      {mobileMenuOpen && (
        <nav
          aria-label="التنقل للجوال"
          className="md:hidden border-t border-[#E3E2DC] bg-[#F9F9F7] px-4 py-3 flex items-center justify-between gap-2 overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`px-3 py-2 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 min-h-[44px] transition-colors ${
                  isActive
                    ? 'bg-[#1B3B6F] text-white'
                    : 'text-[#4B525E] hover:bg-[#ECEBE5] hover:text-[#111315]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
