import brambleFamiliarCardArt from '../assets/table/summons/summon-bramble-familiar-card.webp';
import chapelSentinelCardArt from '../assets/table/summons/summon-chapel-sentinel-card.webp';
import cinderHoundCardArt from '../assets/table/summons/summon-cinder-hound-card.webp';
import kilnWitnessCardArt from '../assets/table/summons/summon-kiln-witness-card.webp';
import lanternWhelpCardArt from '../assets/table/summons/summon-lantern-whelp-card.webp';
import colossusCardArt from '../assets/table/summons/summon-colossus-card.webp';
import sedgeSaintCardArt from '../assets/table/summons/summon-sedge-saint-card.webp';
import { bombArtOf } from './bombArt';
import { eventSummonSvg } from './eventSummonArt';
import { ICE_BENNY_SVG } from './iceBennyArt';
import cryobombImage from '../assets/table/cryobomb.svg?raw';
import iceBeaconImage from '../assets/table/ice-beacon.svg?raw';
import iceWardImage from '../assets/table/ice-ward.svg?raw';
import iceGolemImage from '../assets/table/ice-golem.svg?raw';
import iceWallImage from '../assets/table/ice-wall.svg?raw';
import barrelImage from '../assets/table/exploding-barrel.svg?raw';
import type { CardId } from '../../shared/game/cards';

