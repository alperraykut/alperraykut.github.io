// Maske portreleri ve simgeler: hepsi bu oyun için yapıldı
import {S} from './engine.js?v=1';
export const face=i=>`<img class="a" src="m${i}.jpg" alt="${S[i]}" draggable="false">`;
const ic=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const I={ff:ic('<path d="M4 6l7 6-7 6zM13 6l7 6-7 6z"/>'),skip:ic('<path d="M5 5l10 7-10 7zM19 5v14"/>'),snd:ic('<path d="M4 9v6h4l5 4V5L8 9zM17 9q2 3 0 6M20 6q4 6 0 12"/>'),mute:ic('<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>'),fs:ic('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),qr:ic('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2"/>'),x:ic('<path d="M6 6l12 12M18 6L6 18"/>'),clap:ic('<path d="M3 10h18v10H3zM3 10l17-5M8 8.500l2 -3.500M13 7l2-3.500"/>'),
 eye:ic('<path d="M2 12q10-14 20 0-10 14-20 0z"/><circle cx="12" cy="12" r="3"/>'),mask:ic('<path d="M3 7q9-4 18 0 1 11-5 11-3 0-4-3-1 3-4 3-6 0-5-11z"/><path d="M6.500 11q2-1.500 4 0-2 2-4 0zM13.500 11q2-1.500 4 0-2 2-4 0z"/>')};
