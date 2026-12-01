---
name: device-investigation
description: Investigate one NinjaOne device end to end - profile, last contact, recent activities, alerts, installed software, disks and volumes, patches and services. Use when the user names a machine, a user's computer, an IP or a MAC and asks what is wrong with it, why it is slow or offline, or wants its full picture.
---

# Device investigation

Goal: everything that matters about one device, the likely problem, and the next step. Read only.

## Steps

1. Find the device. If you have a numeric id, use it. Otherwise call `ninjaone_search_devices` with the name, user, IP or MAC. If more than one device matches, show them (name, organization, class, last contact) and ask which one.
2. Call `ninjaone_get_device_profile` with `device_id`. It returns the device record, last logged-on user, volumes, disks, processors, network interfaces, active alerts and OS and software patch counts. A failed part is reported on its own; say which parts failed.
3. Read the basics from the record: `offline`, `lastContact` (epoch seconds, convert it), `nodeClass`, OS, organization and location. A device offline for more than 24 hours is likely down, not asleep.
4. Recent history: `ninjaone_list_device_activities` with `limit: 20` and `fields: ["id","activityTime","activityType","statusCode","status","activityResult","subject","message"]`. Look for failed scripts, patch failures, reboots and condition triggers.
5. Then only what the symptom calls for:
   - Disk space: `ninjaone_list_device_volumes` (add `include: "bl"` for BitLocker status) and `ninjaone_list_device_disks`.
   - Software: `ninjaone_get_device_profile` with `include_software: true`, or `ninjaone_list_device_software`.
   - Patches: `ninjaone_list_device_os_patches` and `ninjaone_list_device_software_patches`, and the install history tools.
   - Services: `ninjaone_list_device_services` with `state: "STOPPED"`.
   - Running work: `ninjaone_list_device_jobs`.
   - Local policy changes: `ninjaone_list_device_policy_overrides`.
   - Custom fields: `ninjaone_get_device_custom_fields` (secure values are never returned).
6. For a link a technician can open, `ninjaone_get_device_link` (needs a console login).

Where views render, `ninjaone_view_device` shows the same data as a page.

## Output

- One line: device, client, online or offline, last contact.
- Findings, worst first, each with its evidence (alert, activity, volume, patch).
- The likely cause, stated as likely, not certain.
- Next steps. Mark any that need write or destructive access, such as a patch scan, a script or a reboot.

Change nothing. For any action, use the `script-runbook` skill and get the user's go-ahead.
