export interface DivisionStyle {
  division: number;
  roman: string;
  metal: string;
  dark: string;
  light: string;
  ink: string;
}

/** Marcos de las cuatro divisiones de cada tabla. No reutilizan las gemas de los rangos. */
export const DIVISION_STYLE: DivisionStyle[] = [
  { division: 0, roman: 'I', metal: '#D9A81D', dark: '#6B4A00', light: '#FFE79A', ink: '#3D2C08' },
  { division: 1, roman: 'II', metal: '#B4BCC6', dark: '#46505C', light: '#F2F5F8', ink: '#1F2833' },
  {
    division: 2,
    roman: 'III',
    metal: '#C07A3E',
    dark: '#5E3413',
    light: '#F3C69E',
    ink: '#3A1E0A',
  },
  { division: 3, roman: 'IV', metal: '#7C8898', dark: '#333B45', light: '#C9D3DE', ink: '#1B222A' },
];

export function divisionStyle(division: number): DivisionStyle {
  const index = Math.max(0, Math.min(DIVISION_STYLE.length - 1, Math.floor(Number(division) || 0)));
  return DIVISION_STYLE[index];
}
