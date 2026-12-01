# NinjaOne platform notes

How the NinjaOne platform behaves around the API: the rules from NinjaOne's own
help articles that change what an agent should do or expect. Summarized in our
own words; each section links its source. For API mechanics (auth, ids, paging,
errors) read `ninjaone://docs/api-tips`. For device filters read
`ninjaone://docs/device-filters`.

These notes describe the product, not this server. Where a feature has no API,
say so and point the user to the console path instead of guessing.

## API client apps and scopes

- Only a system administrator can create API client apps, under
  Administration > Apps > API > Client app IDs.
- Scopes: `monitoring` is read-only (monitoring data and organization
  structure); `management` changes devices and organizations and runs scripts;
  `control` is remote access. This server asks for `monitoring` unless
  `NINJAONE_SCOPES` says otherwise.
- The app's platform choice decides which grant types are offered. This server
  uses client credentials (machine to machine). NinjaOne's own article lists
  authorization code and client credentials as the allowed grants, and in one
  sentence says only authorization code and implicit are supported; trust what
  the client app screen offers.
- Source: https://www.ninjaone.com/docs/integrations/how-to-set-up-api-oauth-token/

## Scripts and the automation library

Applies to `ninjaone_run_device_script`, `ninjaone_list_scripts` and
`ninjaone_get_device_scripting_options`.

- Custom scripts must not reboot the device. Use the native reboot
  (`ninjaone_reboot_device`) so the agent handles it.
- Parameters are strings only, and cannot contain any of `& | ; $ > < ` !`.
  Check parameters before you send them; NinjaOne rejects the run otherwise.
- Script languages: PowerShell, Batch, ShellScript, JavaScript and VBScript.
  Run As is System, the current user, or a credential from the credential
  store. A script's default Run As can be something other than System.
- Architecture "All" runs as the device's native bitness.
- On Windows the script file sits in `C:\ProgramData\NinjaRMMAgent\scripting`
  only while it runs.
- NinjaOne does not convert line endings. A script written on one OS may fail
  on another until it is converted.
- Native scripts cannot be edited or deleted, only copied. Installer
  automations are malware scanned ("Under Review") before they appear.
- Installer limits: one installer up to 1 GB, up to five helper files of
  100 MB each. MSI installers run with `/quiet /qn /norestart` and a log.
- Source: https://www.ninjaone.com/docs/administration/script-library/

## Systray

- The systray is configured in the console (Administration > General >
  Systray) and assigned per organization. There is no Public API for it.
- Automations started by an end user from the systray run as System and log
  the device activity "Start Requested by Device End User". Filter
  `ninjaone_list_device_activities` for it to see what users ran.
- The help request form can create a NinjaOne ticket or a PSA ticket. In a PSA
  the form arrives as a note on the ticket; it does not fill PSA fields.
- Do not run systray automations as the logged-in user on Remote Desktop
  servers: they run in the first session, not the user's.
- Source: https://www.ninjaone.com/docs/administration/ (SysTray Setup)

## Custom fields and the agent CLI

Applies to the `*_custom_fields` tools.

- Values inherit: device, then the end user assigned to it, then location,
  then organization. A device with no value of its own shows the nearest one.
  When a device "has" a value you did not set on it, check the levels above.
- On the device, `ninjarmm-cli` reads and writes fields from scripts (run as
  System). Write is supported for text, multi-line, number, decimal, date and
  time, checkbox, drop-down, multi-select, email, phone, IP, URL, WYSIWYG and
  secure. Attachment and the device, organization and location pickers are
  read only from the CLI.
- Secure fields: this server never requests their values. In Documentation
  they are write-only from the CLI.
- Only devices assigned as documentation delegates can update Documentation
  fields from scripts.
- A field set to `__otherfield__` copies another field's value.
- Sources: https://www.ninjaone.com/docs/custom-fields/ and
  https://www.ninjaone.com/docs/ninjaone-documentation/documentation-automation-cli-api-integration/

## Device lifecycle (ITAM)

Applies to `ninjaone_create_staged_device`, `ninjaone_create_unmanaged_device`,
`ninjaone_retire_device`, `ninjaone_retire_unmanaged_device(s)` and
`ninjaone_delete_unmanaged_device`.

- States: staged (placeholder for matching, never monitored), unmanaged
  (tracked, no agent), managed (agent, MDM, NMS or VM monitor), decommissioned
  (data kept, not monitored, hidden from default views).
- When an agent installs, NinjaOne matches it to a staged or unmanaged record
  by serial number, organization and device name, and converts it to managed.
  Create the record in the right organization first if you want the match.
- Decommissioning a managed device uninstalls the agent and stops automations.
  It is destructive here (`ninjaone_retire_device`). For an NMS device, remove
  its delegate first. Deleting an unmanaged device whose agent was matched
  uninstalls that agent.
- Technicians need System: Device Administration, and Devices: Decommission
  Devices to decommission.
- Staged and decommissioned devices are left out of billing role selection by
  default.
- Source: https://www.ninjaone.com/docs/information-technology-asset-management-itam/

## Documentation, knowledge base and checklists

- Knowledge base items must be archived before they can be deleted. Archiving
  also turns off sharing. Prefer `ninjaone_archive_kb_articles`; delete only on
  an explicit request.
- Full-text search covers documents written in NinjaOne. Uploaded files
  (Word, PDF) are matched by file name only.
- Documents created from a template cannot be updated by a template CSV
  import; the CSV import only creates. Templates are managed in
  Administration > Apps > Installed > Documentation.
- KB activity (created, viewed, updated, moved, public link created) shows in
  the system or organization activity feed under Documentation.
- Knowledge base article upload is multipart and only reachable through
  `ninjaone_api_write`.
- Sources: https://www.ninjaone.com/docs/ninjaone-documentation/apps-services-documentation-guide/ and
  https://www.ninjaone.com/docs/ninjaone-documentation/documentation-csv-import-migration-tool/

## Integrations

None of these are configured through the Public API. Point the user to
Administration > Apps > Installed.

- **Antivirus:** NinjaOne integrates Bitdefender, CrowdStrike, SentinelOne,
  Webroot and Malwarebytes. Their status and threats come through
  `ninjaone_report_antivirus_status` and `ninjaone_report_antivirus_threats`.
  A device with no supported AV shows no rows, which is not the same as clean.
- **IT Glue:** IT Glue pulls from NinjaOne. Organizations sync first, then
  devices as configurations. Missing configurations usually mean the
  organization is not mapped yet.
- **ConnectWise PSA:** needs an API member with a dedicated, narrow security
  role (companies, configurations, contacts, agreements, tickets, and a few
  table setup items).
- **Microsoft Intune:** discovery jobs import devices from Entra ID groups and
  can deploy the agent. New devices need a manual incremental or differential
  sync after the first run. Signing in needs an Application Administrator.
- **Vulnerability imports (CrowdStrike Spotlight and generic CSV):** a scan
  group holds the column mapping. The CSV needs one device id column and one
  CVE column, one row per device and CVE, up to 200 MB. Reimports must use the
  same headers. List groups with `ninjaone_list_scan_groups`; uploads are
  multipart and only reachable through `ninjaone_api_write`.
- Sources: https://www.ninjaone.com/docs/integrations/

## NinjaOne SaaS Backup

- SaaS backup for Microsoft 365, Google Workspace and others runs in its own
  partner portal with its own help center. It is not part of the Public API v2
  spec, so this server cannot read it. The backup tools here
  (`ninjaone_list_backup_jobs`, `ninjaone_report_backup_usage`) cover
  NinjaOne endpoint backup only.
- Source: https://help.dropsuite.com/hc/en-us
