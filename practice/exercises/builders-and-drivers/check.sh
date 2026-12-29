drv() { docker buildx inspect lab-builder 2>/dev/null | awk '/^Driver:/ {print $2}'; }
want "lab-builder uses the driver docker-container" "docker buildx create --name lab-builder --driver docker-container --bootstrap" eq "$(drv)" docker-container
want "lab-builder is running" "docker buildx inspect --bootstrap lab-builder" has "$(docker buildx inspect lab-builder 2>/dev/null)" 'Status: +running'
want "the image is on your machine" "Build with --builder lab-builder and add --load." image built-elsewhere:1.0
want "lab-builder did the work" "Its cache is empty, so another builder made the image." has "$(docker buildx du --builder lab-builder 2>/dev/null)" '^Total:.*[1-9]'
want "the default builder is still the normal one" "docker buildx use default" has "$(docker buildx ls 2>/dev/null)" '^default\*'
