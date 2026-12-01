---
name: device-lifecycle
description: Track a NinjaOne device from purchase to retirement - stage or add unmanaged devices so the agent matches them on install, find devices that should be retired, and decommission safely. Use when the user asks to add hardware before it is deployed, track assets without an agent, retire, decommission or offboard a device, or clean up old devices.
---

# Device lifecycle

Read `ninjaone://docs/platform-notes` (Device lifecycle) first. States: staged, unmanaged, managed, decommissioned.

## Add a device before it has an agent

1. Resolve the client (`ninjaone_find_organization`) and location (`ninjaone_list_locations`). The record must sit in the same organization the agent will install into, or it will not match.
2. Staged (a placeholder that only exists to be matched): `ninjaone_create_staged_device`. Tracked asset without an agent: `ninjaone_create_unmanaged_device`. Include the serial number and device name; NinjaOne matches on serial, organization and name.
3. Say what was created and that it converts to managed when the agent installs.

## Find retirement candidates

- `ninjaone_list_devices` with `df: "org = <id> AND offline"` and `fields: ["id","systemName","nodeClass","lastContact"]`. Offline for more than 30 days is a candidate, not a verdict.
- Check `ninjaone_get_device_profile` for the last user and open alerts, and ask the user before treating any device as retired.

## Decommission

Destructive: it uninstalls the agent and stops monitoring and automations. Needs `NINJAONE_ALLOW_DESTRUCTIVE=true`.

1. One device at a time. Show name, client, last contact and last user, and get an explicit go-ahead.
2. NMS devices: the delegate must be removed first; say so and stop if it is not.
3. Managed: `ninjaone_retire_device` with `confirm: true`. Unmanaged: `ninjaone_retire_unmanaged_device`. Keep the returned record: it is the only copy of what the device looked like.
4. Confirm with `ninjaone_get_device` and `ninjaone_list_device_activities`.

Prefer decommission over delete. `ninjaone_delete_unmanaged_device` removes the record, and if an agent was matched to it, uninstalls that agent too.

## Output

A table: Device, Client, State before, Action, Result. Then anything skipped and why.
