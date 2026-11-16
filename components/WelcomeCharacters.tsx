import React from 'react';
import { Nakhool3D, Person3D } from '@/components/oasis-3d/models';
import { WELCOME_ACTORS } from '@/constants/welcomeScene';

const WELCOME_NAKHOOL_PALETTE = {
  trunk: '#A66D3B',
  band: '#D6A34F',
  face: '#F3C871',
  eye: '#33271E',
  feet: '#795133',
  mouth: '#A95E38',
  crown: '#5EA744',
};

/** Original animated models, rendered inside the welcome environment's live Canvas. */
export function WelcomeCharacters() {
  return (
    <>
      <group position={WELCOME_ACTORS.boy.position} rotation={[0, 0.1, 0]} scale={WELCOME_ACTORS.boy.scale}>
        <Person3D
          playerOutfit
          costume="formal"
          action="wave"
          skinTone="#DDA878"
          skinHighlight="#EBC098"
          faceFill
          drapedBisht
        />
      </group>
      <group position={WELCOME_ACTORS.nakhool.position} scale={WELCOME_ACTORS.nakhool.scale}>
        <Nakhool3D walking={false} pose="wave" palette={WELCOME_NAKHOOL_PALETTE} welcomeFace />
      </group>
    </>
  );
}
