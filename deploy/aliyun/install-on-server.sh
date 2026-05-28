#!/bin/bash
# 在阿里云 Ubuntu 服务器上执行（需 root 或 sudo）
set -e
APP_DIR="/var/www/job-hunter"

echo "==> Install Node.js 20 if missing..."
if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
fi
node -v

echo "==> Install nginx if missing..."
if ! command -v nginx >/dev/null 2>&1; then
  apt-get update
  apt-get install -y nginx
fi

echo "==> Setup app at $APP_DIR"
mkdir -p "$APP_DIR"
# 假定已将 zip 解压到当前目录，或 git clone 在此
if [ -f "./dist/index.html" ]; then
  cp -r . "$APP_DIR/"
elif [ -d "./job-hunter/dist" ]; then
  cp -r ./job-hunter/* "$APP_DIR/"
else
  echo "Put project files (dist/, server/) in $(pwd) first"
  exit 1
fi

echo "==> systemd service"
cp "$APP_DIR/deploy/aliyun/job-hunter.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable job-hunter
systemctl restart job-hunter

echo "==> nginx (edit YOUR_DOMAIN in deploy/aliyun/nginx.conf first)"
if [ -f "$APP_DIR/deploy/aliyun/nginx.conf" ]; then
  cp "$APP_DIR/deploy/aliyun/nginx.conf" /etc/nginx/sites-available/job-hunter
  ln -sf /etc/nginx/sites-available/job-hunter /etc/nginx/sites-enabled/job-hunter
  rm -f /etc/nginx/sites-enabled/default
  nginx -t && systemctl reload nginx
fi

echo "==> Done. Open http://YOUR_SERVER_IP/"
systemctl status job-hunter --no-pager
