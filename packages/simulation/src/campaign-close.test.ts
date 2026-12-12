import { parseMoney, parseTick } from "@landlord/shared";
import { describe, expect, it } from "vitest";

import {
  CAMPAIGN_POLICY,
  GAME_MONTH_TICKS,
  PLAYER_ORGANIZATION_ID,
  RIVAL_ORGANIZATION_ID,
} from "./game-data";
import { createViewProjection } from "./projection";
import { createInitialState } from "./state";

/**
 * WP-6d (decisión del 2026-12-12): la partida es una campaña acotada de 24 meses. Al cerrarla se
 * publica el marcador comparado (patrimonio, activos y ocupación de ambas organizaciones) y mientras
 * dura ese dato es privado: el score sale a la luz sólo al terminar.
 */

function campaignOf(tick: number, playerCash: number, rivalCash: number) {
  const state = createInitialState(1);
  state.clock = { ...state.clock, tick: parseTick(tick) };
  state.phase2.balances.set(PLAYER_ORGANIZATION_ID, parseMoney(playerCash));
  state.phase2.balances.set(RIVAL_ORGANIZATION_ID, parseMoney(rivalCash));
  return createViewProjection(state, true).economy!.campaign;
}

describe("WP-6d · cierre de campaña", () => {
  it("mantiene el marcador privado antes de la fecha de cierre", () => {
    const campaign = campaignOf(CAMPAIGN_POLICY.lengthMonths * GAME_MONTH_TICKS - 1, 50_000, 1_000);
    expect(campaign.finished).toBe(false);
    expect(campaign.verdict).toBeNull();
    expect(campaign.score).toBeNull();
    expect(campaign.currentMonth).toBe(CAMPAIGN_POLICY.lengthMonths);
    expect(campaign.lengthMonths).toBe(CAMPAIGN_POLICY.lengthMonths);
  });

  it("al cerrar la campaña publica el marcador y declara al ganador por patrimonio", () => {
    const campaign = campaignOf(CAMPAIGN_POLICY.lengthMonths * GAME_MONTH_TICKS, 50_000, 1_000);
    expect(campaign.finished).toBe(true);
    expect(campaign.verdict).toBe("player");
    expect(campaign.score?.player.equity).toBeGreaterThan(campaign.score!.rival.equity);
    expect(campaign.score?.player.cash).toBe(50_000);
    expect(campaign.score?.rival.cash).toBe(1_000);
  });

  it("declara empate cuando el patrimonio coincide y victoria del rival cuando le toca", () => {
    expect(campaignOf(CAMPAIGN_POLICY.lengthMonths * GAME_MONTH_TICKS, 2_000, 2_000).verdict).toBe(
      "draw",
    );
    expect(campaignOf(CAMPAIGN_POLICY.lengthMonths * GAME_MONTH_TICKS, 1_000, 50_000).verdict).toBe(
      "rival",
    );
  });
});
