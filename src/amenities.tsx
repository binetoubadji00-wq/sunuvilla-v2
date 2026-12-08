import { Waves, Wind, Wifi, Sun, ShieldCheck } from 'lucide-react';

export const BOOKING_AMENITIES = [
  { value: 'piscine', label: 'Piscine', icon: <Waves size={16} /> },
  { value: 'climatisation', label: 'Climatisation', icon: <Wind size={16} /> },
  { value: 'wifi', label: 'Wi-Fi', icon: <Wifi size={16} /> },
  { value: 'solaire', label: 'Solaire / Groupe', icon: <Sun size={16} /> },
  { value: 'gardien', label: 'Gardien', icon: <ShieldCheck size={16} /> },
] as const;

export const amenityLabel = (value: string): string =>
  BOOKING_AMENITIES.find((a) => a.value === value)?.label ?? value;
