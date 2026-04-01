# Hosting Guide — ai.devasingh.in (or any subdomain)

## What you're deploying

- **Frontend**: React app (built as static files)
- **Backend**: Node/Express server (runs as a process)

---

## Step 1 — VPS / Server Setup

You'll need a Linux server (Ubuntu 22.04 recommended).
A ₹200–400/mo DigitalOcean Droplet or Hostinger VPS is enough.

Install required software:
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx nodejs npm git certbot python3-certbot-nginx
```

Install Node version manager (optional but recommended):
```bash
curl -fsSL https://fnm.vercel.app/install | bash
fnm install 20
```

Install PM2 (keeps your Node backend alive):
```bash
npm install -g pm2
```

---

## Step 2 — Upload Your Code

From your Mac, copy the project to the server:
```bash
scp -r "/path/to/ai-citation-predictor" user@YOUR_SERVER_IP:/var/www/
```

Or use git:
```bash
# On server
cd /var/www
git clone YOUR_REPO_URL ai-citation-predictor
```

---

## Step 3 — Build the Frontend

```bash
cd /var/www/ai-citation-predictor/frontend
npm install
npm run build
# Output will be in /var/www/ai-citation-predictor/frontend/dist
```

---

## Step 4 — Start the Backend

```bash
cd /var/www/ai-citation-predictor/backend
npm install
pm2 start server.js --name ai-citation-api
pm2 save
pm2 startup  # Follow the printed command to auto-start on reboot
```

Verify it's running:
```bash
pm2 status
curl http://localhost:3001/api/health
# Should return: {"status":"ok"}
```

---

## Step 5 — Configure Nginx

Create a new Nginx config:
```bash
sudo nano /etc/nginx/sites-available/ai-citation
```

Paste this (replace `ai.devasingh.in` with your actual subdomain):
```nginx
server {
    listen 80;
    server_name ai.devasingh.in;

    # Serve React frontend
    root /var/www/ai-citation-predictor/frontend/dist;
    index index.html;

    # SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Proxy API calls to Express backend
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 30s;
    }
}
```

Enable the config:
```bash
sudo ln -s /etc/nginx/sites-available/ai-citation /etc/nginx/sites-enabled/
sudo nginx -t          # Check for syntax errors
sudo systemctl reload nginx
```

---

## Step 6 — Point DNS to Your Server

In your domain registrar (for devasingh.in):

| Type | Name | Value              |
|------|------|--------------------|
| A    | ai   | YOUR_SERVER_IP     |

Wait 5–30 minutes for DNS to propagate.

---

## Step 7 — Add HTTPS (Free SSL)

```bash
sudo certbot --nginx -d ai.devasingh.in
# Follow prompts — choose to redirect HTTP to HTTPS
sudo systemctl reload nginx
```

Certbot auto-renews. You're done.

---

## Step 8 — Set Environment Variable for Production (optional)

In `/var/www/ai-citation-predictor/backend/server.js`, the port defaults to 3001.
You can set it explicitly:
```bash
pm2 start server.js --name ai-citation-api --env production -- PORT=3001
```

---

## Redeployment (future updates)

```bash
# Upload new files, then:
cd /var/www/ai-citation-predictor/frontend && npm run build
pm2 restart ai-citation-api
```

---

## Quick Checklist

- [ ] Server is running Ubuntu 22.04+
- [ ] Node 18+ installed
- [ ] PM2 installed globally
- [ ] Backend starts with `pm2 start server.js`
- [ ] Frontend built with `npm run build`
- [ ] Nginx config created and enabled
- [ ] DNS A record points `ai.devasingh.in` → server IP
- [ ] SSL added via Certbot

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `502 Bad Gateway` | Backend not running — check `pm2 status` |
| `404` on refresh | Nginx SPA fallback not set — check `try_files` line |
| API calls fail | Check CORS in server.js, check Nginx `/api/` proxy block |
| SSL errors | Run `sudo certbot renew --dry-run` |
