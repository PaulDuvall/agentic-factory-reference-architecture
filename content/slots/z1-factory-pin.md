A tenant runs the factory's checks, not a copy it can edit. [Decision 0011](https://github.com/PaulDuvall/factory/blob/80df81396252cb65f92acc922827a9aea63b5a96/docs/decisions/0011-factory-and-tenants.md#repositories) has each tenant call the factory at a pinned commit SHA.

A pin by SHA means a change on the tenant's branch cannot alter the checks of record. A [factory release](7-plant-security.md#z7-factory-release) gives the tenant a named version to pin.
