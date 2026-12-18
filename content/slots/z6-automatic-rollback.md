A rollback on a threshold needs no person in the loop. [DPRA's production stage](https://github.com/aws-samples/aws-deployment-pipeline-reference-architecture/blob/eade93a043c39302d2fbb17b9a36acc0045fc761/docs/application-pipeline/index.md#prod) rolls back automatically when alarms fire.

The [receipt post](https://www.paulmduvall.com/no-receipt-no-deploy/#6-sign-once-deploy-continuously) treats a defect in production as an andon pull. Rollback stops the harm. Finding the check that missed the defect fixes the source.
