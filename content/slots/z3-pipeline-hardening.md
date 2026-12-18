The pipeline holds the keys, so its own definition needs checks. The receipt post's [Clinejection account](https://www.paulmduvall.com/no-receipt-no-deploy/#skipping-the-pipeline) shows a triage workflow sharing a cache with release workflows.

Bad files in that cache led to stolen publish tokens. Pinning actions by SHA and keeping caches away from deploy jobs closes those routes.
