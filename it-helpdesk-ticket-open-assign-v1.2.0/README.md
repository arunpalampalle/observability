# IT Helpdesk Ticketing System

A multi-user support-ticket application: React + Nginx frontend, Node.js/Express API, MySQL 8.4, Kubernetes and Helm. The deployment path below uses Podman to build images and K3s/containerd to run them. Docker Compose is not required.

## Features
- Self-service requester registration and login (JWT)
- Requesters can create and view their own tickets
- Agent/admin roles can view all tickets and update status/priority via API
- Ticket categories, priorities and lifecycle statuses
- Dashboard counts, health endpoint
- MySQL StatefulSet with a persistent volume
- Helm chart, Kubernetes Secret and NodePort service

## 1. Prerequisites on Amazon Linux 2023
```bash
sudo dnf update -y
sudo dnf install -y podman unzip curl
curl -sfL https://get.k3s.io | sh -
sudo systemctl enable --now k3s
sudo kubectl get nodes
curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
helm version
```
K3s embeds containerd. Podman builds images; import them into K3s containerd.

## 2. Build images
From the extracted project root:
```bash
podman build -t it-helpdesk-api:1.0.0 ./backend
podman build -t it-helpdesk-web:1.0.0 ./frontend
podman save it-helpdesk-api:1.0.0 -o /tmp/helpdesk-api.tar
podman save it-helpdesk-web:1.0.0 -o /tmp/helpdesk-web.tar
sudo k3s ctr images import /tmp/helpdesk-api.tar
sudo k3s ctr images import /tmp/helpdesk-web.tar
```

## 3. Create namespace and secrets
```bash
kubectl create namespace it-helpdesk
read -s -p "MySQL app password: " DB_PASSWORD; echo
read -s -p "MySQL root password: " MYSQL_ROOT_PASSWORD; echo
JWT_SECRET=$(openssl rand -hex 32)
kubectl -n it-helpdesk create secret generic it-helpdesk-secrets \
  --from-literal=DB_PASSWORD="$DB_PASSWORD" \
  --from-literal=MYSQL_ROOT_PASSWORD="$MYSQL_ROOT_PASSWORD" \
  --from-literal=JWT_SECRET="$JWT_SECRET"
unset DB_PASSWORD MYSQL_ROOT_PASSWORD JWT_SECRET
```
Do not commit passwords or JWT secrets to Git. The chart expects this Secret to exist before Helm installs the workloads.

## 4. Deploy with Helm
```bash
helm upgrade --install it-helpdesk ./helm/it-helpdesk -n it-helpdesk
kubectl get pods,svc,pvc -n it-helpdesk
```
Wait for MySQL readiness, then API and frontend:
```bash
kubectl rollout status statefulset/mysql -n it-helpdesk
kubectl rollout status deployment/helpdesk-api -n it-helpdesk
kubectl rollout status deployment/helpdesk-web -n it-helpdesk
```
Open `http://EC2_PUBLIC_IP:30080`. Allow inbound TCP 30080 from your own IP in the EC2 Security Group.

## 5. Troubleshooting
```bash
kubectl get pods -n it-helpdesk
kubectl describe pod POD_NAME -n it-helpdesk
kubectl logs statefulset/mysql -n it-helpdesk
kubectl logs deployment/helpdesk-api -n it-helpdesk
kubectl logs deployment/helpdesk-web -n it-helpdesk
kubectl get events -n it-helpdesk --sort-by=.lastTimestamp
```

## Important notes
- This is a learning/starter project, not production hardened. Run a security review before public use.
- The first registered user has the `requester` role. To grant agent/admin privileges, update that user's role in MySQL deliberately.
- For a production deployment, use managed MySQL (Amazon RDS), TLS/Ingress, backups, resource sizing, network policies, secret management (e.g. AWS Secrets Manager/External Secrets), and CI/CD image registry (ECR).
- The API uses JWT bearer tokens stored in browser localStorage for this starter. For production, consider secure HttpOnly cookies and CSRF protections.
- The chart uses a local PV via K3s default storage class. A single-node VM is suitable for learning only.


## Admin dashboard (updated version)
The frontend now shows an Admin workspace for users with the `admin` role:
- Overview metrics
- All tickets with status, priority and agent assignment controls
- User directory with requester/agent/admin role management
- API endpoints `GET /api/users` and `PATCH /api/users/:id/role` are admin-only

### Promote your existing account to admin
After the existing database is running, connect to MySQL:
```bash
kubectl exec -it mysql-0 -n it-helpdesk -- mysql -u root -p
```
Then run:
```sql
USE helpdesk;
SELECT id, name, email, role FROM users;
UPDATE users SET role='admin' WHERE email='YOUR_EMAIL_ADDRESS';
```
Exit MySQL, log out of HelpDesk, and sign in again so a fresh JWT contains the admin role. Do not promote an account you do not control.

### Build and roll out the updated application
From the project root, build new version tags:
```bash
docker build -t it-helpdesk-api:1.1.0 ./backend
docker build -t it-helpdesk-web:1.1.0 ./frontend
docker save it-helpdesk-api:1.1.0 -o /tmp/helpdesk-api-1.1.0.tar
docker save it-helpdesk-web:1.1.0 -o /tmp/helpdesk-web-1.1.0.tar
sudo k3s ctr images import /tmp/helpdesk-api-1.1.0.tar
sudo k3s ctr images import /tmp/helpdesk-web-1.1.0.tar
```
Update the Helm image tags:
```bash
helm upgrade --install it-helpdesk ./helm/it-helpdesk -n it-helpdesk \
  --set images.api=it-helpdesk-api:1.1.0 \
  --set images.web=it-helpdesk-web:1.1.0
```
Check rollout:
```bash
kubectl rollout status deployment/helpdesk-api -n it-helpdesk
kubectl rollout status deployment/helpdesk-web -n it-helpdesk
kubectl get pods -n it-helpdesk
```
This upgrade does not delete the MySQL PVC or existing ticket data.


## Ticket detail and assignment (v1.2.0)
- Admin/agent ticket table includes an **Open ticket** action.
- Ticket detail view shows requester, description, category, creation time, current assignee, status and priority.
- Admin/agent can assign the ticket to an Agent/Admin, change priority and update status.
- New API endpoint: `GET /api/tickets/:id`. Requesters can only read their own tickets; staff can read all tickets.
- Assignment/status/priority changes continue to use the protected `PATCH /api/tickets/:id` endpoint.

Build and deploy v1.2.0 images:
```bash
docker build -t it-helpdesk-api:1.2.0 ./backend
docker build -t it-helpdesk-web:1.2.0 ./frontend
docker save it-helpdesk-api:1.2.0 -o /tmp/helpdesk-api-1.2.0.tar
docker save it-helpdesk-web:1.2.0 -o /tmp/helpdesk-web-1.2.0.tar
sudo k3s ctr images import /tmp/helpdesk-api-1.2.0.tar
sudo k3s ctr images import /tmp/helpdesk-web-1.2.0.tar
helm upgrade --install it-helpdesk ./helm/it-helpdesk -n it-helpdesk \\
  --set images.api=it-helpdesk-api:1.2.0 \\
  --set images.web=it-helpdesk-web:1.2.0
kubectl rollout status deployment/helpdesk-api -n it-helpdesk
kubectl rollout status deployment/helpdesk-web -n it-helpdesk
```
