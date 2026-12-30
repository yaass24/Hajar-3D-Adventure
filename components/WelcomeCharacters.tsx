import React from 'react';
import { NakhoolChibi3D } from '@/components/characters/Chibi3D';
import { ToySaud3D } from '@/components/characters/ToySaud3D';
import { WELCOME_ACTORS } from '@/constants/welcomeScene';

/** Original animated models, rendered inside the welcome environment's live Canvas. */
export function WelcomeCharacters() {
  return (
    <>
      <group position={WELCOME_ACTORS.boy.position} rotation={[0, 0.1, 0]} scale={WELCOME_ACTORS.boy.scale}>
        {/* the approved cast look, and the explorer the player chose (Saud or Sara) */}
        <ToySaud3D walking={false} costume="formal" action="wave" />
      </group>
      <group position={WELCOME_ACTORS.nakhool.position} scale={WELCOME_ACTORS.nakhool.scale}>
        <NakhoolChibi3D pose="wave" />
      </group>
    </>
  );
}
