A signature proves intent only if the agent cannot produce it. FACTORY [decision 0003](https://github.com/PaulDuvall/factory/blob/80df81396252cb65f92acc922827a9aea63b5a96/docs/decisions/0003-approver-key.md) binds each approval to a key a person holds in hardware.

The [signatures check](3-stations.md#z3-signature-verification) rejects any protected change without that signature. The [receipt post](https://www.paulmduvall.com/no-receipt-no-deploy/#5-how-it-goes-bad) adds that the agent cannot sign for a person, because its sandbox holds no keys.
