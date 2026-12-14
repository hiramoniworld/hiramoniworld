import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  AudioLines,
  Atom,
  BookOpen,
  Clock3,
  Compass,
  Eye,
  Mail,
  MessageCircle,
  Orbit,
  Sparkles,
  Star,
  WandSparkles,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { RoomWebGLBackdrop } from '../components/RoomWebGLBackdrop';
import { SECTION_DIRECTORY } from '../utils/i18n';
import './UniverseRoomPage.css';

type Position = { x: number; y: number };
type LoreItem = {
  id: string;
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  x: number;
  y: number;
  unlockAt?: number;
};

const PROGRESS_KEY = 'hira.universe-room.progress.v1';

const ROOM_SPOTS: Position[] = [
  { x: 18, y: 27 }, { x: 42, y: 18 }, { x: 68, y: 25 },
  { x: 86, y: 43 }, { x: 25, y: 48 }, { x: 52, y: 43 },
  { x: 76, y: 60 }, { x: 17, y: 69 }, { x: 42, y: 68 },
  { x: 64, y: 75 }, { x: 87, y: 72 },
];

const CHAMBER_ICONS: Record<string, React.ElementType> = {
  galaxy: Orbit,
  discovery: Sparkles,
  questions: MessageCircle,
  letters: Mail,
  timemachine: Clock3,
  hidden: Eye,
  sound: AudioLines,
  mirror: WandSparkles,
  story: BookOpen,
  science: Atom,
  messages: MessageCircle,
};

const LORE_ITEMS: LoreItem[] = [
  {
    id: 'stardust',
    titleBn: 'নক্ষত্রের ধুলো',
    titleEn: 'Stardust',
    bodyBn: 'তোমার শরীরের অনেক মৌল একসময় নক্ষত্রের ভেতরে তৈরি হয়েছিল। এই ছোট্ট আলো মনে করিয়ে দেয়—আমরা সবাই মহাবিশ্বের গল্পের অংশ।',
    bodyEn: 'Many elements in your body were forged inside stars. This little light is a reminder that you are part of the universe.',
    x: 31,
    y: 16,
  },
  {
    id: 'nebula',
    titleBn: 'নীহারিকার কুয়াশা',
    titleEn: 'Nebula Mist',
    bodyBn: 'নীহারিকা হলো গ্যাস ও ধুলোর বিশাল মেঘ। কোথাও কোথাও সেই মেঘের ভেতরেই নতুন নক্ষত্রের জন্ম হয়।',
    bodyEn: 'A nebula is a vast cloud of gas and dust. In some of these clouds, new stars are born.',
    x: 56,
    y: 31,
  },
  {
    id: 'quiet-orbit',
    titleBn: 'নীরব কক্ষপথ',
    titleEn: 'Quiet Orbit',
    bodyBn: 'সব আবিষ্কারের জন্য দৌড়াতে হয় না। কখনো একটু থেমে চারপাশ দেখলেই নতুন কিছু চোখে পড়ে।',
    bodyEn: 'Not every discovery needs a rush. Sometimes a quiet pause is enough to notice something new.',
    x: 91,
    y: 17,
  },
];

const BONUS_ITEMS: LoreItem[] = [
  {
    id: 'first-whisper',
    titleBn: 'প্রথম ফিসফিস',
    titleEn: 'First Whisper',
    bodyBn: 'তুমি ঘরের ভেতর তিনটি পদক্ষেপ এগিয়েছ। কুয়াশার আড়ালে ছোট্ট একটি আলো তোমার জন্য জেগে উঠেছে।',
    bodyEn: 'You have taken three steps into the room. A small light has awakened behind the mist.',
    x: 10,
    y: 37,
    unlockAt: 3,
  },
  {
    id: 'moon-note',
    titleBn: 'চাঁদের চিঠি',
    titleEn: 'A Note from the Moon',
    bodyBn: 'আরও তিনটি পদক্ষেপে চাঁদের আলোয় একটি গোপন নোট দেখা দিয়েছে। ধীরে এগোলে এই ঘর আরও গল্প খুলে দেবে।',
    bodyEn: 'After another three steps, a hidden note appeared in the moonlight. Keep exploring gently; the room has more stories.',
    x: 90,
    y: 60,
    unlockAt: 6,
  },
  {
    id: 'hidden-door',
    titleBn: 'কুয়াশার দরজা',
    titleEn: 'The Fog Door',
    bodyBn: 'নয়টি পদক্ষেপের পর কুয়াশার মধ্যে একটি নতুন দরজা দেখা যায়। এটি তোমার আবিষ্কারের পথের একটি ছোট্ট পুরস্কার।',
    bodyEn: 'After nine steps, a new door appears in the mist. It is a small reward for your curiosity.',
    x: 50,
    y: 12,
    unlockAt: 9,
  },
];

