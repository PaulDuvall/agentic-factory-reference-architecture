FACTORY [decision 0011](https://github.com/PaulDuvall/factory/blob/80df81396252cb65f92acc922827a9aea63b5a96/docs/decisions/0011-factory-and-tenants.md#tenant-contract) splits the factory from the teams it serves. The manifest is how a tenant tells the factory where its specs live and how to check, build and deploy it.

The manifest sits on a protected path, so a change to it needs an approver's signature. The [floors](3-stations.md#z3-floors) bound what it may set.
