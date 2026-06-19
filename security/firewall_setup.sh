#!/usr/bin/env bash
# Network Protection & Segmentation Configuration Script
# Location: /security/firewall_setup.sh
# Purpose: Secures host services, configures rules for Port 22 SSH, 3000 Web, and limits scanning exposure.

echo "[*] Setting up network security policy..."

# 1. Initialize UFW (Uncomplicated Firewall) defaults
sudo ufw default deny incoming
sudo ufw default allow outgoing

# 2. Prevent Unrestricted Service Exposure (SSH Port 22 Mitigation)
# Strictly allow SSH connections ONLY from safe administrative subnet (e.g., 10.0.5.0/24) or safe Bastion Host (e.g., 10.0.5.15)
MANAGEMENT_SUBNET="10.0.5.0/24"
BASTION_HOST_IP="10.0.5.15"

echo "[*] Restricting SSH Port 22..."
# Allow specific administration subnet
sudo ufw allow from $MANAGEMENT_SUBNET to any port 22 proto tcp comment 'Allow admin subnet SSH'
sudo ufw allow from $BASTION_HOST_IP to any port 22 proto tcp comment 'Allow Bastion SSH'

# Rate-limit all other SSH traffic to prevent network scanning and brute-force
sudo ufw limit ssh/tcp comment 'Rate-limit generic SSH brute force'

# 3. Allow Public Web Traffic on application entry port 3000 (proxied via NGINX/reverse-proxy on port 80/443)
echo "[*] Enabling Web Application Delivery ports..."
sudo ufw allow 3000/tcp comment 'Allow Express client App binding'
sudo ufw allow 80/tcp comment 'HTTP traffic reverse proxy'
sudo ufw allow 443/tcp comment 'HTTPS secure reverse proxy'

# 4. Network Segmentation: Isolate local relational databases (e.g. DBMS on Port 3306 or 5432)
# Ensure only our specific Node.js App Server (e.g., 10.0.10.100) can query the database
APP_SERVER_IP="10.0.10.100"
echo "[*] Segmenting database access to authorized application server only..."
sudo ufw allow from $APP_SERVER_IP to any port 3306 proto tcp comment 'MySQL App Link'
sudo ufw allow from $APP_SERVER_IP to any port 5432 proto tcp comment 'Postgres App Link'

# 5. Enable the firewall
sudo ufw --force enable
echo "[+] Network protection controls implemented successfully!"
