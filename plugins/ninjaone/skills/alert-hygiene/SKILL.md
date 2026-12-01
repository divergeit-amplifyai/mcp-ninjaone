---
name: alert-hygiene
description: Review NinjaOne alerts for noise and staleness - old alerts nobody handled, conditions that fire over and over, alerts on offline or retired devices - and reset alerts only with the user's go-ahead. Use when the user asks to clean up alerts, why there are so many alerts, which alerts are noise, or to clear or reset alerts.
---

# Alert hygiene

Goal: separate real alerts from noise, and recommend fixes at the source. Resetting is a last step, never a default.

## Steps

1. Scope it. One client: resolve with `ninjaone_find_organization` and use `df: "org = <id>"`. Whole estate: no df.
2. List active alerts with `ninjaone_list_alerts` (follow `next_cursor`). Where views render, `ninjaone_view_alerts` shows the same rows with severity counts.
3. Group them:
   - By `sourceType` and message: the same condition on many devices points to a threshold or policy problem, not many broken devices.
   - By device: one device with many alerts needs `device-investigation`.
   - By age, from `createTime` (epoch seconds): alerts open for more than 7 days are stale.
4. Check the devices behind stale alerts with `ninjaone_list_devices` and `df: "id in (<ids>)"`. Alerts on devices offline for weeks usually mean the device is gone. That is a retire decision for the user, not an alert reset.
5. For a noisy condition, check its history: `ninjaone_list_activities` with `type: "CONDITION"` and `df`, or `series_uid` from the alert, to see how often it fires and resets.
6. Policy context, if the `policies` toolset is on: `ninjaone_list_policies` and `ninjaone_list_policy_custom_field_conditions` or `ninjaone_list_policy_windows_event_conditions`.

## Output

- Totals by severity and by source type.
- Noise: conditions firing on many devices, with a suggested fix (threshold, policy, maintenance window).
- Stale: alerts open past 7 days, and alerts on long-offline devices.
- Real: alerts that need a technician, worst first.

## Resetting

- `ninjaone_reset_alert` (write) clears one alert by `uid`. If the condition is still true, it fires again, so fix the cause first.
- `ninjaone_reset_alert_with_activity` also records data on the activity, for example a ticket number.
- Both need `NINJAONE_MODE=write` and `confirm: true`, and both refuse under `NINJAONE_ALLOWED_ORG_IDS` because an alert uid carries no organization to check.
- List the exact alerts (uid, device, message) and get an explicit go-ahead before any reset. Reset only those. Never reset everything in bulk on your own judgment.
- For planned work, suggest `ninjaone_set_device_maintenance` (suppresses alerts for a window) instead of repeated resets.
