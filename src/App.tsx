/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { FlightGame } from './components/FlightGame';
import { FlightLogModal } from './components/FlightLogModal';
import { AboutPlaneModal } from './components/AboutPlaneModal';
import { PilotSkillsModal } from './components/PilotSkillsModal';
import { loadPilotProfile, PilotProfile } from './data/skills';

export default function App() {
  const [isLogOpen, setIsLogOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isSkillsOpen, setIsSkillsOpen] = useState(false);
  const [pilotProfile, setPilotProfile] = useState<PilotProfile>(() => loadPilotProfile());

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#1e100a] text-stone-100 select-none">
      {/* 2.5D Three.js Game Engine & UI */}
      <FlightGame
        onOpenLog={() => setIsLogOpen(true)}
        onOpenAbout={() => setIsAboutOpen(true)}
        onOpenSkills={() => setIsSkillsOpen(true)}
        pilotProfile={pilotProfile}
        onProfileUpdate={setPilotProfile}
      />

      {/* Pilot Skills Upgrade & Tuning Modal */}
      <PilotSkillsModal
        isOpen={isSkillsOpen}
        onClose={() => setIsSkillsOpen(false)}
        profile={pilotProfile}
        onProfileUpdate={setPilotProfile}
      />

      {/* Flight Log & Hall of Fame Modal */}
      <FlightLogModal
        isOpen={isLogOpen}
        onClose={() => setIsLogOpen(false)}
      />

      {/* Plane Lore & 3D Engineering Modal */}
      <AboutPlaneModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
      />
    </main>
  );
}
