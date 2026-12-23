export type CategoryKey =
  | 'baik'
  | 'sedang'
  | 'tidak-sehat'
  | 'sangat-tidak-sehat'
  | 'berbahaya';

export interface CategoryInfo {
  key: CategoryKey;
  label: string;
  rangeLabel: string;
  bg: string;
  border: string;
  text: string;
  barColor: string;
  markerFill: string;
  markerText: string;
  heatCore: string;
  heatMid: string;
  heatRadius: number;
  advice: string;
}

export const CATEGORIES: CategoryInfo[] = [
  {
    key: 'baik',
    label: 'Baik',
    rangeLabel: '0 – 15.5 µg/m³',
    bg: '#DCFCE7',
    border: '#22C55E',
    text: '#166534',
    barColor: '#22C55E',
    markerFill: '#16A34A',
    markerText: '#FFFFFF',
    heatCore: '#22C55E',
    heatMid: '#4ADE80',
    heatRadius: 44,
    advice:
      'Kualitas udara baik. Aktivitas luar ruangan aman dilakukan seperti biasa.',
  },
  {
    key: 'sedang',
    label: 'Sedang',
    rangeLabel: '15.6 – 55.4 µg/m³',
    bg: '#FEF9C3',
    border: '#EAB308',
    text: '#854D0E',
    barColor: '#EAB308',
    markerFill: '#EAB308',
    markerText: '#422006',
    heatCore: '#EAB308',
    heatMid: '#FACC15',
    heatRadius: 56,
    advice:
      'Kualitas udara sedang. Kelompok sensitif (anak-anak, lansia, ibu hamil, dan penderita asma) sebaiknya kurangi aktivitas fisik berat di luar ruangan.',
  },
  {
    key: 'tidak-sehat',
    label: 'Tidak Sehat',
    rangeLabel: '55.5 – 150.4 µg/m³',
    bg: '#FFEDD5',
    border: '#F97316',
    text: '#9A3412',
    barColor: '#F97316',
    markerFill: '#EA580C',
    markerText: '#FFFFFF',
    heatCore: '#F97316',
    heatMid: '#FB923C',
    heatRadius: 70,
    advice:
      'Udara tidak sehat. Gunakan masker saat berada di luar ruangan dan batasi durasi aktivitas berat di ruang terbuka.',
  },
  {
    key: 'sangat-tidak-sehat',
    label: 'Sangat Tidak Sehat',
    rangeLabel: '150.5 – 250.4 µg/m³',
    bg: '#FEE2E2',
    border: '#EF4444',
    text: '#991B1B',
    barColor: '#EF4444',
    markerFill: '#DC2626',
    markerText: '#FFFFFF',
    heatCore: '#EF4444',
    heatMid: '#F87171',
    heatRadius: 84,
    advice:
      'Udara sangat tidak sehat. Hindari aktivitas di luar ruangan, tutup jendela, dan gunakan masker filtrasi tinggi bila terpaksa keluar.',
  },
  {
    key: 'berbahaya',
    label: 'Berbahaya',
    rangeLabel: '> 250.4 µg/m³',
    bg: '#F3E8FF',
    border: '#A855F7',
    text: '#6B21A8',
    barColor: '#A855F7',
    markerFill: '#7E22CE',
    markerText: '#FFFFFF',
    heatCore: '#9333EA',
    heatMid: '#A855F7',
    heatRadius: 98,
    advice:
      'Udara berbahaya bagi kesehatan. Tetap berada di dalam ruangan dengan sirkulasi udara bersih dan ikuti arahan otoritas kesehatan setempat.',
  },
];

export function getCategoryInfo(
  pm25: number | null | undefined
): CategoryInfo | null {
  if (
    pm25 === null ||
    pm25 === undefined ||
    typeof pm25 !== 'number' ||
    !Number.isFinite(pm25) ||
    pm25 < 0
  ) {
    return null;
  }

  if (pm25 <= 15.5) return CATEGORIES[0];
  if (pm25 <= 55.4) return CATEGORIES[1];
  if (pm25 <= 150.4) return CATEGORIES[2];
  if (pm25 <= 250.4) return CATEGORIES[3];
  return CATEGORIES[4];
}
