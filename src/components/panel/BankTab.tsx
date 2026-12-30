import { memo, useMemo } from 'react';
import type { Translations } from '../../i18n/translations';
import type { BankSubTab, BiomeId, CosmeticItem, Fruit, SoundscapeId } from '../../types/domain';

interface BankTabProps {
  t: Translations;
  subTab: BankSubTab;
  fruits: readonly Fruit[];
  smallPoolCount: number;
  cosmetics: readonly CosmeticItem[];
  activeBiomeId: BiomeId;
  activeSoundscapeId: SoundscapeId;
  onSetSubTab: (tab: BankSubTab) => void;
  onMergeSmallFruits: () => void;
  onClaimFruit: (fruitId: string) => void;
  onBankFruit: (fruitId: string) => void;
  onActivateCosmetic: (item: CosmeticItem) => void;
}

export const BankTab = memo(function BankTab({
  t,
  subTab,
  fruits,
  smallPoolCount,
  cosmetics,
  activeBiomeId,
  activeSoundscapeId,
  onSetSubTab,
  onMergeSmallFruits,
  onClaimFruit,
  onBankFruit,
  onActivateCosmetic,
}: BankTabProps) {
  const subTabs: ReadonlyArray<readonly [BankSubTab, string]> = [
    ['fruits', t.bank.tabFruits],
    ['history', t.bank.tabHistory],
    ['cosmetics', t.bank.tabCosmetics],
  ];

  const { activeFruits, historyFruits } = useMemo(() => {
    const active: Fruit[] = [];
    const history: Fruit[] = [];
    for (const f of fruits) {
      if (f.status === 'ready' || f.status === 'banked') active.push(f);
      else history.push(f);
    }
    return { activeFruits: active, historyFruits: history };
  }, [fruits]);

  const catLabel = (cat: CosmeticItem['category']) =>
    cat === 'biome' ? t.bank.catBiome : cat === 'aura' ? t.bank.catAura : t.bank.catSoundscape;

  const cosmeticName = (item: CosmeticItem) =>
    (t.cosmetics as Record<string, string>)[item.id] ?? item.name;

  return (
    <>
      <div className="sub-tabs">
        {subTabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`sub-tab ${subTab === key ? 'active' : ''}`}
            onClick={() => onSetSubTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'fruits' && (
        <>
          <button
            type="button"
            className={smallPoolCount >= 3 ? 'btn-gold' : 'btn-secondary'}
            style={{ width: '100%' }}
            disabled={smallPoolCount < 3}
            onClick={onMergeSmallFruits}
          >
            {t.bank.mergeBtn(smallPoolCount)}
          </button>

          {activeFruits.length > 0 ? (
            activeFruits.map((f) => (
              <div key={f.id} className="card">
                <div className="row">
                  <span className="small" style={{ color: 'var(--gold)', fontWeight: 700 }}>
                    {t.fruits[f.tier]}
                  </span>
                  <span className="badge badge-active">
                    {f.status === 'ready' ? t.bank.statusReady : t.bank.statusBanked}
                  </span>
                </div>
                <div style={{ fontWeight: 600, margin: '4px 0 8px' }}>{f.label}</div>
                <div className="grid-2">
                  <button type="button" className="btn-primary" onClick={() => onClaimFruit(f.id)}>
                    {t.popover.claim}
                  </button>
                  {f.status === 'ready' ? (
                    <button type="button" className="btn-secondary" onClick={() => onBankFruit(f.id)}>
                      {t.popover.toBank}
                    </button>
                  ) : (
                    <div />
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="muted" style={{ textAlign: 'center', padding: '18px 0' }}>
              {t.bank.emptyFruits}
            </div>
          )}
        </>
      )}

      {subTab === 'history' &&
        (historyFruits.length > 0 ? (
          historyFruits.map((f) => (
            <div key={f.id} className="card row">
              <span>{f.label}</span>
              <span className="muted small">
                {f.status === 'merged' ? t.bank.statusMerged : t.bank.statusClaimed}
              </span>
            </div>
          ))
        ) : (
          <div className="muted">{t.bank.emptyHistory}</div>
        ))}

      {subTab === 'cosmetics' &&
        cosmetics.map((c) => {
          const isActive =
            (c.category === 'biome' && activeBiomeId === c.id) ||
            (c.category === 'soundscape' && activeSoundscapeId === c.id);
          return (
            <div key={c.id} className="card row">
              <div>
                <div style={{ fontWeight: 600, fontSize: '13px' }}>{cosmeticName(c)}</div>
                <div className="muted small">{catLabel(c.category)}</div>
              </div>
              <button
                type="button"
                className={isActive ? 'btn-primary' : c.unlocked ? 'btn-secondary' : 'btn-gold'}
                style={{ padding: '6px 10px', fontSize: '11.5px' }}
                onClick={() => onActivateCosmetic(c)}
              >
                {isActive
                  ? t.bank.active
                  : c.unlocked
                    ? t.bank.select
                    : t.bank.smallCost(c.costSmallFruits)}
              </button>
            </div>
          );
        })}
    </>
  );
});
