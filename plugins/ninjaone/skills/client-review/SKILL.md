---
name: client-review
description: Monthly per-client NinjaOne review for one organization - fleet size and mix, offline and unhealthy devices, OS patch compliance, antivirus status and threats, backup jobs, disk space and ticket volume, with month-over-month notes where data allows. Use when the user asks for a client report, a monthly or quarterly review, a QBR pack, or "how is <client> doing".
---

# Client review

Goal: a factual monthly report for one client that a technician can hand to an account manager. Read only.

## Steps

1. Resolve the client with `ninjaone_find_organization`. If more than one matches, ask. Use `org = <id>` in every `df` below. Get the name and locations from `ninjaone_get_organization`.
2. Fleet: `ninjaone_report_fleet_health` with `org` gives device count, offline count, health buckets, pending and failed OS patches, active alerts and AV threats in one call. For the device mix, `ninjaone_list_devices` with `df: "org = <id>"` and `fields: ["id","systemName","nodeClass","offline","lastContact"]`, paging to the end; count by `nodeClass`.
3. Offline and unhealthy: `ninjaone_list_devices` with `df: "org = <id> AND offline"`; `ninjaone_report_device_health` with `health: "UNHEALTHY"` and `"NEEDS_ATTENTION"`.
4. Patch compliance:
   - `ninjaone_report_os_patches` with `status: "FAILED"`, then `"PENDING"`, then `severity: "CRITICAL"`.
   - `ninjaone_report_os_patch_installs` with `installed_after` set to the first day of the month, for what was installed.
   - `ninjaone_report_software_patches` for third-party apps.
   - Compliance: the share of devices with no failed and no pending critical OS patches. Say how you counted it.
5. Antivirus: `ninjaone_report_antivirus_status` (devices with protection off or out of date) and `ninjaone_report_antivirus_threats`. These cover the integrated products (Bitdefender, CrowdStrike, SentinelOne, Webroot, Malwarebytes). Compare the status row count with the device count: a device with no row has no supported AV reporting, which is not the same as clean.
6. Backups, where the account has NinjaOne Backup: `ninjaone_list_backup_jobs` with `df: "org = <id>"` and `sf: "status = FAILED"`, then without `sf` for totals. `ninjaone_get_org_backup_usage` (backup toolset) for storage. A 404 means backup is not enabled; say "not covered", not "no failures".
7. Disk space: `ninjaone_report_volumes` with the same `df`; flag volumes under 10 percent free.
8. Tickets, if ticketing is enabled: `ninjaone_list_ticket_boards`, then `ninjaone_list_board_tickets` for the relevant board and keep rows whose `clientId` is this organization. Count opened and closed this month by `createTime`, and list anything still open past 14 days.
9. Hardware age, optional: `ninjaone_report_computer_systems` and `ninjaone_report_operating_systems` for models, serials and unsupported OS versions.

Follow `next_cursor` on every report until `has_more` is false. If a report is capped or a section fails, say so in the report.

## Output

- Header: client, period, date generated, device count.
- Summary: three to five lines, worst first.
- Sections: Fleet, Patching, Antivirus, Backup, Storage, Tickets. Each with numbers and the devices behind any problem.
- Recommendations, each tied to a finding.
- "Not covered" for anything the account does not have or that failed to read.

Use only this client's data. Do not compare with or name other clients.
