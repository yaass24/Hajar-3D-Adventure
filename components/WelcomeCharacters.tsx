import React from 'react';
import { NakhoolChibi3D, Saud3D } from '@/components/characters/Chibi3D';
import { WELCOME_ACTORS } from '@/constants/welcomeScene';

/** Original animated models, rendered inside the welcome environment's live Canvas. */
export function WelcomeCharacters() {
  return (
    <>
      <group position={WELCOME_ACTORS.boy.position} rotation={[0, 0.1, 0]} scale={WELCOME_ACTORS.boy.scale}>
        <Saud3D costume="formal" action="wave" />
      </group>
      <group position={WELCOME_ACTORS.nakhool.position} scale={WELCOME_ACTORS.nakhool.scale}>
        <NakhoolChibi3D pose="wave" />
      </group>
    </>
  );
}
