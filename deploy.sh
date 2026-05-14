#!/bin/bash
# ==============================================================================
# Auto-Deployment Script for Ubuntu VPS
# Usage: ./deploy.sh
# Make executable first: chmod +x deploy.sh
# ==============================================================================

set -e # Exit immediately on errors

echo "====================================================="
echo " Starting Produtcion Deployment for Gesture Camera"
echo "====================================================="

# 1. Update system packages
echo "👉 Updating System Packages..."
sudo apt-get update && sudo apt-get upgrade -y

# 2. Install prerequisites
echo "👉 Installing Nginx, Git, and generic utilities..."
sudo apt-get install -y curl git nginx ufw

# 3. Secure Server with UFW Firewall
echo "👉 Configuring Firewall (UFW)..."
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw allow 3000
echo "y" | sudo ufw enable

# 4. Install Node.js (v20)
echo "👉 Installing Node.js..."
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 5. Global NPM Packages (PM2 & Serve)
echo "👉 Installing PM2 and Serve globally..."
sudo npm install -g pm2 serve

# 6. Build the Application
echo "👉 Building source code..."
npm ci
npm run build

# 7. Setup PM2 for process management
echo "👉 Configuring PM2 Process Manager..."
pm2 start ecosystem.config.cjs --env production
pm2 save
pm2 startup | tail -n 1 > pm2_startup_temp.sh
chmod +x pm2_startup_temp.sh
./pm2_startup_temp.sh
rm pm2_startup_temp.sh

# 8. Setup Nginx Reverse Proxy
echo "👉 Configuring Nginx..."
sudo cp nginx.conf /etc/nginx/sites-available/gesture-camera
if [ -f "/etc/nginx/sites-enabled/gesture-camera" ]; then
    sudo rm /etc/nginx/sites-enabled/gesture-camera
fi
sudo ln -s /etc/nginx/sites-available/gesture-camera /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

echo "====================================================="
echo "✅ Deployment Successful!"
echo "Your app is running via PM2 internally on port 3000,"
echo "and Nginx is reverse proxying it on port 80."
echo "====================================================="
echo "To get SSL via Let's Encrypt (Certbot), run:"
echo "sudo apt install python3-certbot-nginx -y"
echo "sudo certbot --nginx -d yourdomain.com"