export const UniverseRoomPage: React.FC = () => {
  const { language, siteSettings, reducedMotion } = useAuth();
  const navigate = useNavigate();
  const isBn = language === 'bn';
  const visibleSections = new Set(siteSettings.visibleSections || SECTION_DIRECTORY.map((section) => section.id));
  const chambers = SECTION_DIRECTORY.filter((section) => visibleSections.has(section.id));
  const [girlPosition, setGirlPosition] = useState<Position>({ x: 50, y: 77 });
  const [steps, setSteps] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    const stored = Number(window.localStorage.getItem(PROGRESS_KEY) || 0);
    return Number.isFinite(stored) ? Math.max(0, stored) : 0;
  });
  const [hoveredChamber, setHoveredChamber] = useState<string | null>(null);
  const [selectedChamber, setSelectedChamber] = useState<(typeof SECTION_DIRECTORY)[number] | null>(null);
  const [selectedLore, setSelectedLore] = useState<LoreItem | null>(null);

  useEffect(() => {
    window.localStorage.setItem(PROGRESS_KEY, String(steps));
  }, [steps]);

  const moveBy = (dx: number, dy: number) => {
    setGirlPosition((current) => ({
      x: Math.max(8, Math.min(92, current.x + dx)),
      y: Math.max(14, Math.min(86, current.y + dy)),
    }));
    setSteps((current) => Math.min(999, current + 1));
    setHoveredChamber(null);
  };

  const walkTo = (position: Position) => {
    setGirlPosition({
      x: Math.max(8, Math.min(92, position.x)),
      y: Math.max(14, Math.min(86, position.y)),
    });
    setSteps((current) => Math.min(999, current + 1));
    setHoveredChamber(null);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (selectedChamber || selectedLore) return;
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const key = event.key.toLowerCase();
      const directions: Record<string, Position> = {
        arrowup: { x: 0, y: -5 },
        w: { x: 0, y: -5 },
        arrowdown: { x: 0, y: 5 },
        s: { x: 0, y: 5 },
        arrowleft: { x: -5, y: 0 },
        a: { x: -5, y: 0 },
        arrowright: { x: 5, y: 0 },
        d: { x: 5, y: 0 },
      };
      const direction = directions[key];
      if (!direction) return;
      event.preventDefault();
      moveBy(direction.x, direction.y);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedChamber, selectedLore]);

  const handleFloorClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest('.room-portal, .room-lore-orb, .room-controls, .room-modal')) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 100;
    const y = ((event.clientY - bounds.top) / bounds.height) * 100;
    walkTo({ x, y });
  };

  const nearbyChamberId = chambers.reduce<string | null>((nearest, chamber) => {
    const originalIndex = SECTION_DIRECTORY.findIndex((item) => item.id === chamber.id);
    const spot = ROOM_SPOTS[originalIndex] || ROOM_SPOTS[0];
    const distance = Math.hypot(girlPosition.x - spot.x, girlPosition.y - spot.y);
    if (distance > 13) return nearest;
    if (!nearest) return chamber.id;
    const nearestIndex = SECTION_DIRECTORY.findIndex((item) => item.id === nearest);
    const nearestSpot = ROOM_SPOTS[nearestIndex] || ROOM_SPOTS[0];
    const nearestDistance = Math.hypot(girlPosition.x - nearestSpot.x, girlPosition.y - nearestSpot.y);
    return distance < nearestDistance ? chamber.id : nearest;
  }, null);
  const nextMilestone = [3, 6, 9].find((milestone) => steps < milestone);
  const discoveredCount = BONUS_ITEMS.filter((item) => steps >= (item.unlockAt || 0)).length;

  return (
    <div className="hira-room-page">
      <div className="room-topline">
        <div>
          <p className="room-eyebrow">{isBn ? 'HIRA · কুয়াশার ঘর' : 'HIRA · THE FOGBOUND ROOM'}</p>
          <h1>{isBn ? 'মহাবিশ্বের ভেতর তোমার ছোট্ট ঘর' : 'Your Room Inside the Universe'}</h1>
          <p className="room-intro">
            {isBn
              ? 'মেয়েটিকে পথ দেখাও, ভাসমান দরজার কাছে যাও, আর আলো-নীহারিকার গল্প আবিষ্কার করো।'
              : 'Guide the little explorer, approach floating doors, and discover the stories hidden in stars and nebulae.'}
          </p>
        </div>
        <div className="room-progress-card">
          <span>{isBn ? 'পদক্ষেপ' : 'STEPS'}</span>
          <strong>{steps}</strong>
          <div className="room-progress-track"><i style={{ width: Math.min(100, (steps % 3) * 33.34) + '%' }} /></div>
          <small>
            {nextMilestone
              ? (isBn ? 'পরের আলো খুলতে ' + (nextMilestone - steps) + ' ধাপ বাকি' : (nextMilestone - steps) + ' steps to next discovery')
              : (isBn ? discoveredCount + 'টি গোপন আলো আবিষ্কৃত' : discoveredCount + ' hidden lights discovered')}
          </small>
        </div>
      </div>

      <section className="room-stage" aria-label={isBn ? 'ইন্টারঅ্যাকটিভ 3D মহাকাশঘর' : 'Interactive 3D universe room'} onClick={handleFloorClick}>
        <div className="room-nebula-backdrop" />
        <div className="room-window-glow" />
        <RoomWebGLBackdrop reducedMotion={reducedMotion} />
        <div className="room-back-wall">
          <div className="room-window-frame">
            <div className="room-window-stars" />
            <div className="room-window-planet" />
            <div className="room-window-nebula" />
          </div>
          <div className="room-wall-arch room-wall-arch--left" />
          <div className="room-wall-arch room-wall-arch--right" />
        </div>
        <div className="room-side-wall room-side-wall--left" />
        <div className="room-side-wall room-side-wall--right" />
        <div className="room-floor-plane"><div className="room-floor-lines" /></div>
        <div className="room-fog-layer room-fog-layer--one" />
        <div className="room-fog-layer room-fog-layer--two" />
        <div className="room-light-rays" />

        <div className="room-world-label">
          <span className="room-world-dot" />
          {isBn ? 'ঘরের ভেতর · অন্বেষণ মোড' : 'INSIDE THE ROOM · EXPLORATION MODE'}
        </div>

        {LORE_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="room-lore-orb"
            style={{ left: item.x + '%', top: item.y + '%' }}
            onClick={(event) => {
              event.stopPropagation();
              setSelectedLore(item);
            }}
            aria-label={isBn ? item.titleBn : item.titleEn}
          >
            {item.id === 'stardust' ? <Star /> : item.id === 'nebula' ? <Sparkles /> : <Orbit />}
            <span>{isBn ? item.titleBn : item.titleEn}</span>
          </button>
        ))}

        {BONUS_ITEMS.filter((item) => steps >= (item.unlockAt || 0)).map((item) => (
          <button
            key={item.id}
            type="button"
            className="room-lore-orb room-lore-orb--bonus"
            style={{ left: item.x + '%', top: item.y + '%' }}
            onClick={(event) => {
              event.stopPropagation();
              setSelectedLore(item);
            }}
            aria-label={isBn ? item.titleBn : item.titleEn}
          >
            <WandSparkles />
            <span>{isBn ? item.titleBn : item.titleEn}</span>
            <em>{isBn ? 'নতুন' : 'NEW'}</em>
          </button>
        ))}

        <div className="room-portals" aria-label={isBn ? 'ঘরের বিভাগগুলো' : 'Universe chambers'}>
          {chambers.map((chamber) => {
            const originalIndex = SECTION_DIRECTORY.findIndex((item) => item.id === chamber.id);
            const spot = ROOM_SPOTS[originalIndex] || ROOM_SPOTS[0];
            const Icon = CHAMBER_ICONS[chamber.id] || Compass;
            const active = hoveredChamber === chamber.id || nearbyChamberId === chamber.id;
            return (
              <button
                key={chamber.id}
                type="button"
                className={'room-portal' + (active ? ' is-nearby' : '')}
                style={{ left: spot.x + '%', top: spot.y + '%' }}
                onMouseEnter={() => setHoveredChamber(chamber.id)}
                onFocus={() => setHoveredChamber(chamber.id)}
                onMouseLeave={() => setHoveredChamber(null)}
                onClick={(event) => {
                  event.stopPropagation();
                  walkTo({ x: spot.x, y: Math.min(86, spot.y + 14) });
                  setSelectedChamber(chamber);
                }}
                aria-label={(isBn ? chamber.labelBn : chamber.labelEn) + (isBn ? ' খুলুন' : ' — approach and open')}
              >
                <span className="room-portal-ring"><Icon /></span>
                <span className="room-portal-label">{isBn ? chamber.labelBn : chamber.labelEn}</span>
                <span className="room-portal-action">{isBn ? 'কাছে যাও · প্রবেশ' : 'APPROACH · ENTER'}</span>
              </button>
            );
          })}
        </div>

        <div
          className={'room-girl' + (reducedMotion ? ' is-still' : '')}
          style={{ left: girlPosition.x + '%', top: girlPosition.y + '%' }}
          aria-label={isBn ? 'ঘরের ভেতর থাকা মেয়ে অভিযাত্রী' : 'Girl explorer inside the room'}
        >
          <div className="room-girl-shadow" />
          <svg viewBox="0 0 140 230" role="img" aria-hidden="true">
            <defs>
              <linearGradient id="girlHair" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#27223f" />
                <stop offset="0.55" stopColor="#17182d" />
                <stop offset="1" stopColor="#080d1b" />
              </linearGradient>
              <linearGradient id="girlDress" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#e1c5ff" />
                <stop offset="0.55" stopColor="#9776c8" />
                <stop offset="1" stopColor="#4b477d" />
              </linearGradient>
              <linearGradient id="girlSkin" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ffe2cd" />
                <stop offset="1" stopColor="#c78d82" />
              </linearGradient>
            </defs>
            <ellipse cx="70" cy="218" rx="33" ry="7" fill="#050713" opacity=".45" />
            <path d="M39 53 C23 67 25 105 29 143 C31 169 21 184 18 199 C31 205 43 197 48 184 L53 95 Z" fill="url(#girlHair)" />
            <path d="M101 53 C117 69 115 110 111 148 C109 171 119 187 122 199 C108 205 97 196 92 183 L87 94 Z" fill="url(#girlHair)" />
            <path d="M50 80 L90 80 C97 99 103 121 105 153 L35 153 C38 124 43 99 50 80 Z" fill="url(#girlDress)" />
            <path d="M57 76 L83 76 L87 91 L53 91 Z" fill="url(#girlSkin)" />
            <path d="M47 97 C36 99 33 116 29 139 L35 145 C45 132 50 117 55 105 Z" fill="url(#girlSkin)" />
            <path d="M93 97 C104 99 107 116 111 139 L105 145 C95 132 90 117 85 105 Z" fill="url(#girlSkin)" />
            <path d="M55 91 L85 91 L97 154 L43 154 Z" fill="url(#girlDress)" />
            <path d="M43 145 Q70 157 97 145 L109 199 Q70 211 31 199 Z" fill="#8970bc" />
            <path d="M58 153 L70 164 L82 153 L79 199 L61 199 Z" fill="#d7c2f0" opacity=".75" />
            <path d="M54 193 L67 193 L64 220 L48 220 Z" fill="#e8c6b6" />
            <path d="M73 193 L86 193 L93 220 L77 220 Z" fill="#e8c6b6" />
            <path d="M45 216 Q56 210 67 218 L66 225 L43 225 Z" fill="#262a4b" />
            <path d="M77 218 Q88 210 98 216 L100 225 L78 225 Z" fill="#262a4b" />
            <path d="M42 35 C42 12 57 5 71 7 C91 8 101 25 98 52 C96 70 87 84 70 86 C52 84 42 69 42 35 Z" fill="url(#girlHair)" />
            <ellipse cx="70" cy="47" rx="25" ry="31" fill="url(#girlSkin)" />
            <path d="M44 40 C43 15 57 8 73 9 C94 10 101 26 97 48 C90 39 81 33 69 32 C58 33 51 37 44 48 Z" fill="url(#girlHair)" />
            <path d="M45 42 C49 50 53 47 57 42 C62 38 66 40 68 45 L65 25 C55 27 48 33 45 42 Z" fill="url(#girlHair)" />
            <path d="M95 40 C91 50 87 47 83 42 C78 38 74 40 72 45 L75 25 C85 27 92 33 95 40 Z" fill="url(#girlHair)" />
            <ellipse cx="60" cy="50" rx="2.2" ry="2.8" fill="#362b39" />
            <ellipse cx="80" cy="50" rx="2.2" ry="2.8" fill="#362b39" />
            <path d="M64 65 Q70 69 76 65" stroke="#a65e65" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <path d="M50 78 Q70 86 90 78 L96 98 Q70 109 44 98 Z" fill="#bda0e4" />
            <path d="M70 89 L70 146" stroke="#f5e6ff" strokeWidth="1.6" opacity=".7" />
            <path d="M51 117 Q70 125 89 117" stroke="#f0d9ff" strokeWidth="1.5" opacity=".7" fill="none" />
            <path d="M91 20 L103 14 L102 29 L91 31 Z" fill="#e5c26a" />
            <circle cx="98" cy="22" r="3" fill="#fff0ba" />
          </svg>
          <span className="room-girl-caption">{isBn ? 'তোমার অভিযাত্রী' : 'YOUR EXPLORER'}</span>
        </div>

        <div className="room-controls" aria-label={isBn ? 'চলাচলের নিয়ন্ত্রণ' : 'Movement controls'}>
          <button type="button" onClick={() => moveBy(0, -6)} aria-label="Move up"><ArrowUp /></button>
          <div>
            <button type="button" onClick={() => moveBy(-6, 0)} aria-label="Move left"><ArrowLeft /></button>
            <button type="button" onClick={() => moveBy(0, 6)} aria-label="Move down"><ArrowDown /></button>
            <button type="button" onClick={() => moveBy(6, 0)} aria-label="Move right"><ArrowRight /></button>
          </div>
        </div>

        {nearbyChamberId ? (
          <div className="room-nearby-prompt">
            {isBn ? 'কাছের দরজাটি আলোকিত হয়েছে · ক্লিক করো' : 'Nearby portal illuminated · click to open'}
          </div>
        ) : null}
        <div className="room-stage-hint">
          {isBn ? 'WASD / Arrow Keys · অথবা ঘরের মেঝেতে ট্যাপ করো' : 'WASD / Arrow Keys · or tap the room floor'}
        </div>
      </section>

      <div className="room-bottom-bar">
        <p><span className="room-live-dot" />{isBn ? 'সব দরজা খোলা — ঘুরে দেখো' : 'All chambers are visible — explore freely'}</p>
        <p>{isBn ? 'তারকা ও নীহারিকায় ক্লিক করলে তথ্য দেখা যাবে' : 'Click stars and nebulae to reveal their stories'}</p>
      </div>

      {selectedChamber ? (
        <div className="room-modal-backdrop" role="presentation" onClick={() => setSelectedChamber(null)}>
          <section className="room-modal" role="dialog" aria-modal="true" aria-labelledby="room-chamber-title" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="room-modal-close" onClick={() => setSelectedChamber(null)} aria-label="Close"><X /></button>
            <span className="room-modal-kicker">{isBn ? 'দরজা তোমার জন্য খুলেছে' : 'THE PORTAL IS OPEN'}</span>
            <h2 id="room-chamber-title">{isBn ? selectedChamber.labelBn : selectedChamber.labelEn}</h2>
            <p>{isBn ? selectedChamber.subtitleBn : selectedChamber.subtitleEn}</p>
            <button type="button" className="room-enter-button" onClick={() => navigate(selectedChamber.path)}>
              {isBn ? 'এই অধ্যায়ে প্রবেশ করো' : 'Enter this chamber'} <ArrowRight />
            </button>
          </section>
        </div>
      ) : null}

      {selectedLore ? (
        <div className="room-modal-backdrop" role="presentation" onClick={() => setSelectedLore(null)}>
          <section className="room-modal room-modal--lore" role="dialog" aria-modal="true" aria-labelledby="room-lore-title" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="room-modal-close" onClick={() => setSelectedLore(null)} aria-label="Close"><X /></button>
            <span className="room-modal-kicker">{isBn ? 'ঘরের ভেতরের একটুকরো গল্প' : 'A LITTLE STORY IN THIS ROOM'}</span>
            <h2 id="room-lore-title">{isBn ? selectedLore.titleBn : selectedLore.titleEn}</h2>
            <p>{isBn ? selectedLore.bodyBn : selectedLore.bodyEn}</p>
            <button type="button" className="room-enter-button room-enter-button--quiet" onClick={() => setSelectedLore(null)}>
              {isBn ? 'আবার ঘুরে দেখি' : 'Back to exploring'} <Compass />
            </button>
          </section>
        </div>
      ) : null}
    </div>
  );
};
