import React, { useEffect, useMemo } from 'react';
import { useFrame } from '@/components/oasis-3d/runtime';
import { Basket3D, GroundShadow } from '@/components/oasis-3d/models';
import { MAIN_MENU_COSTUME, PLAYER_COSTUMES, PlayerCostumeKey } from '@/constants/playerCostumes';
import { Action, buildHuman, buildNakhool, ChibiModel, NakhoolPose, NpcKind, npcLook, performerLook, saudLook } from './chibiModel';

/**
 * React wrappers for the HAJAR character family. The models themselves are built in plain
 * three.js (chibiModel.ts) following the approved character sheet; here they are mounted,
 * animated every frame and disposed with the component.
 */

export type { Action, NpcKind } from './chibiModel';

function Model({ model, walking, action }: { model: ChibiModel; walking: boolean; action: string }) {
  useEffect(() => () => model.dispose(), [model]);
  useFrame(({ clock }) => model.update(clock.elapsedTime, walking, action));
  return <primitive object={model.group} />;
}

/** Saud, the player. His outfit follows the stage costume. */
export function Saud3D({ costume = MAIN_MENU_COSTUME, walking = false, action = 'idle', dates = 0, limes = 0 }: {
  costume?: PlayerCostumeKey; walking?: boolean; action?: Action; dates?: number; limes?: number;
}) {
  const model = useMemo(() => buildHuman(saudLook(PLAYER_COSTUMES[costume])), [costume]);
  return <group>
    <GroundShadow size={0.85} />
    <Model model={model} walking={walking} action={action} />
    {dates > 0 ? <group position={[-0.5, 0.42, 0.1]} scale={0.7}><Basket3D count={dates} /></group> : null}
    {limes > 0 ? <group position={[0.5, 0.42, 0.1]} scale={0.6}><Basket3D limes count={limes} /></group> : null}
  </group>;
}

/** Nakhool, the palm companion. */
export function NakhoolChibi3D({ walking = false, pose = 'idle' }: { walking?: boolean; pose?: NakhoolPose }) {
  const model = useMemo(() => buildNakhool(), []);
  return <group>
    <GroundShadow size={0.6} />
    <Model model={model} walking={walking} action={pose} />
  </group>;
}

/** Supporting cast from the character sheet. */
export function Npc3D({ kind, walking = false, action = 'idle' }: { kind: NpcKind; walking?: boolean; action?: Action }) {
  const model = useMemo(() => buildHuman(npcLook(kind)), [kind]);
  return <group>
    <GroundShadow size={kind === 'friend' || kind === 'girl' ? 0.72 : 0.85} />
    <Model model={model} walking={walking} action={action} />
  </group>;
}

/** Folk-troupe performer clapping in the festival plaza (decorative). */
export function Performer3D({ index = 0 }: { index?: number }) {
  const model = useMemo(() => buildHuman(performerLook(index)), [index]);
  return <group>
    <GroundShadow size={0.85} />
    <Model model={model} walking={false} action="clap" />
  </group>;
}
