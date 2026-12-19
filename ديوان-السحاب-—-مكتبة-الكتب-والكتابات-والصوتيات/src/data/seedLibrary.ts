import type { LibraryProfile, Shelf, Work } from '../types/library';

export const EDITORIAL_ASSETS = {
  heroLibrary: '/src/assets/images/hero_arabic_library_1796898287094.jpg',
  coverEssays: '/src/assets/images/cover_essays_monograph_1796898289902.jpg',
  coverAudio: '/src/assets/images/cover_audio_archive_1796898287784.jpg',
  coverTravel: '/src/assets/images/cover_travel_notes_1796898291569.jpg',
} as const;

export const DEFAULT_PROFILE: LibraryProfile = {
  libraryName: 'ديوان السحاب',
  curatorName: 'مكتبة علمية وثقافية مفتوحة',
  curatorBio:
    'أرشيف رقمي جامع للكتب، المقالات، والملفات الصوتية المرفوعة على السحاب في سبعة أقسام منظمة، يجمع بين القراءة والاستماع جنباً إلى جنب للأصدقاء والزملاء.',
  welcomeNote:
    'أهلاً بكم في مكتبتي الخاصة. جمعت هنا كتاباتي وكتبي وتسجيلاتي الصوتية في سبعة أقسام متكاملة — من القرآن وعلومه وتراث الشيخ أحمد بمب إلى اللغة والعلوم الشرعية والتاريخ والمقالات — لتكون متاحة للقراءة والاستماع والمشاركة في أي وقت.',
  ownerId: 'seed-curator',
};

export const SEED_SHELVES: Shelf[] = [
  {
    id: 'section-quran',
    title: 'قسم القرآن',
    description:
      'العلوم القرآنية، برامج حفظ القرآن الكريم، وكل ما يُكتب ويسجّل حول المدارس القرآنية ومناهجها.',
    category: 'mixed',
    order: 1,
    visibility: 'public',
    ownerId: 'seed-curator',
    createdAt: '2026-02-10T09:00:00Z',
    updatedAt: '2026-02-10T09:00:00Z',
    source: 'seed',
  },
  {
    id: 'section-bamba',
    title: 'الشيخ أحمد بمب خادم الرسول',
    description:
      'بحوث ودراسات حول حياته، كتاباته، قصائده، ومنهجه التربوي والعلمي والروحي.',
    category: 'mixed',
    order: 2,
    visibility: 'public',
    ownerId: 'seed-curator',
    createdAt: '2026-02-12T09:00:00Z',
    updatedAt: '2026-02-12T09:00:00Z',
    source: 'seed',
  },
  {
    id: 'section-articles',
    title: 'مقالات دينية ودنيوية',
    description:
      'مقالات وكتابات فكرية ودينية ودنيوية تتناول قضايا المجتمع والعلم والحياة اليومية.',
    category: 'mixed',
    order: 3,
    visibility: 'public',
    ownerId: 'seed-curator',
    createdAt: '2026-02-15T09:00:00Z',
    updatedAt: '2026-02-15T09:00:00Z',
    source: 'seed',
  },
  {
    id: 'section-language',
    title: 'اللغة',
    description:
      'علوم اللغة العربية، النحو والصرف، البلاغة، والأدب العربي دراسةً وتطبيقاً.',
    category: 'mixed',
    order: 4,
    visibility: 'public',
    ownerId: 'seed-curator',
    createdAt: '2026-02-18T09:00:00Z',
    updatedAt: '2026-02-18T09:00:00Z',
    source: 'seed',
  },
  {
    id: 'section-sharia',
    title: 'العلوم الشرعية والدينية',
    description:
      'الفقه، العقيدة، الحديث النبوي، أصول الفقه، والتزكية والآداب الإسلامية.',
    category: 'mixed',
    order: 5,
    visibility: 'public',
    ownerId: 'seed-curator',
    createdAt: '2026-02-20T09:00:00Z',
    updatedAt: '2026-02-20T09:00:00Z',
    source: 'seed',
  },
  {
    id: 'section-history',
    title: 'التاريخ والسيرة',
    description:
      'السيرة النبوية الشريفة، محطات التاريخ الإسلامي، وتراجم العلماء والأعلام.',
    category: 'mixed',
    order: 6,
    visibility: 'public',
    ownerId: 'seed-curator',
    createdAt: '2026-02-24T09:00:00Z',
    updatedAt: '2026-02-24T09:00:00Z',
    source: 'seed',
  },
  {
    id: 'section-misc',
    title: 'المتفرقة',
    description:
      'فوائد عامة، ملفات مختارة، وخواطر وكتابات وتسجيلات متنوعة خارج الأقسام السابقة.',
    category: 'mixed',
    order: 7,
    visibility: 'public',
    ownerId: 'seed-curator',
    createdAt: '2026-03-01T09:00:00Z',
    updatedAt: '2026-03-01T09:00:00Z',
    source: 'seed',
  },
];

export const SEED_WORKS: Work[] = [];
