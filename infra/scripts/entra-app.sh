#!/usr/bin/env bash
# Creates the Microsoft Entra app registration that protects /mcp, and saves
# its client id in the current azd environment when there is one.
#
#   - Single tenant, no client secret: the server only validates tokens.
#   - Application ID URI api://<client-id>, delegated scope mcp.access.
#   - v2 access tokens (the server accepts v2 issuers only).
#   - App roles NinjaOne.Read, NinjaOne.Write and NinjaOne.Destructive for
#     per-caller RBAC (MCP_RBAC_*_ROLE). Assign them to users, groups or apps
#     under Enterprise applications > Users and groups.
#   - Visual Studio Code pre-authorized, so its users can sign in without an
#     admin consent prompt. Add other clients the same way (docs/deploy-azure.md).
#
# Usage: infra/scripts/entra-app.sh ["<display name>"]   (default: NinjaOne MCP)
# Needs: az login with rights to create app registrations. azd is optional.
set -euo pipefail

NAME="${1:-NinjaOne MCP}"
VSCODE_CLIENT_ID="aebc6443-996d-45c2-90f0-388ff96faa56"
uuid() { uuidgen | tr '[:upper:]' '[:lower:]'; }
SCOPE_ID="$(uuid)"

echo "Creating app registration \"$NAME\"..."
APP_ID="$(az ad app create --display-name "$NAME" --sign-in-audience AzureADMyOrg --query appId -o tsv)"
OBJECT_ID="$(az ad app show --id "$APP_ID" --query id -o tsv)"

az ad app update --id "$APP_ID" --identifier-uris "api://$APP_ID"

# Expose the delegated scope and request v2 tokens.
az rest --method PATCH --uri "https://graph.microsoft.com/v1.0/applications/$OBJECT_ID" \
  --headers 'Content-Type=application/json' \
  --body "{
    \"api\": {
      \"requestedAccessTokenVersion\": 2,
      \"oauth2PermissionScopes\": [{
        \"id\": \"$SCOPE_ID\",
        \"value\": \"mcp.access\",
        \"type\": \"User\",
        \"isEnabled\": true,
        \"adminConsentDisplayName\": \"Use $NAME\",
        \"adminConsentDescription\": \"Allows the app to call $NAME as the signed-in user.\",
        \"userConsentDisplayName\": \"Use $NAME\",
        \"userConsentDescription\": \"Allows the app to call $NAME for you.\"
      }]
    }
  }"

# App roles for RBAC. A caller gets the highest tier whose role it holds; the
# deployment's NINJAONE_MODE and NINJAONE_ALLOW_DESTRUCTIVE still cap it.
role() {
  printf '{"id":"%s","value":"%s","displayName":"%s","description":"%s","allowedMemberTypes":["User","Application"],"isEnabled":true}' \
    "$(uuid)" "$1" "$2" "$3"
}
az rest --method PATCH --uri "https://graph.microsoft.com/v1.0/applications/$OBJECT_ID" \
  --headers 'Content-Type=application/json' \
  --body "{\"appRoles\": [
    $(role NinjaOne.Read 'NinjaOne read' 'Use read-only NinjaOne tools.'),
    $(role NinjaOne.Write 'NinjaOne write' 'Use NinjaOne read and write tools.'),
    $(role NinjaOne.Destructive 'NinjaOne destructive' 'Use every NinjaOne tool, including reboots, scripts and deletes.')
  ]}"

# Pre-authorize VS Code for that scope (a second PATCH: the scope must exist first).
az rest --method PATCH --uri "https://graph.microsoft.com/v1.0/applications/$OBJECT_ID" \
  --headers 'Content-Type=application/json' \
  --body "{\"api\": {\"preAuthorizedApplications\": [{\"appId\": \"$VSCODE_CLIENT_ID\", \"delegatedPermissionIds\": [\"$SCOPE_ID\"]}]}}"

# A service principal lets you require assignment (Enterprise applications > Properties).
az ad sp create --id "$APP_ID" >/dev/null

if command -v azd >/dev/null 2>&1 && azd env get-values >/dev/null 2>&1; then
  azd env set MCP_HTTP_AUTH entra
  azd env set MCP_ENTRA_CLIENT_ID "$APP_ID"
  azd env set MCP_RBAC_READ_ROLE NinjaOne.Read
  azd env set MCP_RBAC_WRITE_ROLE NinjaOne.Write
  azd env set MCP_RBAC_DESTRUCTIVE_ROLE NinjaOne.Destructive
  echo "Saved MCP_HTTP_AUTH, MCP_ENTRA_CLIENT_ID and the MCP_RBAC_* roles in the azd environment."
  echo "Callers now need one of the three app roles. Assign them before you connect."
else
  echo "No azd environment. Set MCP_HTTP_AUTH=entra, MCP_ENTRA_CLIENT_ID=$APP_ID and MCP_ENTRA_TENANT_ID yourself,"
  echo "and MCP_RBAC_READ_ROLE=NinjaOne.Read, MCP_RBAC_WRITE_ROLE=NinjaOne.Write, MCP_RBAC_DESTRUCTIVE_ROLE=NinjaOne.Destructive for RBAC."
fi

echo
echo "Client id: $APP_ID"
echo "Scope:     api://$APP_ID/mcp.access"
echo "Optional, limit sign-in to assigned users and groups:"
echo "  az ad sp update --id $APP_ID --set appRoleAssignmentRequired=true"
