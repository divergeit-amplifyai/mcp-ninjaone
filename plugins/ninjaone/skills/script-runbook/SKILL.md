---
name: script-runbook
description: Run a NinjaOne script, built-in action, reboot, service control or patch install safely - pick valid options, check the gates, state the blast radius, get a go-ahead, run once, then confirm the outcome from activities. Use whenever the user asks to run a script, reboot a device, restart a service, apply patches or take any remote action.
---

# Script and action runbook

Actions are destructive tier: they cannot be undone through the API and are never retried. Follow every step.

## 1. Check the gates

Call `ninjaone_status_gate`. Actions need:

- `NINJAONE_MODE=write` and `NINJAONE_ALLOW_DESTRUCTIVE=true`;
- the tool not excluded by `NINJAONE_WRITE_ALLOWLIST`;
- the `control` scope (`ninjaone_status_server` shows `scope_coverage`);
- on a remote deployment, a caller role mapped to the destructive tier.

If a gate is shut, tell the user which setting the operator must change and stop. Do not look for another tool that does the same thing, and do not use `ninjaone_api_write` to get around it.

## 2. Pick a valid action

- Resolve the device (`ninjaone_search_devices`) and confirm it is online with `ninjaone_get_device`. An offline device queues or fails the action.
- Scripts and built-in actions: call `ninjaone_get_device_scripting_options` for the ids, uids and parameters valid on this device. Never invent an id. The body is `{"type": "SCRIPT", "id": <id>, "parameters": "...", "runAs": "..."}`, or `{"type": "ACTION", "uid": "<uid>"}` for a built-in action.
- Script library details: `ninjaone_list_scripts` (needs the `policies` toolset).
- Parameters are a single string, and NinjaOne refuses any of `& | ; $ > < ` !` in them. Check before you send; if the user's value needs one, the script must take it another way (a custom field, for example).
- Never run a custom script that reboots. Use `ninjaone_reboot_device`, which the agent handles properly.
- Match the script to the device OS. NinjaOne does not convert line endings, so a script written for another OS may fail.
- Services: find the exact service with `ninjaone_list_device_services`, then `ninjaone_run_windows_service_control`.
- Reboot: `ninjaone_reboot_device` with `mode` `NORMAL` (users may save work) or `FORCED`.
- Patches: `ninjaone_apply_os_patches` or `ninjaone_apply_software_patches` install approved patches now; an OS install may reboot by policy.

## 3. State it and get a go-ahead

Tell the user, in one short block: the device and client, the exact action and parameters, what it will affect (users logged on: `ninjaone_get_device_last_user`), reboot risk, and that it cannot be undone. Wait for an explicit yes. One device at a time unless the user approves a list by name.

Where a setting can be read first, read it and keep it as the "before": `ninjaone_list_device_services` before service changes, `ninjaone_list_device_policy_overrides` before `ninjaone_reset_device_policy_overrides`.

## 4. Run once

- Note the time.
- Call the tool with `confirm: true`. It is never retried, not even on a rate limit.
- If the call errors or times out, do not run it again. A 5xx or timeout may still have applied. Go to step 5.

## 5. Confirm the outcome

- `ninjaone_list_device_jobs` shows work still running.
- `ninjaone_list_device_activities` with `start_time` (ISO-8601) set to the noted time and `fields: ["id","activityTime","activityType","statusCode","status","activityResult","subject","message"]`.
- `activityResult` `SUCCESS` or `FAILURE` is the answer. `statusCode` `QUEUED`, `STARTED` or `IN_PROCESS` means wait and read again.
- For a service, read `ninjaone_list_device_services` again and compare with the before. For patches, read `ninjaone_list_device_os_patches` again.

## Output

What ran, on which device, when, the result from activities (with the activity id), and the before and after where there is one. If the result is not known yet, say so and say how to check.
