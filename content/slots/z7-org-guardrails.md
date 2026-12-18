Controls inside one account can be changed by anyone with enough access in that account. An organization-level deny holds even then.

FACTORY's [organization policy](https://github.com/PaulDuvall/factory/blob/80df81396252cb65f92acc922827a9aea63b5a96/infra/org/main.tf) denies production writes by any principal except the deploy role and break-glass. A stolen credential for any other role cannot write to production.
