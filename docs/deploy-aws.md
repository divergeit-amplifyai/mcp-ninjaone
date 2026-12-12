# Deploy to AWS (ECS Fargate)

Manual steps for running the server as a shared remote endpoint on AWS. This
is not a supported lane in [LANES.md](../LANES.md): there is no AWS config,
workflow or `check:remote` coverage in this repository. It reuses the lane (d)
container image unchanged, so every refusal in LANES.md section 4 applies
exactly as on Azure.

```text
 MCP client
   |  HTTPS  POST /mcp   Authorization: Bearer <token>
   v
 Application Load Balancer (HTTPS listener, ACM certificate, port 80 redirect)
   v
 ECS Fargate task (the Dockerfile image, port 8080, non-root, distroless)
   v
 NinjaOne Public API v2 (the deployment's API client)

 Secrets Manager -- NinjaOne client id and secret, bearer token --> injected by the task execution role
 CloudWatch Logs <-- one JSON line per request (no tokens, no arguments)
```

## Inbound auth

Use `bearer` (shared token, 32+ characters) or `entra` (Microsoft Entra ID
tokens, validated in the server, set up with `infra/scripts/entra-app.sh` as in
[deploy-azure.md](deploy-azure.md)). `none` is refused off loopback. Do not use
ALB authentication actions for `/mcp`: the MCP authorization spec needs a
`WWW-Authenticate` challenge from the server, not a redirect to a login page.

## Prerequisites

- `aws` CLI v2 signed in to the target account, and Docker with `buildx`.
- A VPC with two public subnets (ALB) and two private subnets with NAT or
  egress to `*.ninjarmm.com` (tasks).
- A domain name and an ACM certificate for it in the same region.
- A NinjaOne API client (Administration > Apps > API, client credentials).

## Steps

Placeholders: `<region>`, `<account-id>`, `<domain>`. Run from the repo root.

### 1. Image in ECR

```bash
aws ecr create-repository --repository-name ninja-one-mcp \
  --image-scanning-configuration scanOnPush=true --region <region>
aws ecr get-login-password --region <region> \
  | docker login --username AWS --password-stdin <account-id>.dkr.ecr.<region>.amazonaws.com
docker buildx build --platform linux/amd64 \
  -t <account-id>.dkr.ecr.<region>.amazonaws.com/ninja-one-mcp:$(node -p "require('./package.json').version") --push .
```

### 2. Secrets

Values are typed at the prompt, never on the command line or in a file in the repo.

```bash
for name in ninjaone-client-id ninjaone-client-secret mcp-bearer-token; do
  read -rs -p "$name: " v; echo
  aws secretsmanager create-secret --name "ninja-one-mcp/$name" --secret-string "$v" --region <region>
done
```

Generate the bearer token with `openssl rand -base64 48`. Skip it in `entra` mode.

### 3. Roles and logs

- Task execution role: `AmazonECSTaskExecutionRolePolicy`, plus
  `secretsmanager:GetSecretValue` on `arn:aws:secretsmanager:<region>:<account-id>:secret:ninja-one-mcp/*` only.
- Task role: none needed. The server calls no AWS API.
- `aws logs create-log-group --log-group-name /ecs/ninja-one-mcp` and set retention (30 days).

### 4. Task definition

Fargate, `linux/amd64`, 0.5 vCPU, 1 GiB, `awsvpc`, container port 8080.

| Setting | Value |
|---|---|
| `environment` | `MCP_HTTP_AUTH=bearer` (or `entra`), `MCP_PUBLIC_URL=https://<domain>`, `NINJAONE_REGION=us`, `NINJAONE_SCOPES=monitoring`, `NINJAONE_MODE=read`, `NINJAONE_ALLOW_DESTRUCTIVE=false`, optional `NINJAONE_ALLOWED_ORG_IDS`, `NINJAONE_TOOLSETS`, `MCP_ALLOWED_ORIGINS` |
| `secrets` | `NINJAONE_CLIENT_ID`, `NINJAONE_CLIENT_SECRET`, `MCP_BEARER_TOKEN` from the Secrets Manager ARNs |
| `entra` mode adds | `MCP_ENTRA_TENANT_ID`, `MCP_ENTRA_CLIENT_ID`, optional `MCP_RBAC_*_ROLE` (see deploy-azure.md, Per-caller RBAC) |
| `readonlyRootFilesystem` | `true` |
| `logConfiguration` | `awslogs`, group `/ecs/ninja-one-mcp` |

The image is distroless with no shell, so use the ALB target group health check
on `/healthz` rather than a container `healthCheck` command.

### 5. Load balancer and service

- Target group: type `ip`, HTTP 8080, health check path `/healthz`, matcher `200`.
- ALB: internet facing, HTTPS 443 with the ACM certificate and a TLS 1.2+
  policy; HTTP 80 redirects to 443. Optional security group source ranges as
  the IP allow list.
- Task security group: inbound 8080 from the ALB security group only.
- ECS service: Fargate, desired count 1, private subnets, no public IP, the
  target group above, deployment circuit breaker with rollback on.
- DNS: alias `<domain>` to the ALB.

### 6. Smoke test

```bash
curl -s https://<domain>/healthz                                  # 200
curl -s -o /dev/null -w '%{http_code}\n' -X POST https://<domain>/mcp   # 401
```

A 503 or a task that exits at start means the auth settings are incomplete;
the reason is in CloudWatch Logs.

## Connect clients

```bash
claude mcp add --transport http ninjaone https://<domain>/mcp \
  --header "Authorization: Bearer <token>"
```

## Operate

- Update: build and push a new tag (step 1), register a new task definition
  revision with it, `aws ecs update-service --force-new-deployment`.
- Roll back: point the service at the previous task definition revision.
- Open writes: grant the API client the `management` scope in NinjaOne, set
  `NINJAONE_SCOPES` and `NINJAONE_MODE=write` in a new task definition revision.
- Rotate the bearer token: put `new,old` in the secret, redeploy, update
  clients, then put `new` alone and redeploy.
- Remove: delete the service, ALB, target group, task definitions, ECR
  repository, secrets (they have a recovery window) and log group.
