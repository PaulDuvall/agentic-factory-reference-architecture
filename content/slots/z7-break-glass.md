With no standing production access, a person still sometimes needs to act in an emergency. FACTORY [decision 0007](https://github.com/PaulDuvall/factory/blob/80df81396252cb65f92acc922827a9aea63b5a96/docs/decisions/0007-break-glass-mfa.md#decision) gives that person separate, alarmed, short-lived access.

Every use raises an alarm, so it cannot become a quiet back door. The [organization guardrails](#z7-org-guardrails) allow it as the only write path besides the deploy role.
