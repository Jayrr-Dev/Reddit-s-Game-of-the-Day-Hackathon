# Authored Curio World Item rewards

The v52 outcome accepts existing items only: `{ kind: 'worldItem', item: 'tome-of-regret', quantity: 1..3 }` or `{ kind: 'worldItem', item: 'hex-box', quantity: 1..2 }`. No encounter or acquisition pool changes. Apples, keys and capacity upgrades keep their existing sources.

The recorded Story profile supplies a replay-stable snapshot of its item stacks, available Hell Coffin slots and belt layout; the reducer adds in-run awards, accounts for current unworn equipment and backpack tier, and grants only if the new item can stack or place. A full backpack blocks the branch before taking its cost, not after. Out-of-run inventory changes do not rewrite an already replayed choice.

Replay issues one receipt per run and event ID (or per unique chain stage ID), with the entire item quantity credited atomically against the existing item ledger. The action is not itself a receipt: the server and local preview authenticate it by reducer replay. Unissued runs, Dev preview scenes, and server test visits do not receive these account awards. An authored Hex Box does not set the independent random discovery flag; inventory payment still allows only one seal per run. Authored Tomes count toward the existing in-run Envy requirement.

The exact item branches of The Second Basin, The Fourth Shadow, and The Fallen Meridian can use this outcome. Their other required conditions and branches must still be implemented before activation.