const paint = (body: string): string =>
  'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="144" viewBox="0 0 320 144">
      <defs><radialGradient id="paper"><stop stop-color="#ffe5ac"/><stop offset=".7" stop-color="#d5a35f"/><stop offset="1" stop-color="#986437"/></radialGradient></defs>
      <path fill="url(#paper)" d="M0 0h320v144H0z"/>
      <path fill="#783f26" opacity=".12" d="M0 0h126L0 58zm320 144H199l121-50zM0 126l91-10-62 28H0zm276-126h44v20z"/>
      <path fill="#ffefba" opacity=".38" d="M27 87l77-52-28 32zm208-4 61-31-45 10zM35 34l14-9 15 2-19 8zm241 78 21-6-12 8z"/>
      <ellipse cx="160" cy="121" rx="55" ry="9" fill="#532614" opacity=".29"/>
      <g stroke="#42251b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g>
    </svg>`
  );

/** Item portraits for the Utility Deckset; other cards retain their existing artwork. */
const ART: Partial<Record<CardId, string>> = {
  kilnWitness: kilnWitnessCardArt,
  sedgeSaint: sedgeSaintCardArt,
  brambleFamiliar: brambleFamiliarCardArt,
  lanternWhelp: lanternWhelpCardArt,
  colossus: colossusCardArt,
  chapelSentinel: chapelSentinelCardArt,
  cinderHound: cinderHoundCardArt,
  cinderSutures: paint(eventSummonSvg('cinderSutures', 'x="103" y="12" width="114" height="106"')),
  cryobomb: paint(cryobombImage.replace('<svg ', '<svg x="105" y="10" width="110" height="110" ')),
  iceBeacon: paint(iceBeaconImage.replace('<svg ', '<svg x="105" y="10" width="110" height="110" ')),
  iceWard: paint(iceWardImage.replace('<svg ', '<svg x="105" y="10" width="110" height="110" ')),
  iceBenny: paint(ICE_BENNY_SVG.replace('<svg ', '<svg x="110" y="18" width="100" height="105" ')),
  iceGolem: paint(iceGolemImage.replace('<svg ', '<svg x="105" y="10" width="110" height="110" ')),
  iceWall: paint([38, 106, 174].map(x => iceWallImage.replace('<svg ', '<svg x="' + x + '" y="14" width="108" height="108" ')).join('')),
  explodingBarrel: paint(barrelImage.replace('<svg ', '<svg x="105" y="11" width="110" height="110" ')),
  antidote: paint('<path fill="#936038" d="M138 25h34v24h-34z"/><path fill="#b6dac0" d="M135 45h41v12l19 24-5 29-18 12h-34l-17-14-1-26 15-25z"/><path fill="#46704c" d="m126 86 50-3 16-5-5 30-16 11h-30l-13-11z"/><path d="m153 102 20-27" stroke="#edf5ba"/><path fill="#9db557" d="M154 98q-8-20 21-23-1 21-21 23z"/>'),
  ascendance: paint('<path fill="#664c65" d="m104 88 19-47 26 17 11-32 17 31 28-15 12 47-23 17-66-2z"/><path fill="#c49050" d="m104 88 36 5 20-14 21 14 36-4-8 20-49 12-47-12z"/><path fill="#e2be7f" d="m143 66 17-30 19 31-19 18z"/><path fill="#8b527b" d="m150 68 10-18 10 18-10 9z"/><path d="m126 57 10 20m57-20-12 20" stroke="#e9c58f"/>'),
  bloodPact: paint('<path fill="#a66e40" d="M117 43q-18-6-22 8t17 12l-3 41q2 14 22 12l77-14 9-52-79 5z"/><path fill="#e5bb80" d="M104 43l90-17q23 0 17 22l-6 44-81 15 6-16 2-30q1-19-28-18z"/><path d="m145 60 42-8m-43 20 39-7m-41 18 16-3" stroke="#9a684d"/><path fill="#913930" d="m157 94 13-13 18 2 10 12-4 16-18 7-17-9z"/><path d="m178 89-7 12 7 8 8-8z" fill="#bb6246"/>'),
  clearMind: paint('<path fill="#9b7749" d="m160 16 35 20 13 44-20 30-26 13-28-12-21-31 13-44z"/><path fill="#bedecc" d="m160 26 27 16 11 36-17 26-21 11-21-11-16-26 10-36z"/><path fill="#72958b" stroke="none" d="m160 27 27 15 11 36-38 37 11-42z"/><path fill="#e6f2d9" stroke="none" d="m133 42 27-15 11 46-48 5z"/><path fill="#fff6cb" stroke="none" d="m162 54 4 12 13 5-13 4-4 14-4-14-14-4 14-5z"/>'),
  crosswindStep: paint('<path fill="#5c4033" d="m143 23 44 12-12 47 35 14 15 14-51 12-56-12 5-28z"/><path fill="#72968d" d="m143 23 44 12-16 43-25 8-22-4z"/><path fill="#cba86f" d="m124 83 24-7 17 8 9 13-48 1z"/><path fill="#bcd3bc" d="m115 64-25 4 30-18-13-12 35 5-15 14z"/><path d="m82 87 24-6m-15 21 21-6" stroke="#82664d"/>'),
  purge: paint('<path fill="#976847" d="m155 44 22 8-11 50-17 18-16-8 1-18z"/><path fill="#7a674d" d="m146 34 19-15 20 11 10 25-12 19-29-8-15-10z"/><path fill="#bed1a1" d="m145 40 26-7 20 15-8 17-20-6-19-3z"/><path fill="#e7c37c" d="m148 72 19 6-5 11-19-7z"/><path d="m117 52 11-8m75 5 13-6m-19 31 13 6" stroke="#fff2ba"/>'),
  seethe: paint('<path fill="#754138" d="m109 78 26-12 10 8 14-7 15 7 13-8 24 12-9 30-16 13h-52l-17-14z"/><path fill="#be7950" d="m109 78 28 12h48l26-12-10 15-17 10h-49l-17-12z"/><path fill="#943e30" d="m138 73 10-25 8 13 5-31 17 25 4 18-14 8h-17z"/><path fill="#f5b46b" stroke="none" d="m153 74 11-29 9 29-9 7z"/>'),
  steadyHand: paint('<path fill="#896044" d="m124 42 37-23 37 23 4 42-25 38h-33l-26-38z"/><path fill="#c7ac74" d="m132 48 29-20 29 20 3 35-23 29h-19l-23-30z"/><circle cx="161" cy="72" r="27" fill="#537469"/><path fill="#e9d49d" d="m161 48 8 16 16 8-16 8-8 16-8-16-16-8 16-8z"/><path fill="#875240" stroke="none" d="m161 48 8 16-8 8z"/>'),
  bloodmossTonic: paint('<path fill="#976b40" d="m147 21 25 1-2 18h-22z"/><path fill="#a6bb86" d="m146 39 28 0-2 17 23 19 5 26-17 17h-46l-17-17 5-24 22-22z"/><path fill="#823d49" d="m123 87 27-5 44 5 2 13-14 15h-44l-15-15z"/><path fill="#ba715d" stroke="none" d="m126 91 25-5 28 2-32 17-14-3z"/><path fill="#d0c27e" d="m160 104-9-8v-9l7 3 4-11 7 7-3 13z"/><path d="m130 77 18-14m-23 30 4 8" stroke="#f9eaba" opacity=".75"/>'),
  galeTonic: paint('<g transform="rotate(19 160 74)"><path fill="#8d6546" d="m151 16 19 0 2 14-22 1z"/><path fill="#b6d1c4" d="M147 29h27l-3 13 8 32 0 22-19 25-19-25V74l9-33z"/><path fill="#4a9086" d="m143 74 17-6 16 4v22l-16 23-16-21z"/><path fill="#f1e3a8" d="m153 90 9-14 8-1-4 10 7 3-15 14-1-8z"/><path d="m149 66 7-22m-8 61 6 7" stroke="#f2efd4"/></g><path d="m109 75 23-10m-16 30 13-6m59-44 19-9" stroke="#fff0ba" opacity=".72"/>'),
  bastionDraught: paint('<path fill="#705247" d="M143 29h34v20h-34z"/><path fill="#a89777" d="m141 44 38 0 24 22-3 37-19 14h-42l-20-14-3-37z"/><path fill="#436784" d="m120 79 80 0-2 23-18 11h-41l-17-12z"/><path fill="#7c6661" d="M117 66h86l-4 13h-78z"/><path fill="#ac8a57" d="m144 74 16-6 16 6-2 19-14 13-14-13z"/><path fill="#ded7b1" stroke="none" d="m151 79 9-4 9 4-2 13-7 8-7-8z"/><path d="m123 68 12-12m51 24 8-1" stroke="#e3d8b4"/>'),
  starheartElixir: paint('<path d="M160 13l5 7 10 3-10 3-5 7-5-7-10-3 10-3z" fill="#f0cf76"/><path fill="#b88b52" d="M145 30h30l-4 17h-22z"/><path fill="#604b75" d="m151 44 18-1 30 33-9 31-30 14-30-14-9-31z"/><path fill="#917bad" stroke="none" d="m151 48 12 10-15 35-21-16z"/><path fill="#503966" stroke="none" d="m192 79-8 25-24 13 11-34z"/><path fill="#f5dc87" d="m160 59 6 17 16 5-16 6-6 16-6-16-16-6 16-5z"/><path d="m111 53 6 4m85 51 12 6m-3-56-6 5" stroke="#fff2b0"/>'),
  swiftTonic: paint('<g transform="rotate(23 160 73)"><path fill="#9e633c" d="M147 21h27v17h-27z"/><path fill="#efcb92" d="M145 37h31v20l15 15v29l-14 17h-32l-14-17V72l14-15z"/><path fill="#c9813e" d="m133 83 55-6v25l-13 13h-28l-13-14z"/><path fill="#ffdd8e" stroke="none" d="m165 66-22 23h15l-5 16 23-23h-14z"/><path d="M145 67l-6 9" stroke="#fff0c6"/></g>'),
  tyrantsStance: paint('<path fill="#93613c" d="m116 38 34 20 11-36 15 36 29-21-8 62-17 19h-38l-20-18z"/><path fill="#dfad5f" d="m116 38 34 20 11-36 15 36 29-21-13 42h-60z"/><path fill="#b28653" d="m125 80 36 5 37-5-5 23-16 13h-33l-16-13z"/><path fill="#83404b" d="m146 80 15-13 15 13-15 15z"/><path d="m142 102 19 4 19-4" stroke="#f1c97b"/>'),
  vengeance: paint('<path fill="#66413b" d="m109 69 10-32 38-16 38 15 16 36-14 46h-74z"/><path fill="#835048" d="m119 37 38-16 38 15 8 18-45-7-45 8z"/><path fill="#b27a62" d="m114 58 43-8 46 8 8 15-18 23-34-8-33 10-17-27z"/><path fill="#46242b" d="m123 65 34 9 35-9-9 16-25 4-27-4z"/><path fill="#cc674c" stroke="none" d="m129 70 26 7-19 1zm57 0-24 7 17 1z"/><path d="m142 98-5 18m23-19v19m18-17 5 17" stroke="#50302d"/>'),
};

export const utilityItemArtOf = (id: CardId): string | undefined => ART[id] ?? bombArtOf(id, true);
