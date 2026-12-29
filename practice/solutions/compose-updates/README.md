# Updating and scaling

```bash
sed -i 's/shop-page:1.0/shop-page:2.0/' compose.yaml
sed -i '/^  worker:/a\    scale: 3' compose.yaml
cat compose.yaml
docker compose up -d
docker compose ps
```

**What to take away:** `docker compose up -d` is the command for the first start and for every change after it. To rebuild and replace one service, use `docker compose up -d --build --no-deps web`. A service that publishes a fixed port can't be scaled this way, because only one container can have that port.
