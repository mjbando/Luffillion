-- Puts back everything the Season II balancing took (see src/lib/balance-server.ts), from balance_backup.
-- What captains earned since then is kept: RP and XP get back the difference, not the old total.
BEGIN;
LOCK TABLE ranked_matches, captain_accounts, ranked_profiles, captain_progression IN SHARE ROW EXCLUSIVE MODE;
UPDATE ranked_profiles p SET points = p.points + (b.before->>'points')::int - (b.taken->'now'->>'points')::int FROM balance_backup b WHERE b.account_id = p.account_id;
UPDATE captain_progression c SET xp = c.xp + (b.before->>'xp')::int - (b.taken->'now'->>'xp')::int,
  hint_tokens = greatest(c.hint_tokens, coalesce((b.before->>'hint_tokens')::int, 0)), double_xp_tokens = greatest(c.double_xp_tokens, coalesce((b.before->>'double_xp_tokens')::int, 0)),
  double_rp_tokens = greatest(c.double_rp_tokens, coalesce((b.before->>'double_rp_tokens')::int, 0)), streak_protectors = greatest(c.streak_protectors, coalesce((b.before->>'streak_protectors')::int, 0)),
  equipped_name_color = coalesce(b.before->>'equipped_name_color', c.equipped_name_color), equipped_victory = coalesce(b.before->>'equipped_victory', c.equipped_victory)
  FROM balance_backup b WHERE b.account_id = c.account_id;
UPDATE captain_accounts a SET coins = greatest(a.coins, (b.before->>'coins')::int), equipped_character = coalesce(b.before->>'equipped_character', a.equipped_character) FROM balance_backup b WHERE b.account_id = a.id;
UPDATE xp_ledger l SET amount = (x->>'was')::int FROM balance_backup b, jsonb_array_elements(b.taken->'adventure') x WHERE l.account_id = b.account_id AND l.source = x->>'source' AND l.ref = x->>'ref';
INSERT INTO xp_ledger (account_id, source, ref, amount, created_at) SELECT b.account_id, x->>'source', x->>'ref', (x->>'amount')::int, b.created_at FROM balance_backup b, jsonb_array_elements(b.taken->'rankXp') x ON CONFLICT DO NOTHING;
INSERT INTO battle_pass_claims SELECT r.* FROM balance_backup b, jsonb_populate_recordset(NULL::battle_pass_claims, b.taken->'claims') r ON CONFLICT DO NOTHING;
INSERT INTO reward_chests SELECT r.* FROM balance_backup b, jsonb_populate_recordset(NULL::reward_chests, b.taken->'chests') r ON CONFLICT DO NOTHING;
INSERT INTO character_unlocks SELECT r.* FROM balance_backup b, jsonb_populate_recordset(NULL::character_unlocks, b.taken->'characters') r ON CONFLICT DO NOTHING;
INSERT INTO cosmetic_unlocks SELECT r.* FROM balance_backup b, jsonb_populate_recordset(NULL::cosmetic_unlocks, b.taken->'cosmetics') r ON CONFLICT DO NOTHING;
INSERT INTO coin_ledger SELECT r.* FROM balance_backup b, jsonb_populate_recordset(NULL::coin_ledger, b.taken->'coins') r ON CONFLICT DO NOTHING;
INSERT INTO treasure_chest_openings (id, account_id, chest_rarity, reward_rarity, character_id, duplicate_coins, cost, created_at)
  SELECT (x->>'id')::uuid, (x->>'account_id')::uuid, x->>'chest_rarity', x->>'reward_rarity', x->>'character_id', (x->>'duplicate_coins')::int, (x->>'cost')::int, (x->>'created_at')::timestamptz
  FROM balance_backup b, jsonb_array_elements(b.taken->'openings') x WHERE NOT (x ? 'zeroed') ON CONFLICT DO NOTHING;
UPDATE treasure_chest_openings o SET duplicate_coins = (x->>'duplicate_coins')::int FROM balance_backup b, jsonb_array_elements(b.taken->'openings') x WHERE x ? 'zeroed' AND o.id = (x->>'id')::uuid;
DELETE FROM captain_notices WHERE kind = 'balance-v1';
DROP TABLE balance_backup;
COMMIT;
-- Leave the 's2_balance_v1' row in battle_pass_migrations, or the balancing would run again.
