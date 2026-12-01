import { getLocales } from 'expo-localization';

import type { Language } from './verses';

const en = {
  anotherVerse: 'Another verse',
  next: 'Next verse',
  mark: 'Mark',
  marked: 'Marked',
  share: 'Share',
  contents: 'Contents',
  markedVerses: 'Marked verses',
  noMarkedVerses: 'Mark a verse and you find it here.',
  removeMark: 'Remove the mark',
  dailyVerse: 'Daily verse',
  dailyVerseNote: 'The verse of the day comes as a notification.',
  time: 'Time',
  off: 'Off',
  translation: 'Translation',
  textSize: 'Text size',
  sizes: ['Small', 'Medium', 'Large'],
  rate: 'Rate the app',
  tellFriend: 'Tell a friend',
  tellFriendMessage: 'A Bible verse for each morning:',
  back: 'Back',
  done: 'Done',
  slipTitle: 'A verse each morning',
  slipBody: 'Get the verse of the day as a notification at %s.',
  turnOn: 'Turn on',
  notNow: 'Not now',
  blocked: 'Notifications are off for this app.',
  openSettings: 'Open Settings',
  backToToday: "Back to today's verse",
};

type Strings = typeof en;

const pt: Strings = {
  anotherVerse: 'Outro versículo',
  next: 'Próximo versículo',
  mark: 'Marcar',
  marked: 'Marcado',
  share: 'Compartilhar',
  contents: 'Índice',
  markedVerses: 'Versículos marcados',
  noMarkedVerses: 'Marque um versículo e ele aparece aqui.',
  removeMark: 'Remover a marca',
  dailyVerse: 'Versículo diário',
  dailyVerseNote: 'O versículo do dia chega como notificação.',
  time: 'Horário',
  off: 'Desligado',
  translation: 'Tradução',
  textSize: 'Tamanho do texto',
  sizes: ['Pequeno', 'Médio', 'Grande'],
  rate: 'Avaliar o app',
  tellFriend: 'Indicar a um amigo',
  tellFriendMessage: 'Um versículo da Bíblia para cada manhã:',
  back: 'Voltar',
  done: 'OK',
  slipTitle: 'Um versículo a cada manhã',
  slipBody: 'Receba o versículo do dia como notificação às %s.',
  turnOn: 'Ativar',
  notNow: 'Agora não',
  blocked: 'As notificações estão desligadas para este app.',
  openSettings: 'Abrir Ajustes',
  backToToday: 'Voltar ao versículo de hoje',
};

const es: Strings = {
  anotherVerse: 'Otro versículo',
  next: 'Siguiente versículo',
  mark: 'Marcar',
  marked: 'Marcado',
  share: 'Compartir',
  contents: 'Índice',
  markedVerses: 'Versículos marcados',
  noMarkedVerses: 'Marca un versículo y aparece aquí.',
  removeMark: 'Quitar la marca',
  dailyVerse: 'Versículo diario',
  dailyVerseNote: 'El versículo del día llega como notificación.',
  time: 'Hora',
  off: 'Desactivado',
  translation: 'Traducción',
  textSize: 'Tamaño del texto',
  sizes: ['Pequeño', 'Mediano', 'Grande'],
  rate: 'Valorar la app',
  tellFriend: 'Recomendar a un amigo',
  tellFriendMessage: 'Un versículo de la Biblia para cada mañana:',
  back: 'Atrás',
  done: 'Listo',
  slipTitle: 'Un versículo cada mañana',
  slipBody: 'Recibe el versículo del día como notificación a las %s.',
  turnOn: 'Activar',
  notNow: 'Ahora no',
  blocked: 'Las notificaciones están desactivadas para esta app.',
  openSettings: 'Abrir Ajustes',
  backToToday: 'Volver al versículo de hoy',
};

const locale = getLocales()[0];
const code = locale?.languageCode;

export const language: Language = code === 'pt' ? 'pt' : code === 'es' ? 'es' : 'en';
export const localeTag = locale?.languageTag ?? 'en-US';
export const strings: Strings = { en, pt, es }[language];

export function formatDay(date: Date): string {
  const day = new Intl.DateTimeFormat(localeTag, { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
  return day.charAt(0).toUpperCase() + day.slice(1);
}

export function formatTime(hour: number, minute: number): string {
  const date = new Date(2000, 0, 1, hour, minute);
  return new Intl.DateTimeFormat(localeTag, { hour: 'numeric', minute: '2-digit' }).format(date);
}
