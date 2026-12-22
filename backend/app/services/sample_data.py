from __future__ import annotations

SAMPLE_TRANSCRIPTS = [
    {
        "id": "q4-product-launch",
        "title": "Q4 Product Launch Readiness Review",
        "meeting_date": "2026-12-22",
        "description": "Cross-functional launch meeting with explicit decisions, tentative interpretations, named owners, missing owners/deadlines, and open questions.",
        "transcript": """[00:00:15] Priya Nair: Good morning everyone. Let's align on the Q4 product launch readiness and lock down our remaining tasks.
[00:00:42] David Kim: On engineering readiness, core APIs are stable. However, we still have concerns about webhook retry latency under peak traffic.
[00:01:18] Priya Nair: We decided to freeze new feature development effective immediately and focus strictly on stability and launch blockers.
[00:01:55] Sarah Chen: Sounds like we'll probably keep the beta waitlist open through January, though we haven't formally voted on that yet.
[00:02:20] David Kim: I will run the load test benchmark on the webhook queue by 2026-12-24 and share the latency report. This is urgent and a top priority blocker.
[00:03:05] Maya Patel: Maya will finalize the onboarding email templates and publish the release announcement draft by Friday.
[00:03:40] Priya Nair: Great. Someone needs to update the pricing FAQ page with the enterprise tier details before launch.
[00:04:10] Sarah Chen: I will prepare the customer support escalation playbook by next Monday.
[00:04:45] David Kim: What should our fallback rollback SLA be if regional checkout fails during the first hour?
[00:05:12] Priya Nair: Good question, we don't have a clear answer yet. Let's revisit that in the next meeting once DevOps shares uptime numbers.
[00:05:45] Maya Patel: We agreed to launch the public release on 2026-12-29 at 10 AM UTC pending final QA sign-off.
[00:06:15] Sarah Chen: Alex, can you review the SOC 2 compliance checklist?
[00:06:40] Priya Nair: I will schedule the final go/no-go checkpoint with leadership tomorrow.
[00:07:05] David Kim: One last risk: we disagree slightly on whether to auto-migrate legacy workspace settings immediately or offer an opt-in banner first. Still pending approval.""",
        "ground_truth": {
            "decisions": [
                "We decided to freeze new feature development effective immediately and focus strictly on stability and launch blockers.",
                "We agreed to launch the public release on 2026-12-29 at 10 AM UTC pending final QA sign-off.",
            ],
            "action_items": [
                {
                    "description": "Run the load test benchmark on the webhook queue and share the latency report",
                    "owner": "David Kim",
                    "deadline": "2026-12-24",
                },
                {
                    "description": "Finalize the onboarding email templates and publish the release announcement draft",
                    "owner": "Maya Patel",
                    "deadline": "2026-12-25",
                },
                {
                    "description": "Update the pricing FAQ page with the enterprise tier details",
                    "owner": "Owner not specified",
                    "deadline": "Deadline not specified",
                },
                {
                    "description": "Prepare the customer support escalation playbook",
                    "owner": "Sarah Chen",
                    "deadline": "2026-12-28",
                },
                {
                    "description": "Schedule the final go/no-go checkpoint with leadership",
                    "owner": "Priya Nair",
                    "deadline": "2026-12-23",
                },
            ],
        },
    },
    {
        "id": "sprint-planning-24",
        "title": "Sprint 24 Engineering Planning",
        "meeting_date": "2026-12-22",
        "description": "Backend and frontend sprint planning with speaker labels, timestamps, missing deadlines, and architecture trade-offs.",
        "transcript": """[00:00:10] Elena Rostova: Welcome to Sprint 24 planning. Let's review our database migration and authentication upgrades.
[00:00:48] Marcus Lee: We agreed to migrate session tokens to short-lived signed JWTs with refresh rotation starting this sprint.
[00:01:25] Elena Rostova: I will refactor the FastAPI authentication middleware and add unit tests by 2026-12-26.
[00:02:02] Jordan Brooks: Jordan will design the dark mode color tokens for the analytics dashboard.
[00:02:40] Marcus Lee: I'll benchmark PostgreSQL connection pooling performance by tomorrow as a high priority task.
[00:03:15] Elena Rostova: Looks like we might drop the legacy CSV v1 importer in January if nobody uses it.
[00:03:50] Jordan Brooks: Should we support SSO with SAML 2.0 in Sprint 24 or defer it to Q1?
[00:04:18] Marcus Lee: Depends on enterprise sales feedback — still open and we haven't decided yet.
[00:04:55] Elena Rostova: Someone needs to audit our CORS configuration before deploying to staging.
[00:05:30] Marcus Lee: We decided to keep nightly automated backups enabled on Supabase PostgreSQL with 30-day retention.""",
        "ground_truth": {
            "decisions": [
                "We agreed to migrate session tokens to short-lived signed JWTs with refresh rotation starting this sprint.",
                "We decided to keep nightly automated backups enabled on Supabase PostgreSQL with 30-day retention.",
            ],
            "action_items": [
                {
                    "description": "Refactor the FastAPI authentication middleware and add unit tests",
                    "owner": "Elena Rostova",
                    "deadline": "2026-12-26",
                },
                {
                    "description": "Design the dark mode color tokens for the analytics dashboard",
                    "owner": "Jordan Brooks",
                    "deadline": "Deadline not specified",
                },
                {
                    "description": "Benchmark PostgreSQL connection pooling performance",
                    "owner": "Marcus Lee",
                    "deadline": "2026-12-23",
                },
                {
                    "description": "Audit our CORS configuration before deploying to staging",
                    "owner": "Owner not specified",
                    "deadline": "Deadline not specified",
                },
            ],
        },
    },
    {
        "id": "client-discovery-acme",
        "title": "Acme Corp Enterprise Discovery Call",
        "meeting_date": "2026-12-21",
        "description": "Client requirements sync featuring explicit commitments, pending legal review, and open scope questions.",
        "transcript": """[00:00:12] Hannah Brooks: Thanks for joining today. We want to confirm timeline, security requirements, and onboarding milestones for Acme Corp.
[00:00:58] Rohan Verma: On our side, we decided to start with a 50-seat pilot group before rolling out company-wide.
[00:01:36] Hannah Brooks: I will send the updated MSA and DPA security addendum to your legal team by 2026-12-23.
[00:02:14] Rohan Verma: Rohan will share the active user CSV export for SSO provisioning by next Tuesday.
[00:02:50] Claire Dubois: I will prepare the custom analytics onboarding deck before end of week.
[00:03:25] Hannah Brooks: We tentatively might include automated Slack digests in the pilot tier.
[00:04:05] Rohan Verma: Can your platform enforce EU data residency exclusively during the pilot?
[00:04:32] Claire Dubois: I'm not sure about EU-only pinning on our current staging cluster — let's check with infrastructure and follow up.
[00:05:10] Hannah Brooks: We need to verify webhook rate limits for Acme's ERP integration.""",
        "ground_truth": {
            "decisions": [
                "We decided to start with a 50-seat pilot group before rolling out company-wide.",
            ],
            "action_items": [
                {
                    "description": "Send the updated MSA and DPA security addendum to your legal team",
                    "owner": "Hannah Brooks",
                    "deadline": "2026-12-23",
                },
                {
                    "description": "Share the active user CSV export for SSO provisioning",
                    "owner": "Rohan Verma",
                    "deadline": "2026-12-29",
                },
                {
                    "description": "Prepare the custom analytics onboarding deck",
                    "owner": "Claire Dubois",
                    "deadline": "2026-12-25",
                },
                {
                    "description": "Verify webhook rate limits for Acme's ERP integration",
                    "owner": "Owner not specified",
                    "deadline": "Deadline not specified",
                },
            ],
        },
    },
]
